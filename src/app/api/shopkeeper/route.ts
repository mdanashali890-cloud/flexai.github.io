import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAuthenticatedUserId } from "@/lib/auth/server-user";
import { getFirebaseAdminFirestore } from "@/lib/firebase/admin";
import type {
  InventoryItem,
  ShopExpense,
  ShopSale,
  ShopkeeperRecords,
} from "@/lib/shopkeeper/types";

class InvalidShopkeeperRequest extends Error {}
const MAX_QUANTITY = 100_000;
const MAX_AMOUNT_PAISE = 1_000_000_000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function isDocumentId(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(value);
}

function isSafeAmount(value: unknown, allowZero = false): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    (allowZero ? value >= 0 : value > 0)
  );
}

function readInventoryItem(id: string, value: unknown): InventoryItem {
  if (
    !isRecord(value) ||
    !isText(value.name, 100) ||
    !isSafeAmount(value.quantity, true) ||
    !isSafeAmount(value.unitPricePaise, true)
  ) {
    throw new Error("Stored shop inventory data is invalid.");
  }

  return {
    id,
    name: value.name,
    quantity: value.quantity,
    unitPricePaise: value.unitPricePaise,
  };
}

function readSale(id: string, value: unknown): ShopSale {
  if (
    !isRecord(value) ||
    !isText(value.itemName, 100) ||
    !isSafeAmount(value.quantity) ||
    !isSafeAmount(value.totalPaise, true)
  ) {
    throw new Error("Stored shop sales data is invalid.");
  }

  return {
    id,
    itemName: value.itemName,
    quantity: value.quantity,
    totalPaise: value.totalPaise,
  };
}

function readExpense(id: string, value: unknown): ShopExpense {
  if (
    !isRecord(value) ||
    !isText(value.description, 200) ||
    !isSafeAmount(value.amountPaise, true)
  ) {
    throw new Error("Stored shop expense data is invalid.");
  }

  return {
    id,
    description: value.description,
    amountPaise: value.amountPaise,
  };
}

async function loadRecords(uid: string): Promise<ShopkeeperRecords> {
  const db = getFirebaseAdminFirestore();
  const [inventorySnapshot, salesSnapshot, expensesSnapshot] = await Promise.all([
    db.collection(`users/${uid}/shop_inventory`).limit(100).get(),
    db.collection(`users/${uid}/shop_sales`).orderBy("createdAt", "desc").limit(20).get(),
    db.collection(`users/${uid}/shop_expenses`).orderBy("createdAt", "desc").limit(20).get(),
  ]);

  return {
    inventory: inventorySnapshot.docs.map((doc) => readInventoryItem(doc.id, doc.data())),
    sales: salesSnapshot.docs.map((doc) => readSale(doc.id, doc.data())),
    expenses: expensesSnapshot.docs.map((doc) => readExpense(doc.id, doc.data())),
  };
}

export async function GET(request: NextRequest) {
  const uid = await getAuthenticatedUserId(request);
  if (!uid) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    return NextResponse.json(await loadRecords(uid), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    console.error("Shopkeeper records could not be loaded:", error);
    return NextResponse.json({ error: "Shop records could not be loaded." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const uid = await getAuthenticatedUserId(request);
  if (!uid) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid JSON request body is required." }, { status: 400 });
  }

  if (!isRecord(body) || typeof body.action !== "string") {
    return NextResponse.json({ error: "A valid shop action is required." }, { status: 400 });
  }

  try {
    const db = getFirebaseAdminFirestore();
    const inventory = db.collection(`users/${uid}/shop_inventory`);

    if (body.action === "add-item") {
      if (
        !isText(body.name, 100) ||
        !isSafeAmount(body.quantity, true) ||
        body.quantity > MAX_QUANTITY ||
        !isSafeAmount(body.unitPricePaise, true) ||
        body.unitPricePaise > MAX_AMOUNT_PAISE
      ) {
        return NextResponse.json({ error: "Enter a valid item name, quantity, and price." }, { status: 400 });
      }

      const item = {
        name: body.name.trim(),
        quantity: body.quantity,
        unitPricePaise: body.unitPricePaise,
      };
      const document = await inventory.add(item);
      return NextResponse.json({ item: { id: document.id, ...item } }, { status: 201 });
    }

    if (body.action === "restock") {
      if (!isDocumentId(body.itemId) || !isSafeAmount(body.quantity) || body.quantity > MAX_QUANTITY) {
        return NextResponse.json({ error: "Choose an item and enter a valid quantity." }, { status: 400 });
      }

      const itemId = body.itemId;
      const restockQuantity = body.quantity;
      const itemRef = inventory.doc(itemId);
      const quantity = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(itemRef);
        if (!snapshot.exists) {
          throw new InvalidShopkeeperRequest("The selected item no longer exists.");
        }

        const item = readInventoryItem(snapshot.id, snapshot.data());
        const updatedQuantity = item.quantity + restockQuantity;
        if (!Number.isSafeInteger(updatedQuantity) || updatedQuantity > MAX_QUANTITY) {
          throw new InvalidShopkeeperRequest(`The stock limit of ${MAX_QUANTITY} units would be exceeded.`);
        }
        transaction.update(itemRef, { quantity: updatedQuantity });
        return updatedQuantity;
      });

      return NextResponse.json({ quantity });
    }

    if (body.action === "record-sale") {
      if (!isDocumentId(body.itemId) || !isSafeAmount(body.quantity) || body.quantity > MAX_QUANTITY) {
        return NextResponse.json({ error: "Choose an item and enter a valid sale quantity." }, { status: 400 });
      }

      const itemId = body.itemId;
      const saleQuantity = body.quantity;
      const itemRef = inventory.doc(itemId);
      const saleRef = db.collection(`users/${uid}/shop_sales`).doc();
      const sale = await db.runTransaction(async (transaction) => {
        const snapshot = await transaction.get(itemRef);
        if (!snapshot.exists) {
          throw new InvalidShopkeeperRequest("The selected item no longer exists.");
        }

        const item = readInventoryItem(snapshot.id, snapshot.data());
        if (item.quantity < saleQuantity) {
          throw new InvalidShopkeeperRequest("There is not enough stock to record this sale.");
        }

        const totalPaise = item.unitPricePaise * saleQuantity;
        if (!Number.isSafeInteger(totalPaise)) {
          throw new InvalidShopkeeperRequest("The sale total is too large.");
        }

        const saleData = {
          itemId: item.id,
          itemName: item.name,
          quantity: saleQuantity,
          unitPricePaise: item.unitPricePaise,
          totalPaise,
          createdAt: FieldValue.serverTimestamp(),
        };
        transaction.update(itemRef, { quantity: item.quantity - saleQuantity });
        transaction.create(saleRef, saleData);
        return {
          sale: { id: saleRef.id, itemName: item.name, quantity: saleQuantity, totalPaise },
          remainingQuantity: item.quantity - saleQuantity,
        };
      });

      return NextResponse.json(sale, { status: 201 });
    }

    if (body.action === "add-expense") {
      if (
        !isText(body.description, 120) ||
        !isSafeAmount(body.amountPaise, true) ||
        body.amountPaise > MAX_AMOUNT_PAISE
      ) {
        return NextResponse.json({ error: "Enter a valid expense description and amount." }, { status: 400 });
      }

      const expense = {
        description: body.description.trim(),
        amountPaise: body.amountPaise,
        createdAt: FieldValue.serverTimestamp(),
      };
      const document = await db.collection(`users/${uid}/shop_expenses`).add(expense);
      return NextResponse.json({
        expense: { id: document.id, description: expense.description, amountPaise: expense.amountPaise },
      }, { status: 201 });
    }

    return NextResponse.json({ error: "Unsupported shop action." }, { status: 400 });
  } catch (error) {
    if (error instanceof InvalidShopkeeperRequest) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Shopkeeper action failed:", error);
    return NextResponse.json({ error: "The shop action could not be completed." }, { status: 500 });
  }
}

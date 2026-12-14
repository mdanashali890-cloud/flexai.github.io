"use client";

import {
  onAuthStateChanged,
  type User,
} from "firebase/auth";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createFirebaseClient } from "@/lib/firebase/client";
import type {
  InventoryItem,
  ShopExpense,
  ShopSale,
  ShopkeeperRecords,
} from "@/lib/shopkeeper/types";

type FirebaseClient = ReturnType<typeof createFirebaseClient>;
type ApiPayload = Record<string, string | number>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonNegativeSafeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function readInventoryItem(value: unknown): InventoryItem {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !isNonNegativeSafeInteger(value.quantity) ||
    !isNonNegativeSafeInteger(value.unitPricePaise)
  ) {
    throw new Error("An inventory record is invalid. Refresh or contact support.");
  }
  return {
    id: value.id,
    name: value.name,
    quantity: value.quantity,
    unitPricePaise: value.unitPricePaise,
  };
}

function readSale(value: unknown): ShopSale {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.itemName !== "string" ||
    !Number.isSafeInteger(value.quantity) ||
    Number(value.quantity) < 1 ||
    !isNonNegativeSafeInteger(value.totalPaise)
  ) {
    throw new Error("A sales record is invalid. Refresh or contact support.");
  }
  return {
    id: value.id,
    itemName: value.itemName,
    quantity: Number(value.quantity),
    totalPaise: value.totalPaise,
  };
}

function readExpense(value: unknown): ShopExpense {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.description !== "string" ||
    !isNonNegativeSafeInteger(value.amountPaise)
  ) {
    throw new Error("An expense record is invalid. Refresh or contact support.");
  }
  return {
    id: value.id,
    description: value.description,
    amountPaise: value.amountPaise,
  };
}

function readRecords(value: unknown): ShopkeeperRecords {
  if (
    !isRecord(value) ||
    !Array.isArray(value.inventory) ||
    !Array.isArray(value.sales) ||
    !Array.isArray(value.expenses)
  ) {
    throw new Error("Shop records could not be read. Refresh or contact support.");
  }

  return {
    inventory: value.inventory.map(readInventoryItem),
    sales: value.sales.map(readSale),
    expenses: value.expenses.map(readExpense),
  };
}

async function requestShopkeeperApi(
  firebase: FirebaseClient,
  uid: string,
  action?: string,
  payload?: ApiPayload,
): Promise<unknown> {
  const user: User | null = firebase.auth.currentUser;
  if (!user || user.uid !== uid) {
    throw new Error("Your session has expired. Sign in again to manage shop records.");
  }

  const response = await fetch("/api/shopkeeper", {
    method: action ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${await user.getIdToken()}`,
      ...(action ? { "Content-Type": "application/json" } : {}),
    },
    ...(action ? { body: JSON.stringify({ ...payload, action }) } : {}),
  });

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error("The shop service returned an invalid response.");
  }

  if (!response.ok) {
    const message = isRecord(result) && typeof result.error === "string"
      ? result.error
      : "The shop action could not be completed.";
    throw new Error(message);
  }

  return result;
}

function readResponseNumber(value: unknown, key: string): number {
  if (!isRecord(value) || !isNonNegativeSafeInteger(value[key])) {
    throw new Error("The shop service returned an invalid response.");
  }
  return value[key];
}

function formatRupees(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);
}

type Props = {
  uid: string;
};

export function ShopkeeperDashboard({ uid }: Props) {
  const firebase = useMemo(() => createFirebaseClient(), []);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [sales, setSales] = useState<ShopSale[]>([]);
  const [expenses, setExpenses] = useState<ShopExpense[]>([]);
  const [name, setName] = useState("");
  const [stock, setStock] = useState("1");
  const [price, setPrice] = useState("");
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [saleQuantities, setSaleQuantities] = useState<Record<string, string>>({});
  const [restockQuantities, setRestockQuantities] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    let authGeneration = 0;
    const unsubscribe = onAuthStateChanged(firebase.auth, (user) => {
      const requestGeneration = ++authGeneration;
      if (!user || user.uid !== uid) {
        setInventory([]);
        setSales([]);
        setExpenses([]);
        setError("Sign in again to access your shop records.");
        setLoading(false);
        return;
      }

      setError("");
      setLoading(true);
      void requestShopkeeperApi(firebase, uid)
        .then(readRecords)
        .then((records) => {
          if (!active || requestGeneration !== authGeneration) return;
          setInventory(records.inventory);
          setSales(records.sales);
          setExpenses(records.expenses);
        })
        .catch((caught: unknown) => {
          if (active && requestGeneration === authGeneration) {
            setError(caught instanceof Error ? caught.message : "Unable to load shop records.");
          }
        })
        .finally(() => {
          if (active && requestGeneration === authGeneration) setLoading(false);
        });
    });

    return () => {
      active = false;
      authGeneration += 1;
      unsubscribe();
    };
  }, [firebase, uid]);

  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const itemName = name.trim();
    const quantity = Number(stock);
    const unitPricePaise = Math.round(Number(price) * 100);
    if (
      !itemName ||
      itemName.length > 100 ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      quantity > 100_000 ||
      !Number.isSafeInteger(unitPricePaise) ||
      unitPricePaise < 0 ||
      unitPricePaise > 1_000_000_000
    ) {
      setError("Enter a product name, whole-number stock, and a valid price.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await requestShopkeeperApi(
        firebase,
        uid,
        "add-item",
        { name: itemName, quantity, unitPricePaise },
      );
      if (!isRecord(result)) throw new Error("The shop service returned an invalid response.");
      const createdItem = readInventoryItem(result.item);
      setInventory((current) => [...current, createdItem]);
      setName("");
      setStock("1");
      setPrice("");
      setNotice("Product added to your inventory.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to add this product.");
    } finally {
      setSaving(false);
    }
  }

  async function recordSale(item: InventoryItem) {
    const quantity = Number(saleQuantities[item.id] ?? "1");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > item.quantity) {
      setError(`Enter a sale quantity from 1 to ${item.quantity}.`);
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await requestShopkeeperApi(firebase, uid, "record-sale", {
        itemId: item.id,
        quantity,
      });
      if (!isRecord(result)) throw new Error("The shop service returned an invalid response.");
      const sale = readSale(result.sale);
      const remainingQuantity = readResponseNumber(result, "remainingQuantity");
      setInventory((items) => items.map((candidate) =>
        candidate.id === item.id ? { ...candidate, quantity: remainingQuantity } : candidate,
      ));
      setSales((items) => [sale, ...items].slice(0, 20));
      setNotice("Sale recorded and stock updated.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to record this sale.");
    } finally {
      setSaving(false);
    }
  }

  async function restockItem(item: InventoryItem) {
    const quantity = Number(restockQuantities[item.id] ?? "1");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100_000) {
      setError("Enter a restock quantity between 1 and 100000.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await requestShopkeeperApi(firebase, uid, "restock", {
        itemId: item.id,
        quantity,
      });
      const updatedQuantity = readResponseNumber(result, "quantity");
      setInventory((items) => items.map((candidate) =>
        candidate.id === item.id
          ? { ...candidate, quantity: updatedQuantity }
          : candidate,
      ));
      setNotice("Stock updated.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to update stock.");
    } finally {
      setSaving(false);
    }
  }

  async function addExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const description = expenseDescription.trim();
    const amountPaise = Math.round(Number(expenseAmount) * 100);
    if (
      !description ||
      description.length > 120 ||
      !Number.isSafeInteger(amountPaise) ||
      amountPaise < 0 ||
      amountPaise > 1_000_000_000
    ) {
      setError("Enter an expense description and a valid amount.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await requestShopkeeperApi(
        firebase,
        uid,
        "add-expense",
        { description, amountPaise },
      );
      if (!isRecord(result)) throw new Error("The shop service returned an invalid response.");
      const expense = readExpense(result.expense);
      setExpenses((current) => [expense, ...current].slice(0, 20));
      setExpenseDescription("");
      setExpenseAmount("");
      setNotice("Expense recorded.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to record this expense.");
    } finally {
      setSaving(false);
    }
  }

  const recentSalesTotal = sales.reduce((total, sale) => total + sale.totalPaise, 0);
  const recentExpensesTotal = expenses.reduce((total, expense) => total + expense.amountPaise, 0);

  return (
    <section
      aria-labelledby="shopkeeper-dashboard-title"
      className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="shopkeeper-dashboard-title" className="text-lg font-semibold">Shop dashboard</h2>
          <p className="mt-1 text-xs text-[var(--foreground-secondary)]">
            Your stock and sales are private to your account.
          </p>
        </div>
        <p className="text-sm text-[var(--foreground-secondary)]">
          Recent recorded sales (up to 20):{" "}
          <span className="font-semibold text-[var(--foreground)]">{formatRupees(recentSalesTotal)}</span>
        </p>
      </div>

      <form onSubmit={addItem} className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(100px,.7fr)_minmax(120px,.8fr)_auto]">
        <label className="text-xs text-[var(--foreground-secondary)]">
          Product name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            className="input-primary mt-1"
            placeholder="e.g. Notebook"
          />
        </label>
        <label className="text-xs text-[var(--foreground-secondary)]">
          Opening stock
          <input
            type="number"
            value={stock}
            onChange={(event) => setStock(event.target.value)}
            min="0"
            max="100000"
            step="1"
            required
            className="input-primary mt-1"
          />
        </label>
        <label className="text-xs text-[var(--foreground-secondary)]">
          Price (₹)
          <input
            type="number"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            min="0"
            max="10000000"
            step="0.01"
            required
            className="input-primary mt-1"
          />
        </label>
        <button type="submit" disabled={saving} className="button-primary self-end disabled:opacity-50">
          Add product
        </button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-emerald-300">{notice}</p>}

      {loading ? (
        <p className="mt-6 text-sm text-[var(--foreground-secondary)]">Loading shop records…</p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold">Inventory ({inventory.length})</h3>
            {inventory.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--foreground-secondary)]">
                Add your first product to start tracking stock.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {inventory.map((item) => (
                  <li key={item.id} className="rounded-xl border border-[var(--border)] p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="mt-1 text-xs text-[var(--foreground-secondary)]">
                          {item.quantity} in stock · {formatRupees(item.unitPricePaise)} each
                        </p>
                      </div>
                      <label className="sr-only" htmlFor={`restock-quantity-${item.id}`}>Restock quantity for {item.name}</label>
                      <input
                        id={`restock-quantity-${item.id}`}
                        type="number"
                        min="1"
                        max="100000"
                        value={restockQuantities[item.id] ?? "1"}
                        onChange={(event) => setRestockQuantities((values) => ({
                          ...values,
                          [item.id]: event.target.value,
                        }))}
                        className="input-primary w-20"
                        disabled={saving}
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void restockItem(item)}
                        className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs hover:bg-[var(--card-hover)] disabled:opacity-40"
                      >
                        Add stock
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-end gap-2">
                      <label className="sr-only" htmlFor={`sale-quantity-${item.id}`}>Sale quantity for {item.name}</label>
                      <input
                        id={`sale-quantity-${item.id}`}
                        type="number"
                        min="1"
                        max={item.quantity}
                        value={saleQuantities[item.id] ?? "1"}
                        onChange={(event) => setSaleQuantities((values) => ({
                          ...values,
                          [item.id]: event.target.value,
                        }))}
                        className="input-primary w-20"
                        disabled={item.quantity === 0 || saving}
                      />
                      <button
                        type="button"
                        disabled={item.quantity === 0 || saving}
                        onClick={() => void recordSale(item)}
                        className="rounded-lg border border-violet-300/20 px-3 py-2 text-xs font-medium text-violet-100 hover:bg-violet-400/10 disabled:opacity-40"
                      >
                        Record sale
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="text-sm font-semibold">Recent sales</h3>
            {sales.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[var(--border)] p-4 text-sm text-[var(--foreground-secondary)]">
                Recorded sales will appear here.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {sales.map((sale) => (
                  <li key={sale.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3 text-sm">
                    <span className="min-w-0 truncate">
                      {sale.itemName} <span className="text-[var(--foreground-secondary)]">× {sale.quantity}</span>
                    </span>
                    <span className="shrink-0 font-medium">{formatRupees(sale.totalPaise)}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 border-t border-[var(--border)] pt-5">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">Recent expenses</h3>
                <span className="text-xs text-[var(--foreground-secondary)]">
                  {formatRupees(recentExpensesTotal)}
                </span>
              </div>
              <form onSubmit={addExpense} className="mt-3 flex flex-wrap gap-2">
                <label className="sr-only" htmlFor="shop-expense-description">Expense description</label>
                <input
                  id="shop-expense-description"
                  value={expenseDescription}
                  onChange={(event) => setExpenseDescription(event.target.value)}
                  maxLength={120}
                  required
                  className="input-primary min-w-0 flex-1"
                  placeholder="Expense description"
                />
                <label className="sr-only" htmlFor="shop-expense-amount">Expense amount in rupees</label>
                <input
                  id="shop-expense-amount"
                  type="number"
                  value={expenseAmount}
                  onChange={(event) => setExpenseAmount(event.target.value)}
                  min="0"
                  max="10000000"
                  step="0.01"
                  required
                  className="input-primary w-28"
                  placeholder="₹ amount"
                />
                <button type="submit" disabled={saving} className="button-secondary disabled:opacity-50">
                  Record expense
                </button>
              </form>
              {expenses.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {expenses.map((expense) => (
                    <li key={expense.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] p-3 text-sm">
                      <span className="min-w-0 truncate">{expense.description}</span>
                      <span className="shrink-0 font-medium">{formatRupees(expense.amountPaise)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

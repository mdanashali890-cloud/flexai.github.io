export type InventoryItem = {
  id: string;
  name: string;
  quantity: number;
  unitPricePaise: number;
};

export type ShopSale = {
  id: string;
  itemName: string;
  quantity: number;
  totalPaise: number;
};

export type ShopExpense = {
  id: string;
  description: string;
  amountPaise: number;
};

export type ShopkeeperRecords = {
  inventory: InventoryItem[];
  sales: ShopSale[];
  expenses: ShopExpense[];
};

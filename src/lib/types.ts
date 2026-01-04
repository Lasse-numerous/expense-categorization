// State of the agent, make sure this aligns with your agent's state.
export type AgentState = {
  proverbs: string[];
};

// ===== API Response Types =====

export interface Transaction {
  id: number;
  account_id: number;
  date: string;
  description: string;
  amount: number;
  balance: number | null;
  status: string | null;
  reconciled: boolean | null;
  category_id: number | null;
  subcategory_id: number | null;
  created_at: string;
}

export interface TransactionWithCategories extends Transaction {
  category_name: string | null;
  subcategory_name: string | null;
}

export interface Subcategory {
  id: number;
  name: string;
  category_id: number;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  created_at: string;
}

export interface CategoryWithSubcategories extends Category {
  subcategories: Subcategory[];
}

export interface YearInfo {
  year: number;
  count: number;
}

// ===== API Response Wrappers =====

export interface TransactionsResponse {
  transactions: TransactionWithCategories[];
  total: number;
  count: number;
}

export interface CategoriesResponse {
  categories: CategoryWithSubcategories[];
}

export interface YearsResponse {
  years: YearInfo[];
}

export interface UpdateTransactionResponse {
  transaction: TransactionWithCategories;
}

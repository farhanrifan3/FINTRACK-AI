export type TxType = "income" | "expense" | "transfer";

export type Transaction = {
  id: string;
  title: string;
  category: string;
  category_id: string | null;
  date: string;
  amount: number;
  type: TxType;
  wallet: string;
  wallet_id: string | null;
  method: string;
  source: string;
  notes: string | null;
  receipt_id?: string | null;
  created_at?: string;
};

export type Wallet = {
  id: string;
  name: string;
  type: string;
  account_number: string;
  balance: number;
  tone: string;
};

export type Category = {
  id: string;
  name: string;
  color: string;
};

export type Budget = {
  id: string;
  category_id: string;
  name: string;
  limit: number;
  used: number;
  color: string;
  period: string;
};

export type Receipt = {
  id: string;
  file_name: string;
  merchant: string | null;
  total: number | null;
  status: string;
  created_at: string;
  occurred_at: string | null;
  storage_path: string | null;
  mime_type?: string | null;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  drafts?: DraftTransaction[] | null;
  saved?: boolean;
  created_at?: string;
};

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  currency: string;
  timezone: string;
};

export type DraftTransaction = {
  title: string;
  category: string;
  type: Exclude<TxType, "transfer">;
  amount: number;
  date: string;
  wallet: string;
  method: string;
};

export type ParsedReceipt = {
  merchant: string;
  date: string;
  total: number;
  category: string;
  items: { name: string; qty: number; price: number }[];
  confidence: number;
};

export type TransactionInput = DraftTransaction & {
  notes?: string | null;
  receipt_id?: string | null;
};

export type WalletInput = {
  name: string;
  type: string;
  account_number: string;
  balance: number;
  tone: string;
};

export type BudgetInput = {
  category_id: string;
  limit: number;
  period: string;
};

export type DashboardData = {
  profile: Profile;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  receipts: Receipt[];
  messages: ChatMessage[];
};

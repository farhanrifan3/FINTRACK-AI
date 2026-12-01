export type TxType = "income" | "expense" | "transfer";
export type Transaction = {
  id: string; title: string; category: string; date: string; amount: number;
  type: TxType; wallet: string; method: string; source: string;
};
export const initialTransactions: Transaction[] = [];
export const cashflow = [
  { day:"Sen", income:0, expense:0 }, { day:"Sel", income:0, expense:0 },
  { day:"Rab", income:0, expense:0 }, { day:"Kam", income:0, expense:0 },
  { day:"Jum", income:0, expense:0 }, { day:"Sab", income:0, expense:0 },
  { day:"Min", income:0, expense:0 }
];
export const categories = [];
export const rupiah = (n:number) => new Intl.NumberFormat("id-ID", { style:"currency", currency:"IDR", maximumFractionDigits:0 }).format(n);

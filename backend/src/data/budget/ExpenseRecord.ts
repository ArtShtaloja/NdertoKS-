export interface ExpenseRecord {
  id: number;
  phaseId: number;
  amountCents: number;
  category: string;
  date: string;
  description: string;
  status: "RECORDED" | "CONFIRMED" | "DISPUTED";
  disputeReason: string | null;
  invoiceId: number | null;
}

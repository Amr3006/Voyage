export type Money = { currency: string; amountMinor: number };
export type Method = "equal" | "percent" | "exact" | "shares";
export type SplitInput = {
  memberId: string;
  amountMinor?: number;
  percentBps?: number;
  shares?: number;
};
export type Split = {
  memberId: string;
  shareMinor: number;
  baseShareMinor: number;
  weight: number | null;
};
export function convert(
  draft: Draft,
  base: string,
): { baseAmount: Money; splits: Split[] };
export type Draft = {
  fxRate?: string;
  expectedCurrency?: string;
  title: string;
  amount: Money;
  paidByMemberId: string;
  category: string;
  expenseDate: string;
  splitMethod: Method;
  splits: SplitInput[];
  notes?: string | null;
};
export type Expense = Omit<Draft, "splits"> & {
  id: string;
  tripId: string;
  version: number;
  baseAmount: Money;
  splits: Split[];
  deletedAt?: string | null;
  pending?: boolean;
  createdBy?: string;
  itineraryItemId?: string | null;
};
export type Balance = {
  memberId: string;
  paid: Money;
  owed: Money;
  net: Money;
  settled: Money;
};
export function split(
  amount: number,
  method: Method,
  inputs: SplitInput[],
): Split[];
export function allocate(
  amount: number,
  weights: number[],
  ids: string[],
): number[];
export function balances(
  currency: string,
  ids: string[],
  expenses: Expense[],
  payments?: Settlement[],
): Balance[];
export function inputsOf(expense: Expense): SplitInput[];
export function parseAmount(text: string, currency: string): number;
export function decimal(value: number, currency: string): string;
export function toBase(
  amount: number,
  rateScaled: number,
  currency: string,
  baseCurrency: string,
): number;
export function splitInputs(
  method: Method,
  rows: { memberId: string; value: string }[],
  currency: string,
): SplitInput[];
export const methods: Method[];
export const categories: string[];
export type ExpenseForm = Omit<Draft, "amount" | "splits" | "notes"> & {
  unit: string;
  rate: string;
  originalCurrency: string;
  amount: string;
  values: Record<string, string | undefined>;
  notes: string;
};
export function expenseForm(
  ids: string[],
  currency: string,
  date: string,
  old?: Expense,
): ExpenseForm;
export function quotePath(form: ExpenseForm): string;
export type Quote = { rate: string; source: string; date: string };
export function preview(
  form: ExpenseForm,
  currency: string,
  activeIds?: string[],
): {
  activeValues?: Record<string, string>;
  draft?: Draft;
  parts?: Split[];
  error?: string;
};
export function expensePatch(old: Expense, draft: Draft): Partial<Draft>;
export type Transfer = {
  fromMemberId: string;
  toMemberId: string;
  amount: Money;
};
export type Settlement = Transfer & {
  id: string;
  tripId: string;
  settledOn: string;
  version: number;
  status: "pending" | "confirmed" | "cancelled" | "rejected";
  note?: string | null;
  method?: string | null;
  confirmedAt?: string | null;
  pending?: boolean;
};
export type Decision = "confirm" | "reject" | "cancel";
export function suggestions(
  rows: Pick<Balance, "memberId" | "net">[],
  limit?: number,
): { algorithm: "optimal" | "greedy"; transfers: Transfer[] };

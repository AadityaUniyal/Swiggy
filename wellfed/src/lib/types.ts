// Shapes returned by public.me() (see supabase/migrations/0003_accounts.sql).
export type Role = "student" | "parent";
export type Profile = {
  id: string; role: Role; full_name: string; college: string | null; city: string; veg: boolean; dislikes: string; avatar: string;
  // Students only: where riders hand over food, and the hostel's gate time ("22:30:00").
  hostel?: string | null; gate?: string | null; curfew?: string | null;
};
export type Sharing = { meals: boolean; healthy: boolean; balance: boolean };
export type Entry = {
  id: string; kind: "allowance" | "topup" | "treat" | "bonus" | "meal" | "mess"; amount: number; healthy: boolean | null;
  details: { title?: string; vendor?: string; order_ref?: string; kcal?: number; protein?: number; score?: number; server?: string } | null;
  note: string | null; created_at: string;
};
export type TopupRequest = { id: string; amount: number; reason: string | null; status: "pending" | "approved" | "declined"; created_at: string };
export type Week = { meals: number; healthy: number; mess: number; ordered: number; spent: number };
export type Month = { funded: number; spent: number; mess: number; ordered: number };
// Money as the parent sees it: whether the allowance will last the month, never the exact amount (unless shared).
// A hostel run: hostel-mates ordering from one place share a rider to the gate. Never says who.
export type Pool = { id: string; vendor: string; gate: string | null; hostel: string; closes_at: string; demo: boolean; orders: number; joined: boolean };
export type MoneyStatus = "waiting" | "low" | "tight" | "on_track";
// The last full Monday-Sunday week in India; dates are YYYY-MM-DD.
export type LastWeek = { start: string; end: string; meals: number; mess: number; healthy: number };
export type StudentFamily = {
  id: string; monthly_need: number; monthly_allowance: number | null; healthy_bonus: number;
  parent: { full_name: string; avatar: string } | null; invite_active: boolean; sharing: Sharing;
  money_status: MoneyStatus; last_week: LastWeek; balance: number; streak: number; week: Week; month: Month; ledger: Entry[]; requests: TopupRequest[];
};
export type ParentFamily = {
  id: string; monthly_need: number; monthly_allowance: number | null; healthy_bonus: number;
  student: { full_name: string; avatar: string; college: string | null; city: string };
  // Only what the student shares: null means not shared. The week is the last full week, not live.
  money_status: MoneyStatus; balance: number | null;
  week: { start: string; end: string; meals: number | null; mess: number | null; healthy: number | null };
  month_funded: number; funding: Pick<Entry, "kind" | "amount" | "note" | "created_at">[]; requests: TopupRequest[];
};
export type Me = { email?: string; profile: Profile | null; family?: StudentFamily | null; families?: ParentFamily[] };

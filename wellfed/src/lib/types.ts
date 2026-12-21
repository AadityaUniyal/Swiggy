// Shapes returned by public.me() (see supabase/migrations/0003_accounts.sql).
export type Role = "student" | "parent";
export type Profile = { id: string; role: Role; full_name: string; college: string | null; city: string; veg: boolean; dislikes: string; avatar: string };
export type Sharing = { meals: boolean; healthy: boolean; balance: boolean };
export type Entry = {
  id: string; kind: "allowance" | "topup" | "treat" | "bonus" | "meal" | "mess"; amount: number; healthy: boolean | null;
  details: { title?: string; vendor?: string; order_ref?: string; kcal?: number; protein?: number; score?: number; server?: string } | null;
  note: string | null; created_at: string;
};
export type TopupRequest = { id: string; amount: number; reason: string; status: "pending" | "approved" | "declined"; created_at: string };
export type Week = { meals: number; healthy: number; mess: number; ordered: number; spent: number };
export type Month = { funded: number; spent: number; mess: number; ordered: number };
export type StudentFamily = {
  id: string; monthly_need: number; monthly_allowance: number | null; healthy_bonus: number;
  parent: { full_name: string; avatar: string } | null; invite_active: boolean; sharing: Sharing;
  balance: number; streak: number; week: Week; month: Month; ledger: Entry[]; requests: TopupRequest[];
};
export type ParentFamily = {
  id: string; monthly_need: number; monthly_allowance: number | null; healthy_bonus: number;
  student: { full_name: string; avatar: string; college: string | null; city: string }; sharing: Sharing;
  week_meals: number | null; week_mess: number | null; week_healthy_pct: number | null; streak: number | null; balance: number | null;
  month_funded: number; funding: Pick<Entry, "kind" | "amount" | "note" | "created_at">[]; requests: TopupRequest[];
};
export type Me = { email?: string; profile: Profile | null; family?: StudentFamily | null; families?: ParentFamily[] };

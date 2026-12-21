export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

// Days left in the current month in India, counting today.
export function daysLeftInMonth(now = new Date()) {
  const ist = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const last = new Date(ist.getFullYear(), ist.getMonth() + 1, 0).getDate();
  return last - ist.getDate() + 1;
}

// How much the student can spend per day and still last till month end.
export const safePerDay = (balance: number, days = daysLeftInMonth()) => Math.max(0, Math.floor(balance / Math.max(1, days)));

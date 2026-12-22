import Link from "next/link";
import { Wordmark } from "@/components/brand";
import NewPassword from "./new-password";

export const metadata = { title: "New password" };

export default function ResetPasswordPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-canvas px-5 py-10">
      <div className="grid w-full max-w-sm justify-items-center gap-8">
        <Link href="/" aria-label="WellFed home"><Wordmark size={32} /></Link>
        <NewPassword />
      </div>
    </main>
  );
}

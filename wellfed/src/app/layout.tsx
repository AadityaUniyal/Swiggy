import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { Wordmark } from "@/components/brand";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "WellFed · parents fund it, students eat well", template: "%s · WellFed" },
  description: "A monthly food allowance from parents to hostel students, spent on Swiggy, with privacy-first weekly check-ins.",
  robots: { index: false, follow: false }, // competition prototype
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-10 border-b border-line bg-cream/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
            <Link href="/" aria-label="WellFed home"><Wordmark size={32} /></Link>
            <span className="hidden text-xs text-muted sm:block">Concept for Swiggy · Food for Thought 2.0 · payments simulated</span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-10">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          WellFed is a student prototype. Restaurant data is fictional; no real money moves.
        </footer>
      </body>
    </html>
  );
}

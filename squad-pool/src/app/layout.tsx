import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Squad Pool · celebrate together on Swiggy",
  description: "Pool money with friends and let AI plan the celebration across Swiggy Food, Instamart, Dineout and Scenes.",
  robots: { index: false, follow: false }, // competition prototype: not for public indexing
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
            <Link href="/" className="text-lg font-extrabold">
              <span className="text-brand">●</span> Squad Pool
            </Link>
            <span className="text-xs text-muted">Prototype for Swiggy Food for Thought 2.0 · payments simulated</span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8">{children}</main>
      </body>
    </html>
  );
}

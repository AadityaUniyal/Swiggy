import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: "WellFed · parents fund it, students eat well", template: "%s · WellFed" },
  description: "A monthly food allowance from parents to hostel students, spent on Swiggy, with an AI mess-menu check and privacy-first weekly check-ins.",
  robots: { index: false, follow: false }, // not public yet: keep out of search engines until launch
  applicationName: "WellFed",
};

export const viewport: Viewport = { themeColor: "#fff7ec", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} ${bricolage.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

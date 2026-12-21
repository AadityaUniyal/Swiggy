import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["600", "700", "800"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "WellFed · eat well, make it to month end", template: "%s · WellFed" },
  description: "A monthly food allowance parents fund and hostel students spend on Swiggy, with a mess-menu check, a daily budget and private weekly check-ins.",
  robots: { index: false, follow: false }, // not public yet: keep out of search engines until launch
  applicationName: "WellFed",
};

export const viewport: Viewport = { themeColor: "#fafaf5", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${bricolage.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

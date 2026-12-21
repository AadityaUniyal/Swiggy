import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Inter_Tight } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["500", "600", "700"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "WellFed · food money that lasts the month", template: "%s · WellFed" },
  description: "A monthly food allowance parents fund and hostel students spend on Swiggy, with a mess-menu check, a daily safe-to-spend and private weekly check-ins.",
  robots: { index: false, follow: false }, // not public yet: keep out of search engines until launch
  applicationName: "WellFed",
};

export const viewport: Viewport = { themeColor: "#f6f6f8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}

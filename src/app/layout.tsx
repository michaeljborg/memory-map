import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  weight: "600",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Memory Map",
  description: "Our private scrapbook of dates.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#e9e3ff",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

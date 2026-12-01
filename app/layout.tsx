import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FINTRACK AI — Personal Finance",
  description: "AI-powered personal finance management",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}

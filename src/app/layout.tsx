import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Oryna Reply | Customer email replies",
  description:
    "Customer email replies, drafts, and inbox triage for small businesses.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}

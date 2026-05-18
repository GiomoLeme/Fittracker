import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fittracker",
  description: "App web para acompanhar treinos, metas e evolucao na academia.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}

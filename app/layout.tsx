import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ankommen: German paperwork, explained in English",
  description:
    "Anmeldung, residence permit, health insurance, Rundfunkbeitrag, tax ID, Wohngeld and working rules for international students in Marburg. Every answer cites the official source.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f6f3ec" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

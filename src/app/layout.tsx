import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "+1 — Unlock Rooms You Didn't Know Existed",
  description: "A two-sided marketplace where people share their plus-one event invites with others.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Playfair+Display:wght@600;700;800&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}

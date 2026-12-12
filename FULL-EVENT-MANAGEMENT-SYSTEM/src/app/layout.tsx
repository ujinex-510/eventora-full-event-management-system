import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EVENTORA — One Platform. Every Event. Zero Chaos.",
  description:
    "Unified event management ecosystem with SmartFlow capacity control, automated waitlist promotion, QR SmartPass tickets, and live attendance pulse.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col vignette-light-backdrop text-[#141D38]">
        {children}
      </body>
    </html>
  );
}

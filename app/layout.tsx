import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LiveCue PRO — Live Band & Stage Management Suite",
  description:
    "Setlists with built-in click and lyrics, sound engineer stage plots, tuner, gig payout splitter, and gear vault.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
    },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" className="dark">
      <body className="bg-zinc-950 text-zinc-100 antialiased selection:bg-emerald-400 selection:text-zinc-950">
        {children}
      </body>
    </html>
  );
}

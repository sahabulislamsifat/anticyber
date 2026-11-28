import type { Metadata } from "next";
import { JetBrains_Mono, Syne } from "next/font/google";
import "./globals.css";

const syne = Syne({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "EXOSOLE // ANTI CYBER — COLLECTION-50",
  description:
    "Real-time 3D parametric footwear showcase featuring orbital collection navigation, macro engineering breakdown, and GLSL shader inspection.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${syne.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-[#06070a] font-mono text-[#f4f5f7] antialiased">
        {children}
      </body>
    </html>
  );
}

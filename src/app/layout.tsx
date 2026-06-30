import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Connected Banking Summit | Africa & Middle East's Premier Banking Event",
  description:
    "Connecting Financial Leaders Across Africa and the Middle East. Join 5,000+ delegates, 300+ speakers, and 200+ sponsors at the region's most prestigious banking technology summit.",
  keywords: [
    "Connected Banking Summit",
    "banking conference",
    "fintech",
    "Africa banking",
    "Middle East banking",
    "digital banking",
    "financial technology",
    "banking innovation",
  ],
  authors: [{ name: "Connected Banking Summit" }],
  icons: {
    icon: "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🏦</text></svg>",
  },
  openGraph: {
    title: "Connected Banking Summit",
    description:
      "Africa & Middle East's Premier Banking Event — Connecting Financial Leaders Across the Region",
    type: "website",
    locale: "en_US",
    siteName: "Connected Banking Summit",
  },
  twitter: {
    card: "summary_large_image",
    title: "Connected Banking Summit",
    description:
      "Africa & Middle East's Premier Banking Event",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={false}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
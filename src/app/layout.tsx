import type { Metadata } from "next";
import { Sora, Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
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
      <head>
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=fk-grotesk-neue@300,400,500,600,700&display=swap"
        />
      </head>
      <body
        className={`${sora.variable} ${inter.variable} antialiased bg-background text-foreground min-h-screen flex flex-col`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange={true}
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
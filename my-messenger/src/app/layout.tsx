import { Providers } from "@/components/providers";
import { cn } from "@/lib/utils";
import type { Metadata } from "next";
import "./globals.css";

import { Manrope } from "next/font/google";

const manrope = Manrope({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "My Messenger",
  description: "Messenger Application",
  applicationName: "My Messenger",

  icons: {
    icon: "/logo.png",
  },

  openGraph: {
    title: "My Messenger",
    description: "modern messaging application for simple conversations",
    type: "website",
    siteName: "My Messenger",
  },

  twitter: {
    card: "summary",
    title: "My Messenger",
    description: "modern messaging application for simple conversations",
  },

};


export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased scrollbar-thumb-background-tertiary scrollbar-thin" suppressHydrationWarning>
      <body className={cn("min-h-full flex flex-col bg-background text-foreground", manrope.className)}>

        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

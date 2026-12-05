import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Providers } from "@/components/providers"
import "./globals.css"

const geist = Geist({ variable: "--font-geist", subsets: ["latin"], display: "swap" })
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" })

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://baton-ai-whatsapp-assistant.vercel.app"

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Baton · AI WhatsApp assistant that books appointments", template: "%s · Baton" },
  description:
    "Baton answers your business's WhatsApp in seconds from your own price list and FAQ, offers real appointment times, books them, and hands tricky chats to a person.",
  applicationName: "Baton",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: "Baton",
    title: "Baton · AI WhatsApp assistant for salons and clinics",
    description: "Answers from your price list, books real slots, hands off to a human when it should.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Baton AI WhatsApp assistant" }],
  },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/icon.svg" },
}

export const viewport: Viewport = { themeColor: "#0b0d0c", colorScheme: "dark" }

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`dark ${geist.variable} ${geistMono.variable} antialiased`} data-theme="dark">
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}

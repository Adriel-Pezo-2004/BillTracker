import type { Metadata, Viewport } from "next"
import { Overpass, Overpass_Mono } from "next/font/google"
import type { ReactNode } from "react"

import { BRAND } from "@/lib/brand"
import { ToastProvider } from "@/components/ui/notice"
import "./globals.css"

const overpass = Overpass({
  subsets: ["latin"],
  variable: "--font-overpass",
  display: "swap",
})

const overpassMono = Overpass_Mono({
  subsets: ["latin"],
  variable: "--font-overpass-mono",
  display: "swap",
})

// El título lo pone cada pantalla con <title>, porque son componentes de cliente.
export const metadata: Metadata = {
  applicationName: BRAND.name,
  description: BRAND.description,
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0A1628",
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={`${overpass.variable} ${overpassMono.variable}`}>
      <body>
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  )
}

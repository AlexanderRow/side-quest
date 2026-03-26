import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import Navigation from '@/components/Navigation'
import NotificationBell from '@/components/NotificationBell'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Side Quest - RPG Quest Tracker',
  description: 'A mobile-first PWA quest tracker app with RPG-style progression',
  manifest: '/manifest.json',
  themeColor: '#0a1628',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Side Quest',
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: '#0a1628',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="mobile-web-app-capable" content="yes" />
      </head>
      <body className={`${inter.className} bg-forest-900 text-white min-h-screen overflow-x-hidden`}>
        {/* Top bar - mobile only */}
        <div className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-4 py-2 bg-forest-900/90 backdrop-blur-sm border-b border-emerald-500/10 lg:hidden">
          <h1 className="text-lg font-bold">
            <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent">
              Side Quest
            </span>
          </h1>
          <NotificationBell />
        </div>

        {/* Desktop layout with sidebar */}
        <div className="lg:flex">
          <Navigation />
          <main className="pb-20 pt-12 lg:pt-0 lg:pb-0 min-h-screen flex-1 lg:ml-64">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </body>
    </html>
  )
}

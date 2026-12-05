import type { Metadata, Viewport } from 'next'
import { APP_DESCRIPTION, APP_NAME, APP_SHORT_NAME } from '@/core/brand'
import { firstPaintScript } from '@/core/first-paint'
import './globals.css'

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  robots: { index: false, follow: false },
  // On an iPhone, a reader added to the home screen opens without Safari's bars.
  appleWebApp: { capable: true, title: APP_SHORT_NAME, statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  // The colors of Paper and Night, which Match system shows. The first-paint script and the reader set the chosen theme's.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141414' },
  ],
}


export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: firstPaintScript }} /></head>
    <body>{children}</body>
  </html>
}

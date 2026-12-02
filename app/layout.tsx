// app/layout.tsx
import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Deao QR — Free QR Code Generator',
  description: 'Generate static & dynamic QR codes with analytics, custom slugs, and more. Free forever by Deao Studios.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL || 'https://qr.deaostudios.cloud'),
  openGraph: {
    title: 'Deao QR — Free QR Code Generator',
    description: 'Generate static & dynamic QR codes with analytics, custom slugs, and more.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Mono:ital,wght@0,300;0,400;0,500;1,300&family=Instrument+Serif:ital@0;1&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        {children}
      </body>
    </html>
  )
}

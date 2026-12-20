import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const DEFAULT_SITE_URL = 'https://meterline-sable.vercel.app'
const DEFAULT_OG_IMAGE = '/screenshots/og.png'
const DEFAULT_OG_ALT = 'Meterline — LLM Cost Optimizer'

function getSiteUrl(): URL {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim()
  if (configured) return new URL(configured)
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim()
  if (vercelUrl) return new URL(`https://${vercelUrl}`)
  return new URL(DEFAULT_SITE_URL)
}

export const metadata: Metadata = {
  metadataBase: getSiteUrl(),
  title: DEFAULT_OG_ALT,
  description:
    'Describe your LLM API workload and see current spend, cheaper models that meet your quality bar, and monthly and annual savings.',
  openGraph: {
    title: DEFAULT_OG_ALT,
    description:
      'Find out what your LLM workload should cost. Deterministic cost engine with caching, batch, routing, and committed capacity savings.',
    url: '/',
    type: 'website',
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: DEFAULT_OG_ALT }],
  },
  twitter: {
    card: 'summary_large_image',
    title: DEFAULT_OG_ALT,
    description:
      'Find out what your LLM workload should cost. Deterministic cost engine with caching, batch, routing, and committed capacity savings.',
    images: [DEFAULT_OG_IMAGE],
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  )
}

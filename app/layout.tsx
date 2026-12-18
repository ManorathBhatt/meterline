import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: 'Meterline — LLM Cost Optimizer',
  description:
    'Describe your LLM API workload and see current spend, cheaper models that meet your quality bar, and monthly and annual savings.',
  openGraph: {
    title: 'Meterline — LLM Cost Optimizer',
    description:
      'Find out what your LLM workload should cost. Deterministic cost engine with caching, batch, routing, and committed capacity savings.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Meterline — LLM Cost Optimizer',
    description:
      'Find out what your LLM workload should cost. Deterministic cost engine with caching, batch, routing, and committed capacity savings.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  )
}

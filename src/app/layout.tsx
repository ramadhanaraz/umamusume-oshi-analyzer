// app/layout.tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#070b16',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://uma-oshi-analyzer.vercel.app'),
  title: {
    default: 'Umawife Analyzer — Oshi Matchmaker & Fandom Profile',
    template: '%s | Umawife Analyzer',
  },
  description:
    'Rank your Top 50 favorite Umamusume trainees with an interactive 3-phase Oshi Matchmaker tournament, explore Tracen bios & secrets, discover your trainer archetype, and export custom HD profile cards.',
  applicationName: 'Umawife Analyzer',
  keywords: [
    'Umamusume',
    'Uma Musume',
    'Pretty Derby',
    'Umawife Analyzer',
    'Oshi Sorter',
    'Oshi Matchmaker',
    'Top 50 Oshis',
    'Umander',
    'Fandom Profile',
    'Agnes Digital',
    'GameTora',
  ],
  authors: [{ name: 'Uma Oshi Community' }],
  creator: 'Umamusume Fan Project',
  publisher: 'Umawife Analyzer',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://uma-oshi-analyzer.vercel.app/',
    siteName: 'Umawife Analyzer',
    title: 'Umawife Analyzer — Oshi Matchmaker & Fandom Profile',
    description:
      'Match and rank your ultimate 50 Oshis with Agnes Digital! Explore Tracen bios & secrets, discover your trainer archetype, and export high-res profile cards.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Umawife Analyzer — Oshi Matchmaker & Fandom Profile Preview Banner',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Umawife Analyzer — Oshi Matchmaker & Fandom Profile',
    description:
      'Match and rank your ultimate 50 Oshis with Agnes Digital! Explore Tracen bios & secrets, discover your trainer archetype, and export high-res profile cards.',
    images: ['/og-image.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" data-theme="dark">
      <body className="bg-[#070b16] text-slate-100 antialiased selection:bg-pink-500 selection:text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}
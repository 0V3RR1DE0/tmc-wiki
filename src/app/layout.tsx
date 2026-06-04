import type { Metadata } from 'next';
import { Inter, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { Navbar, Footer } from '@/components/layout/';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  weight: ['400', '500', '600'],
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
  weight: ['500', '700'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  weight: ['400', '500'],
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://tmc-archive.org'),
  title: {
    default: 'TMC Archive',
    template: '%s — TMC Archive',
  },
  description: 'A technical Minecraft knowledge base. Community-maintained, editor-reviewed.',
  openGraph: {
    siteName: 'TMC Archive',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans bg-[var(--color-dusty-lavender-950)] text-[var(--color-dusty-lavender-50)] min-h-screen flex flex-col">
        <Navbar />
        <main className="flex-1 flex flex-col w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { CarPoolProvider } from '@/context/carpool-context';
import './globals.css';

const plusJakarta = localFont({
  src: '../../node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
  variable: '--font-display',
  weight: '200 800',
  display: 'swap',
});

const inter = localFont({
  src: '../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--font-body',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CarPool — Hyper-Local Car Group Buying & Dealer Auction Platform',
  description:
    'Group up locally with verified RTO-zone buyers to unlock fleet-level car prices via reverse dealership auctions.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${plusJakarta.variable} ${inter.variable}`}>
      <body>
        <CarPoolProvider>{children}</CarPoolProvider>
      </body>
    </html>
  );
}

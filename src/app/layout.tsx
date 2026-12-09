import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { StuntingProvider } from '@/context/StuntingContext';
import Toast from '@/components/Toast';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Sistem Pakar Deteksi Stunting Ibu Hamil | Universitas Janabadra',
  description:
    'Sistem Pakar Deteksi Dini Risiko Stunting Ibu Hamil menggunakan kombinasi algoritma Case-Based Reasoning (CBR) dan Certainty Factor (CF) - Informatika Universitas Janabadra.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased scroll-smooth`}
    >
      <body className="min-h-full flex flex-col font-sans bg-slate-50 text-slate-800">
        <StuntingProvider>
          <Toast />
          {children}
        </StuntingProvider>
      </body>
    </html>
  );
}

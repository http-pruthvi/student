import React from 'react';
import './globals.css';
import { Inter } from 'next/font/google';
import type { Metadata } from 'next';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import I18nProvider from '@/components/providers/I18nProvider';
import { SkipNavLink } from '@/components/common/SkipNavLink';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Margdarshak - Your Career Guide',
  description: 'AI-powered career guidance and holistic learning platform aligned with NEP 2020. Empowering students with personalized mentorship, skill development, and career pathways.',
  keywords: 'career guidance, education, NEP 2020, AI tutor, mentorship, learning, India, student development, holistic education',
  authors: [{ name: 'Margdarshak Team' }],
  openGraph: {
    title: 'Margdarshak - Your Career Guide',
    description: 'AI-powered career guidance and holistic learning platform',
    type: 'website',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en">
      <head>
        <meta name="theme-color" content="#ffffff" />
      </head>
      <body className={inter.className}>
        <SkipNavLink />
        <ErrorBoundary>
          <ThemeProvider>
            <I18nProvider>
              <AuthProvider>
                {children}
              </AuthProvider>
            </I18nProvider>
          </ThemeProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
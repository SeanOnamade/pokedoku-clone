import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
// import '@/styles/performance.css'; // Advanced performance CSS (disabled for now)
import { AuthProvider } from '@/components/AuthProvider';
import { SettingsProvider } from '@/contexts/SettingsContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Pokedoku Clone',
  description: 'A daily puzzle game combining Pokémon knowledge with grid-based logic puzzles',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <ErrorBoundary>
          <AuthProvider>
            <SettingsProvider>
              {children}
            </SettingsProvider>
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
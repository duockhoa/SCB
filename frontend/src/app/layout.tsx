import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from 'sonner';
import QueryProvider from '@/components/providers/QueryProvider';
import { SocketProvider } from '@/components/providers/SocketProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Quản Lý Hồ Sơ CB',
  description: 'Hệ thống quản lý số công bố sản phẩm SCB',
  icons: {
    icon: '/dkpharmalogo.png',
    shortcut: '/dkpharmalogo.png',
    apple: '/dkpharmalogo.png',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <head>
        <link rel="icon" href="/dkpharmalogo.png?v=2" type="image/png" sizes="any" />
        <link rel="shortcut icon" href="/dkpharmalogo.png?v=2" type="image/png" />
        <link rel="apple-touch-icon" href="/dkpharmalogo.png?v=2" />
      </head>
      <body className={inter.className}>
        <QueryProvider>
          <SocketProvider>
            {children}
            <Toaster position="top-right" richColors closeButton />
          </SocketProvider>
        </QueryProvider>
      </body>
    </html>
  );
}

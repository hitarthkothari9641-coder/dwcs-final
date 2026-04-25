import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from 'react-hot-toast';

export const metadata: Metadata = {
  title: 'Dynasty Wars Control System',
  description: 'Live event control platform — Gavel & Globe MUN Club',
  icons: { icon: '/favicon.svg', shortcut: '/favicon.svg', apple: '/logo.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;800;900&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@24,400,0,0" rel="stylesheet" />
      </head>
      <body className="bg-surface text-on-surface min-h-screen antialiased">
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#15202c',
              color: '#d8e3f4',
              border: '1px solid rgba(229,196,131,0.3)',
              borderRadius: '0',
              fontFamily: 'Inter, sans-serif',
            },
            success: { iconTheme: { primary: '#e5c483', secondary: '#09141f' } },
            error: { iconTheme: { primary: '#ffb4ab', secondary: '#09141f' } },
          }}
        />
      </body>
    </html>
  );
}

import type { Metadata } from 'next';
import { Nunito_Sans } from 'next/font/google'; // Changed to Nunito_Sans
import './globals.css';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/toaster';

const nunitoSans = Nunito_Sans({ // Initialized Nunito_Sans
  subsets: ['latin'],
  variable: '--font-nunito-sans', // CSS variable for Nunito Sans
  weight: ['400', '600', '700', '800'], // Added weights used in page.tsx
});

export const metadata: Metadata = {
  title: 'Goalscape - Manage Your Daily Goals',
  description:
    'Set, view, and manage your daily goals locally. Stay motivated and track your progress.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${nunitoSans.variable} font-sans antialiased`} // Used nunitoSans variable and added generic font-sans
        suppressHydrationWarning
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}

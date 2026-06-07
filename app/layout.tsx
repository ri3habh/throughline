import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Throughline',
  description: 'Creative writing with live inspiration',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="ivory" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  )
}

import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Throughline',
  description: 'AI-powered writing assistant',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

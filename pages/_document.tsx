import { Html, Head, Main, NextScript } from 'next/document'

export default function Document() {
  return (
    <Html lang="en" className="dark">
      <Head>
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="mobile-web-app-capable" content="yes" />
      </Head>
      <body className="bg-slate-900 text-white min-h-screen overflow-x-hidden">
        <Main />
        <NextScript />
      </body>
    </Html>
  )
}
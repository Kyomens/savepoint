import localFont from 'next/font/local';
import Header from '@/components/Header';
import './globals.css';

// Uma fonte só: Archivo. Estreita e pesada nos títulos, normal no texto.
const archivo = localFont({
  src: './fonts/archivo.woff2',
  variable: '--font-archivo',
  weight: '100 900',
  declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
  adjustFontFallback: 'Arial',
});

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://savepoint-kyomens.vercel.app'),
  openGraph: { siteName: 'Savepoint', locale: 'pt_BR', type: 'website' },
  twitter: { card: 'summary_large_image' },
  title: { default: 'Savepoint', template: '%s · Savepoint' },
  description: 'Anote o que você jogou, diga o que achou e converse com quem jogou também.',
};

export const viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#17181a' },
    { media: '(prefers-color-scheme: light)', color: '#f1f2f0' },
  ],
};

// Aplica o tema salvo antes da página aparecer (evita "piscar")
const themeScript = `(function(){try{var t=localStorage.getItem('tema');if(!t||t==='auto'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'claro':'escuro'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='escuro'}})();`;

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" data-theme="escuro" suppressHydrationWarning className={archivo.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Header />
        {children}
      </body>
    </html>
  );
}

import './globals.css';

export const metadata = { title: 'Painel Operacional', description: 'Monitoramento de AFM/APS' };
export const viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}

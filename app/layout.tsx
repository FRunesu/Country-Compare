import './globals.css';
import './buying.css';
import { Inter, Space_Grotesk } from 'next/font/google';
const inter = Inter({subsets:['latin'], variable:'--font-inter'}); const space = Space_Grotesk({subsets:['latin'], variable:'--font-space'});
export const metadata = { title:'ReloParity — move with the full picture', description:'Compare purchasing power, taxes, lifestyle costs and landing costs across locations.' };
export default function RootLayout({children}:{children:React.ReactNode}) { return <html lang="en"><body className={`${inter.variable} ${space.variable}`}>{children}</body></html>; }


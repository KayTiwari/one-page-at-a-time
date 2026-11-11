import type { Metadata, Viewport } from 'next'
import { APP_DESCRIPTION, APP_NAME } from '@/core/brand'
import { initialState, STORAGE_KEY } from '@/core/storage'
import './globals.css'

export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  robots: { index: false, follow: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#141414' },
  ],
}

// Runs before first paint. Sets data-theme from the saved preference, as decodeState reads it: earlier builds saved
// light and dark, which are Paper and Night now, and anything else follows the system. Sets data-font and
// data-contents the same way, so the page is set in the right typeface and width from the start. When the saved
// place, a ?page link, or the text size differs from the default page the server renders, it sets data-restoring,
// which hides the page until the reader has put the right one in place. A timer clears it in case the app never loads.
const firstPaintScript = `(function(){var d=document.documentElement,s,t,f,p;try{s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}))}catch(e){}
try{t=s.preferences.theme}catch(e){}if(t==='light')t='paper';if(t==='dark')t='night';
if(['paper','warm','night','dusk'].indexOf(t)<0)t=matchMedia('(prefers-color-scheme: dark)').matches?'night':'paper';d.setAttribute('data-theme',t);
try{f=s.preferences.font}catch(e){}d.setAttribute('data-font',['literata','atkinson'].indexOf(f)<0?'source-serif':f);
try{d.setAttribute('data-contents',s.preferences.contentsOpen===true?'open':'closed')}catch(e){d.setAttribute('data-contents','closed')}
try{p=new URLSearchParams(location.search).get('page')}catch(e){}
if((p&&p!=='${initialState.page}')||(s&&(s.page!==${initialState.page}||s.blockId!==${JSON.stringify(initialState.blockId)}||(s.preferences&&s.preferences.fontSize!==${initialState.preferences.fontSize})))){d.setAttribute('data-restoring','');setTimeout(function(){d.removeAttribute('data-restoring')},2500)}})()`

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: firstPaintScript }} /></head>
    <body>{children}</body>
  </html>
}

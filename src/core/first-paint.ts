import { initialState, STORAGE_KEY } from './storage'
import { ACCENT_CONTRAST, PRESETS, PRESET_THEMES, TEXT_CONTRAST } from './theme'

const papers = Object.fromEntries(PRESET_THEMES.map((theme) => [theme, PRESETS[theme].colors.paper]))
const darks = PRESET_THEMES.filter((theme) => PRESETS[theme].dark)

/**
 * Runs in the page's head before first paint, so it is plain script in a string. It sets `data-theme` from the saved
 * preference as `decodeState` and `resolveTheme` read it: earlier builds saved light and dark, which are Paper and
 * Night now, a Custom theme needs four readable colors, and anything else follows the system. It gives the browser's
 * own bar the page color once the head is in. It sets `data-font` and `data-contents` the same way, so the page is set
 * in the right typeface and width from the start. When the saved place, a ?page link, or the text size differs from
 * the default page the server renders, it sets `data-restoring`, which hides the page until the reader has put the
 * right one in place. A timer clears it in case the app never loads. `first-paint.test.ts` runs it against the same
 * cases as the app's own code.
 */
export const firstPaintScript = `(function(){var d=document.documentElement,s,t,f,p,c,k,paper;try{s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}))}catch(e){}
function L(h){var v=[1,3,5].map(function(i){var x=parseInt(h.substr(i,2),16)/255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)});return .2126*v[0]+.7152*v[1]+.0722*v[2]}
function C(a,b){a=L(a);b=L(b);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05)}
function H(h){return typeof h==='string'&&/^#[0-9a-f]{6}$/.test(h)}
var P=${JSON.stringify(papers)},D=${JSON.stringify(darks)};
try{t=s.preferences.theme}catch(e){}if(t==='light')t='paper';if(t==='dark')t='night';
try{c=s.preferences.customTheme}catch(e){}
if(t==='custom'&&c&&H(c.paper)&&H(c.ink)&&H(c.accent)&&H(c.mark)&&C(c.ink,c.paper)>=${TEXT_CONTRAST}&&C(c.accent,c.paper)>=${ACCENT_CONTRAST}){
k=L(c.paper)<.179;paper=c.paper;d.style.setProperty('--custom-paper',c.paper);d.style.setProperty('--custom-ink',c.ink);d.style.setProperty('--custom-accent',c.accent);
d.style.setProperty('--custom-mark',c.mark);d.style.setProperty('--custom-mark-ink',L(c.mark)<.179?'#ffffff':'#111111')}
else{if(!P.hasOwnProperty(t))t=matchMedia('(prefers-color-scheme: dark)').matches?'night':'paper';k=D.indexOf(t)>=0;paper=P[t]}
d.setAttribute('data-theme',t);d.setAttribute('data-scheme',k?'dark':'light');
function M(){var m=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<m.length;i++)m[i].setAttribute('content',paper)}
M();document.addEventListener('DOMContentLoaded',M);
try{f=s.preferences.font}catch(e){}d.setAttribute('data-font',['literata','atkinson'].indexOf(f)<0?'source-serif':f);
try{d.setAttribute('data-contents',s.preferences.contentsOpen===true?'open':'closed')}catch(e){d.setAttribute('data-contents','closed')}
try{p=new URLSearchParams(location.search).get('page')}catch(e){}
if((p&&p!=='${initialState.page}')||(s&&(s.page!==${initialState.page}||s.blockId!==${JSON.stringify(initialState.blockId)}||(s.preferences&&s.preferences.fontSize!==${initialState.preferences.fontSize})))){d.setAttribute('data-restoring','');setTimeout(function(){d.removeAttribute('data-restoring')},2500)}})()`

/**
 * Keeps the reader on the device, so the book opens with no connection. In a production build this registers the
 * service worker (`public/sw.js`) and, once the page has loaded, sends it the list of files the page fetched. The
 * worker keeps them and answers. `onKept` runs when every file is kept. Returns a function that stops listening.
 *
 * A development build registers nothing: its files change under the same names, which a kept copy would hide.
 */
export function keepForOffline(onKept: () => void) {
  if (process.env.NODE_ENV !== 'production' || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return () => {}
  const workers = navigator.serviceWorker
  const onMessage = (event: MessageEvent) => { if (event.data?.type === 'kept' && event.data.whole === true) onKept() }
  workers.addEventListener('message', onMessage)
  const send = async () => {
    await workers.register('/sw.js')
    const registration = await workers.ready
    const loaded = performance.getEntriesByType('resource').map((entry) => entry.name)
    registration.active?.postMessage({ type: 'keep', urls: [new URL('/', window.location.href).href, ...loaded] })
  }
  // Blocked storage and private windows refuse a worker. The reader works the same without one.
  const start = () => { send().catch(() => {}) }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start, { once: true })
  return () => {
    workers.removeEventListener('message', onMessage)
    window.removeEventListener('load', start)
  }
}

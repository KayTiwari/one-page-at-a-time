// The reader's service worker. It keeps the page and its files on the device, so the book opens with no connection.
// The browser loads this file as it is, with no build step, so it is plain script. src/core/offline.ts registers it
// in a production build and sends it the list of files the page loaded.

const CACHE = 'reader-v1'
const here = self.location.origin

// Recorded narration is fetched as it plays and is not kept: one chapter in two voices is 21 MB. With no
// connection a voice from the device reads.
const left = (url) => url.origin !== here || url.pathname.startsWith('/narration/') || url.pathname === '/sw.js'
// Files under /_next/static are named by what is in them, so one that is kept never needs fetching again.
const fixed = (url) => url.pathname.startsWith('/_next/static/')
const keepable = (response) => response && response.status === 200 && response.type !== 'opaque'

self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('activate', (event) => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== CACHE && name.startsWith('reader-')) await caches.delete(name)
  await self.clients.claim()
})()))

async function put(key, response) {
  if (!keepable(response)) return
  const cache = await caches.open(CACHE)
  await cache.put(key, response.clone())
}

/** A fixed file: the kept copy, or the network the first time. */
async function kept(request) {
  const cache = await caches.open(CACHE)
  const found = await cache.match(request.url)
  if (found) return found
  const response = await fetch(request)
  await put(request.url, response)
  return response
}

/** Anything else of ours, such as the manifest and the icons: the network, and the kept copy when there is none. */
async function fresh(request, key = request.url) {
  try {
    const response = await fetch(request)
    await put(key, response)
    return response
  } catch (error) {
    const found = await (await caches.open(CACHE)).match(key)
    if (found) return found
    throw error
  }
}

/**
 * The page itself. The network first, so a new build shows as soon as there is a connection, and the kept page when
 * the network fails or takes longer than four seconds. The page is kept once, whatever ?page link opened it.
 */
async function page(request) {
  const key = new URL('/', here).href
  const found = await (await caches.open(CACHE)).match(key)
  const live = fresh(request, new URL(request.url).pathname === '/' ? key : request.url)
  if (!found) return live
  // A slow answer still updates the kept page for next time.
  live.catch(() => {})
  const slow = new Promise((resolve) => setTimeout(() => resolve(found), 4000))
  return Promise.race([live.catch(() => found), slow])
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || left(url)) return
  if (request.mode === 'navigate') event.respondWith(page(request))
  else event.respondWith(fixed(url) ? kept(request) : fresh(request))
})

/**
 * The page sends the files it loaded. The first visit loads them before this worker is in charge, so they are
 * fetched here and kept. Fixed files from an earlier build, which the page no longer names, are dropped.
 */
async function keep(urls) {
  const cache = await caches.open(CACHE)
  const wanted = [...new Set(urls)].filter((url) => { try { return !left(new URL(url)) } catch { return false } })
  let count = 0
  for (const url of wanted) {
    if (!await cache.match(url)) {
      try { await put(url, await fetch(url)) } catch { continue }
    }
    if (await cache.match(url)) count += 1
  }
  if (wanted.some((url) => fixed(new URL(url)))) {
    for (const request of await cache.keys()) {
      if (fixed(new URL(request.url)) && !wanted.includes(request.url)) await cache.delete(request)
    }
  }
  return { count, whole: count === wanted.length }
}

self.addEventListener('message', (event) => {
  const data = event.data
  if (!data || data.type !== 'keep' || !Array.isArray(data.urls)) return
  event.waitUntil(keep(data.urls.filter((url) => typeof url === 'string'))
    .then((result) => event.source && event.source.postMessage({ type: 'kept', ...result })))
})

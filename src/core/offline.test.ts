import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const code = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
const ORIGIN = 'https://reader.test'
const at = (path: string) => `${ORIGIN}${path}`

type FetchEvent = { request: { url: string; method: string; mode: string }; response?: Promise<Response>; respondWith: (r: Promise<Response>) => void }

/** Runs the service worker against a pretend browser: caches, a network that can be cut, and a timer the test fires. */
function boot() {
  const handlers: Record<string, (event: never) => void> = {}
  const stores = new Map<string, Map<string, Response>>()
  const key = (k: string | { url: string }) => typeof k === 'string' ? k : k.url
  const caches = {
    open: async (name: string) => {
      if (!stores.has(name)) stores.set(name, new Map())
      const store = stores.get(name)!
      return {
        match: async (k: string | { url: string }) => store.get(key(k))?.clone(),
        put: async (k: string | { url: string }, response: Response) => { store.set(key(k), response) },
        keys: async () => [...store.keys()].map((url) => ({ url })),
        delete: async (k: string | { url: string }) => store.delete(key(k)),
      }
    },
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  }
  const net = { online: true, build: 1, calls: [] as string[], hang: false }
  const fetch = async (input: string | { url: string }) => {
    const url = key(input)
    net.calls.push(url)
    if (net.hang) return new Promise<Response>(() => {})
    if (!net.online) throw new TypeError('Failed to fetch')
    return new Response(`${new URL(url).pathname} from build ${net.build}`, { status: url.includes('missing') ? 404 : 200 })
  }
  const timers: (() => void)[] = []
  const self = {
    location: { origin: ORIGIN }, skipWaiting: () => {}, clients: { claim: async () => {} },
    addEventListener: (type: string, handler: (event: never) => void) => { handlers[type] = handler },
  }
  new Function('self', 'caches', 'fetch', 'setTimeout', code)(self, caches, fetch, (run: () => void) => { timers.push(run) })
  const ask = (path: string, mode = 'no-cors', method = 'GET') => {
    const event: FetchEvent = { request: { url: path.startsWith('http') ? path : at(path), method, mode }, respondWith(r) { this.response = r } }
    handlers.fetch(event as never)
    return event.response
  }
  const text = async (path: string, mode?: string) => (await ask(path, mode))!.text()
  const keep = async (urls: unknown) => {
    const replies: unknown[] = []
    let done: Promise<unknown> = Promise.resolve()
    handlers.message({ data: { type: 'keep', urls }, source: { postMessage: (m: unknown) => replies.push(m) }, waitUntil: (p: Promise<unknown>) => { done = p } } as never)
    await done
    return replies
  }
  const activate = async () => {
    let done: Promise<unknown> = Promise.resolve()
    handlers.activate({ waitUntil: (p: Promise<unknown>) => { done = p } } as never)
    await done
  }
  const stored = () => [...(stores.get('reader-v1')?.keys() ?? [])].map((url) => url.replace(ORIGIN, '')).sort()
  return { ask, text, keep, activate, net, stores, stored, timers }
}

const page = ['/', '/_next/static/chunks/app.111.js', '/_next/static/chunks/app.111.css', '/_next/static/media/serif.222.woff2', '/icons/icon-192.png']

describe('the service worker', () => {
  it('keeps the files the page names, and leaves out recorded sound and other sites', async () => {
    const sw = boot()
    const replies = await sw.keep([...page.map(at), at('/'), at('/narration/heart/1.1.m4a'), 'https://elsewhere.test/x.js', 'not a url', 7])
    expect(sw.stored()).toEqual([...page].sort())
    expect(replies).toEqual([{ type: 'kept', count: page.length, whole: true }])
    // A file that could not be had is not kept, and the page is told the set is not whole.
    expect(await sw.keep([...page.map(at), at('/_next/static/chunks/missing.js')])).toEqual([{ type: 'kept', count: page.length, whole: false }])
    expect(sw.stored()).toEqual([...page].sort())
  })

  it('opens the book with no connection, whatever page link is used', async () => {
    const sw = boot()
    await sw.keep(page.map(at))
    sw.net.online = false
    expect(await sw.text('/', 'navigate')).toBe('/ from build 1')
    expect(await sw.text('/?page=58', 'navigate')).toBe('/ from build 1')
    expect(await sw.text('/_next/static/chunks/app.111.js')).toBe('/_next/static/chunks/app.111.js from build 1')
    expect(await sw.text('/icons/icon-192.png')).toBe('/icons/icon-192.png from build 1')
    // Nothing kept and no network: the failure is the browser's to show.
    await expect(sw.ask('/manifest.webmanifest')).rejects.toThrow('Failed to fetch')
  })

  it('shows a new build as soon as there is a connection, and keeps it for next time', async () => {
    const sw = boot()
    await sw.keep(page.map(at))
    sw.net.build = 2
    expect(await sw.text('/?page=12', 'navigate')).toBe('/ from build 2')
    sw.net.online = false
    expect(await sw.text('/', 'navigate')).toBe('/ from build 2')
    // The new page names new files. The old build's fixed files go, and the rest stay.
    sw.net.online = true
    await sw.keep([at('/'), at('/_next/static/chunks/app.333.js'), at('/icons/icon-192.png')])
    expect(sw.stored()).toEqual(['/', '/_next/static/chunks/app.333.js', '/icons/icon-192.png'])
  })

  it('answers a fixed file from the device without asking the network again', async () => {
    const sw = boot()
    expect(await sw.text('/_next/static/chunks/app.111.js')).toBe('/_next/static/chunks/app.111.js from build 1')
    sw.net.build = 2
    sw.net.calls.length = 0
    expect(await sw.text('/_next/static/chunks/app.111.js')).toBe('/_next/static/chunks/app.111.js from build 1')
    expect(sw.net.calls).toEqual([])
    // Other files of ours ask the network first.
    expect(await sw.text('/icons/icon-192.png')).toBe('/icons/icon-192.png from build 2')
  })

  it('gives the kept page when the network does not answer in four seconds', async () => {
    const sw = boot()
    await sw.keep(page.map(at))
    sw.net.hang = true
    const reply = sw.ask('/', 'navigate')!
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(sw.timers).toHaveLength(1)
    sw.timers[0]()
    expect(await (await reply).text()).toBe('/ from build 1')
  })

  it('leaves alone what is not its to answer', async () => {
    const sw = boot()
    expect(sw.ask('/narration/heart/1.1.m4a')).toBeUndefined()
    expect(sw.ask('https://elsewhere.test/font.woff2')).toBeUndefined()
    expect(sw.ask('/sw.js')).toBeUndefined()
    expect(sw.ask('/', 'navigate', 'POST')).toBeUndefined()
    expect(sw.net.calls).toEqual([])
  })

  it('clears what an earlier version of itself kept', async () => {
    const sw = boot()
    sw.stores.set('reader-v0', new Map())
    sw.stores.set('someone-elses', new Map())
    await sw.keep([at('/')])
    await sw.activate()
    expect([...sw.stores.keys()].sort()).toEqual(['reader-v1', 'someone-elses'])
  })
})

import { APP_NAME } from './brand'

/**
 * The controls a phone shows on its lock screen and a headset carries on its cable: play, pause, and a step back or
 * forward. A browser offers them while a sound file plays, so they work with recorded narration. A device voice
 * plays no sound file, and there most browsers show nothing.
 */
export type MediaControls = { play: () => void; pause: () => void; previous: () => void; next: () => void }

const session = () => typeof navigator === 'undefined' ? undefined : navigator.mediaSession

/** Answers the lock screen's buttons with the reader's own. Returns a function that lets go of them. */
export function connectMediaControls(controls: MediaControls) {
  const media = session()
  if (!media) return () => {}
  const handlers: [MediaSessionAction, () => void][] = [
    ['play', controls.play], ['pause', controls.pause], ['stop', controls.pause],
    ['previoustrack', controls.previous], ['nexttrack', controls.next],
  ]
  // A browser throws for an action it does not know. The others still apply.
  const set = (action: MediaSessionAction, handler: (() => void) | null) => { try { media.setActionHandler(action, handler) } catch { /* not offered here */ } }
  for (const [action, handler] of handlers) set(action, handler)
  return () => {
    for (const [action] of handlers) set(action, null)
    media.metadata = null
    media.playbackState = 'none'
  }
}

/** What the lock screen names: the chapter, the page, and the app, with the app's icon. */
export function showNowReading(chapter: string, page: string, playing: boolean) {
  const media = session()
  if (!media || typeof MediaMetadata === 'undefined') return
  const now = { title: chapter, artist: `Page ${page}`, album: APP_NAME }
  const shown = media.metadata
  if (!shown || shown.title !== now.title || shown.artist !== now.artist) {
    media.metadata = new MediaMetadata({
      ...now,
      artwork: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    })
  }
  media.playbackState = playing ? 'playing' : 'paused'
}

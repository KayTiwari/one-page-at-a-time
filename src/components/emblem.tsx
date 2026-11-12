import type { CSSProperties } from 'react'
import { EMBLEMS, type Picture } from '@/core/content/emblems'
import { pageLabel } from '@/core/content/pages'

/**
 * The lines of each picture, in a 24 by 24 box. They come from the Lucide icon set (ISC license,
 * https://lucide.dev/license), with circles and rectangles written as paths so that every line is a path.
 */
const LINES: Record<Picture, string[]> = {
  book: [
    'M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z',
    'M12 5v16',
  ],
  feather: [
    'M14.086 18.412A2 2 0 0 1 12.67 19H5v-7.672a2 2 0 0 1 .586-1.414L11.75 3.75a6 6 0 1 1 8.49 8.49z',
    'M16 8 2 22', 'M17.488 15H9',
  ],
  flame: ['M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4'],
  stethoscope: [
    'M5 2v2', 'M11 2v2', 'M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1',
    'M8 15a6 6 0 0 0 12 0v-3', 'M18 10a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  ],
  mountain: ['m8 3 4 8 5-5 5 15H2L8 3z'],
  ship: [
    'M12 2v2', 'M12 9.189V13', 'M19 12V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v6',
    'M19.38 19A11.6 11.6 0 0 0 21 13l-8.188-3.639a2 2 0 0 0-1.624 0L3 13.001a11.6 11.6 0 0 0 2.81 7.76',
    'M2 20c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1',
  ],
  car: [
    'M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2',
    'M5 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0', 'M9 17h6', 'M15 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  ],
  bridge: ['M6 20V4', 'M18 20V4', 'm22 11-4-4A7.5 7.5 0 0 1 6 7l-4 4', 'M10 9.728V16', 'M14 9.728V16', 'M22 16H2'],
  inventory: [
    'M9 2h6a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z',
    'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2',
    'M8 11h.01', 'M12 11h4', 'M8 16h.01', 'M12 16h4',
  ],
  footprints: [
    'M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z', 'M4 13h4',
    'M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z', 'M16 17h4',
  ],
  handshake: [
    'M3 4h8', 'M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3', 'm21 3 1 11h-2',
    'm14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4',
    'm11 17 2 2a1 1 0 1 0 3-3',
  ],
  sprout: [
    'M5 21h14',
    'M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3',
    'M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4',
  ],
  house: [
    'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
    'M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8',
  ],
  briefcase: [
    'M4 6h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
    'M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16',
  ],
  signpost: [
    'M12 3v3',
    'M2.354 10.354a1.207 1.207 0 0 1 0-1.708l2.06-2.06A2 2 0 0 1 5.828 6h12.344a2 2 0 0 1 1.414.586l2.06 2.06a1.207 1.207 0 0 1 0 1.708l-2.06 2.06a2 2 0 0 1-1.414.586H5.828a2 2 0 0 1-1.414-.586z',
    'M12 13v8',
  ],
}

/**
 * A chapter's picture as a line drawing, `line` pixels wide at any size. Every path has a pathLength of 1, so the
 * stylesheet can draw the lines in from the first paint, with nothing to measure. `--n` is each line's place in
 * the drawing order.
 */
export function EmblemArt({ picture, size, line = 1.5 }: { picture: Picture; size: number; line?: number }) {
  return <svg className="emblem-svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={(line * 24) / size} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {LINES[picture].map((d, n) => <path key={d} d={d} pathLength={1} style={{ '--n': n } as CSSProperties} />)}
  </svg>
}

/** Under a chapter's title on its first page: its picture between two short rules, and the line it is drawn from. */
export function ChapterEmblem({ sectionId }: { sectionId: string }) {
  const emblem = EMBLEMS[sectionId]
  if (!emblem) return null
  return <figure className="emblem">
    <span className="ornament emblem-art"><EmblemArt picture={emblem.picture} size={48} line={1.25} /></span>
    {/* A line that stops before its sentence does says so. */}
    <blockquote className="emblem-quote"><p>{emblem.quote}{/[.?!”’]$/.test(emblem.quote) ? '' : '…'}</p></blockquote>
    <figcaption className="emblem-source">Page {pageLabel(emblem.page)}</figcaption>
  </figure>
}

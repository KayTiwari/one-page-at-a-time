# Later mobile app

The first milestone is the responsive Next.js reader. Keep the mobile decision separate from completing and testing that experience.

## Reusable pieces

The content model, parser, page fragments, authored questions, annotation anchors, and state validation are ordinary TypeScript. They do not depend on React DOM. The generated content JSON can ship with either a web or native client.

`src/core/narration/web-speech.ts` is deliberately browser-specific. DOM selection in `reader.tsx`, native HTML dialogs, localStorage, and CSS are also web implementation details and should not be treated as portable native APIs.

## Decision to validate

A web container would retain most of the existing UI but also retain its browser text-selection and speech behavior unless native bridges replace them. A native React implementation would reuse the core data and logic while rebuilding the reading surface, selection tools, navigation, storage, and audio integration.

Before selecting a mobile framework, build a small device prototype that reads the same excerpt and verifies:

- Accurate word positions from the selected narration approach.
- Natural text selection and annotation on iOS and Android.
- Pause/resume, backgrounding, interruptions, and locked-screen audio behavior.
- Durable local notes, content version migration, and a plan for backup or optional sync.
- Accessibility with VoiceOver, TalkBack, larger text, and reduced motion.

Choose the framework after those checks. Reliable word timing and a comfortable reading surface matter more here than maximizing shared UI code. No native packaging or background-audio support is claimed by the web MVP.

## Android (assessed December 5, 2026)

The owner said an Android release may follow. Nothing here is built yet.

**What the web app has for an Android release, and lacks:** lock-screen and headset controls went in on December 5 (`src/core/media-session.ts`): the lock screen names the chapter and page, and play, pause, and the step buttons do what the reader's own do. A browser shows those controls only while a sound file plays, so they appear with recorded narration and not with a device voice. That is one more reason to record every chapter. Not yet tried on a real phone. Offline reading went in on December 5: a service worker (`public/sw.js`, registered by `src/core/offline.ts` in a production build) keeps the page and its files, so the book, the questions, highlights, and device voices work with no connection. Recorded sound is still fetched as it plays and is not kept, so with no connection a device voice reads. Keeping a chapter's recording for offline listening is its own piece of work, to settle once the voices are chosen. The manifest and icons went in on December 5 (`src/app/manifest.ts`, icons drawn by `scripts/make-icons.mjs`), so a phone can add the reader to its home screen.

**Two ways onto Google Play:**

- **Trusted Web Activity.** Play lists a thin shell that opens the site in Chrome with no browser bar. It needs the manifest, a service worker, and a Digital Asset Links file on the site. Narration behaves as it does in Chrome on Android. The site stays the single thing to maintain. This is the cheaper path and the one to try first.
- **A web view wrapper such as Capacitor.** The book ships inside the app, so it reads offline from the first launch. Android's web view has no speech synthesis, so device voices would need a native text-to-speech bridge. Recorded narration plays in either.

**Device voices are weaker on Android than on Apple devices.** Chrome on Android reports word positions for few voices, so most readers there would see the sentence marked and seldom the word. Recorded narration carries its own word times and works the same everywhere, which makes it matter more on Android.

**Rights come before a store listing.** `docs/distribution.md` has the detail. A.A.W.S. states the first two editions are public domain in the United States only, and that it does not license its material for mobile apps. A Play listing is worldwide unless limited, so the listing would be limited to the United States, and the submission needs the edition evidence that document describes. This is a decision for the owner, with legal advice if the release is to be public.

**Order of work proposed:** manifest and icons (done), then offline reading (done), then lock-screen controls (done), then a test on a real Android phone, then the Trusted Web Activity shell. Each is a round of its own.

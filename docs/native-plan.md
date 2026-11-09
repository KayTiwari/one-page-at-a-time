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

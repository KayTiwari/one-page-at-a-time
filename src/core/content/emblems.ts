import { pageFromLabel } from './page-labels'

/** The pictures a chapter can open with, each drawn from an image in its own text. */
export type Picture =
  | 'book' | 'feather' | 'flame' | 'stethoscope'
  | 'mountain' | 'ship' | 'car' | 'bridge' | 'inventory' | 'footprints'
  | 'handshake' | 'sprout' | 'house' | 'briefcase' | 'signpost'

/** A chapter's picture, with the line of the book it comes from and the page that line is printed on. */
export type Emblem = { picture: Picture; quote: string; page: number }

/** A front matter page, which the book numbers in roman numerals. */
const roman = (label: string) => pageFromLabel(label)!

/**
 * One per section, keyed by section id. A chapter shows its picture and line under its title on its first page,
 * and the picture marks its row in Contents. Each quote is copied exactly from the page it names, which
 * `emblems.test.ts` checks. A quote that stops before its sentence does is shown with an ellipsis.
 */
export const EMBLEMS: Record<string, Emblem> = {
  preface: {
    picture: 'book', page: roman('xi'),
    quote: 'Therefore the range of the story section has been broadened so that every alcoholic reader may find a reflection of him or herself in it.',
  },
  'foreword-to-first-edition': {
    picture: 'feather', page: roman('xiii'),
    quote: 'To show other alcoholics precisely how we have recovered is the main purpose of this book.',
  },
  'foreword-to-second-edition': {
    picture: 'flame', page: roman('xv'),
    quote: 'The spark that was to flare into the first A.A. group was struck at Akron, Ohio, in June 1935',
  },
  'the-doctors-opinion': {
    picture: 'stethoscope', page: roman('xxx'),
    quote: 'I earnestly advise every alcoholic to read this book through, and though perhaps he came to scoff, he may remain to pray.',
  },
  'bills-story': {
    picture: 'mountain', page: 14,
    quote: 'I felt lifted up, as though the great clean wind of a mountain top blew through and through.',
  },
  'there-is-a-solution': {
    picture: 'ship', page: 17,
    quote: 'We are like the passengers of a great liner the moment after rescue from shipwreck when camaraderie, joyousness and democracy pervade the vessel from steerage to Captain’s table.',
  },
  'more-about-alcoholism': {
    picture: 'car', page: 37,
    quote: 'He gets a thrill out of skipping in front of fast-moving vehicles.',
  },
  'we-agnostics': {
    picture: 'bridge', page: 53,
    quote: 'Some of us had already walked far over the Bridge of Reason toward the desired shore of faith.',
  },
  'how-it-works': {
    picture: 'inventory', page: 64,
    quote: 'A business which takes no regular inventory usually goes broke.',
  },
  'into-action': {
    picture: 'footprints', page: 75,
    quote: 'We feel we are on the Broad Highway, walking hand in hand with the Spirit of the Universe.',
  },
  'working-with-others': {
    picture: 'handshake', page: 89,
    quote: 'You can help when no one else can.',
  },
  'to-wives': {
    picture: 'sprout', page: 117,
    quote: 'Seed has started to sprout in a new soil, but growth has only begun.',
  },
  'the-family-afterward': {
    picture: 'house', page: 123,
    quote: 'Though old buildings will eventually be replaced by finer ones, the new structures will take years to complete.',
  },
  'to-employers': {
    picture: 'briefcase', page: 148,
    quote: 'We think we are sensible when we urge that you stop this waste and give your worthwhile man a chance.',
  },
  'a-vision-for-you': {
    picture: 'signpost', page: 164,
    quote: 'We shall be with you in the Fellowship of the Spirit, and you will surely meet some of us as you trudge the Road of Happy Destiny.',
  },
}

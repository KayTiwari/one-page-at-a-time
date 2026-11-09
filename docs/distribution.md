# Distribution options

Prepared for Claude on November 9, 2026. This document proposes implementation and permission options. It does not authorize a deployment or resolve territorial copyright questions.

## Facts, technical proposals, and legal judgments

**Verified policy:** A.A.W.S. identifies the first two editions as public domain in the United States, distinguishes the protected later editions, and requests permission for Internet posting of all editions. It directs reprint inquiries to `ippolicy@aa.org`. Its mobile-app policy declines licenses for reproduction of its copyrighted material. [A.A.W.S. Terms of Use](https://www.aa.org/terms-of-use)

**Legal judgment still required:** Those statements do not establish the status of an unverified transcription in every territory. They also do not establish that a US public-domain text is prohibited in every mobile app. Distinguish copyright status, contractual website terms, trademarks, source provenance, and app-review requirements. Do not describe A.A.W.S. policy as a court ruling or treat geolocation as a license.

## Option A: Limit the web reader to US requests

**Verified platform capability:** Vercel supplies `x-vercel-ip-country`, a two-letter country code derived from the requester's public IP. This is an IP location signal, not a citizenship or residence check. [Vercel request headers](https://vercel.com/docs/headers/request-headers#x-vercel-ip-country)

**Proposed implementation:** Accept only the exact country value `US`; deny missing, unrecognized, and other country values. Decide separately how territories should be treated after legal review rather than guessing that every US-associated country code is equivalent. Test the header on the actual Vercel deployment and confirm that client-supplied values cannot override the platform value. Do not trust the same header on an arbitrary self-hosted server.

For the installed Next.js version, the current file convention is `src/proxy.ts`; the older `middleware.ts` convention is deprecated. With no matcher, Proxy also covers static and public assets. [Next.js Proxy documentation](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)

The following is a design example only, not a file installed by this review:

```ts
// Proposed src/proxy.ts, for a deployment running behind Vercel.
import { NextResponse, type NextRequest } from 'next/server'

const notice = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reading preview availability</title></head>
<body><main><h1>Reading preview availability</h1>
<p>This reading preview is currently available only from the United States.</p>
<p>You can read the Big Book on the
<a href="https://www.aa.org/the-big-book">official A.A. website</a>.</p>
</main></body></html>`

export function proxy(request: NextRequest) {
  if (request.headers.get('x-vercel-ip-country') === 'US') {
    return NextResponse.next()
  }
  return new NextResponse(notice, {
    status: 403,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}

// Intentionally no matcher exclusions: book text is in the client bundle.
```

**Important implementation consequence:** The current reader imports book JSON into its client code. Blocking only `/` while allowing `/_next/static/**` leaves the text downloadable in JavaScript. The restriction must cover HTML, React payloads, bundled JavaScript, JSON, source maps if published, downloads, alternate hostnames, and preview URLs. The denial page above uses no app scripts or reader imports. If a separate public landing page is introduced, its allowed assets must be built without book content.

**Deployment verification:** Test US, foreign, and absent-country cases, attempted header overrides, direct asset URLs, prefetch requests, alternate domains, and both directions after cache warming. Confirm that the geographic check runs before content delivery, including cached assets. A local test with a fabricated header checks branch behavior only; it does not verify Vercel's production trust boundary.

**Limits and legal judgment:** IP location can reflect a VPN or proxy. Previously delivered browser caches and downloads are not recalled when a reader travels. Restricting who receives a response does not make hosting geographically US-only or establish international legal sufficiency. This option needs an explicit distribution decision after a verified edition and applicable rights are documented.

## Option B: Ask A.A.W.S. IP Policy

Use the current reprint contact above and request the appropriate form or written clarification. The request should specify the exact edition and printing, chapter/page scope, countries, book text versus original commentary, device-generated narration, storage/offline behavior, attribution, and any intended commercial model. Web and native distribution should be asked about separately. Do not imply that permission, official status, or a license is already granted.

The following draft has **not been sent**. Replace bracketed fields before use. Claude filled in the source and scope sentence on November 9, 2026, after the text was settled: see `docs/text-review.md`.

> To: ippolicy@aa.org
>
> Subject: Permission and scope inquiry for an independent Big Book study reader
>
> We are developing an independent reading application with the working title One Page at a Time. It combines book text with optional device-generated narration, original comprehension questions, user-selected highlights, and private personal notes. It is not presented as affiliated with or endorsed by A.A.W.S.
>
> Our text is the second edition of 1955. It was assembled from three public transcriptions, and every difference among them was checked against scans of two second edition printings held by the Internet Archive. The scope is chapters 1 to 11, printed pages 1 to 164, without the front matter, the footnotes, or the personal stories. We would like to understand the permitted path for [named countries] through a responsive website hosted on Vercel.
>
> We have read your statements about the US public-domain status of the early editions, Internet-posting permission, and mobile reproduction of copyrighted material. Please advise which request form applies and whether you can provide written clarification for the specific source, territories, and uses described here.
>
> Separately, we may later develop iOS and Android clients. Could you clarify how your mobile policy applies to this specified early edition and whether any permission or acknowledgment is available for that proposed use? We are not asking to reproduce a current protected edition or official audio without authorization.
>
> The application adds original questions and feedback outside the book text. It does not alter the book to insert commentary. Narration is generated by the user's selected device voice. Proposed offline access is [describe or state none]. The commercial model is [describe before sending]. Please advise on required attribution, trademark presentation, text integrity, and any limits concerning narration, excerpts, user annotations, or offline access.
>
> We can supply a private demonstration and a precise content inventory. No permission or endorsement is assumed. Thank you for directing this inquiry to the appropriate person.
>
> [Name and contact details]

**Planning judgment:** Do not plan a launch date around receiving permission, and do not assume that a web response also grants native, audio, translation, or offline rights. Retain the actual correspondence and its scope if a response arrives.

## Option C: App Store and Google Play

**Verified Apple policy:** App Review Guidelines 5.2 and 5.2.1 address third-party intellectual property and misleading branding. Apple can ask for rights documentation; review notes should identify the exact source and distribution basis rather than merely saying that the book is free online. [Apple App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/#intellectual-property), [Apple review documentation](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review)

**Verified Google policy:** Google prohibits infringement and may require evidence of rights. Its examples specifically include full reproductions or translations of books that are not public domain. This does not certify the status of our source; it makes edition and territory evidence relevant to submission. [Google Play intellectual-property policy](https://support.google.com/googleplay/android-developer/answer/9888072?hl=en)

**Verified availability distinction:** Apple availability follows the customer's Apple Account country/region. Google country targeting follows the registered Play account, not current physical location. Selecting only the US storefront is therefore different from the web reader's per-request IP check. [Apple country availability](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-for-your-app-on-the-app-store/), [Google country targeting](https://support.google.com/googleplay/android-developer/answer/7550024?hl=en)

**Technical and legal implications:** A bundled book is distributed with the application and cannot be protected by Vercel's HTTP gate. A client that fetches text from Vercel can enforce a check at delivery, but downloaded/offline text and later travel remain separate considerations. Store country selection, a web wrapper, and a disclaimer do not independently establish permission. A.A.W.S.'s mobile policy should be discussed explicitly for the chosen source; do not promise that switching frameworks solves the rights issue.

Prepare a submission packet containing the edition's title/copyright pages, source provenance and comparison, the territorial rationale or applicable permission, original-versus-book content inventory, narration source, offline behavior, store availability choices, and clear independent branding. Whether that evidence supports the intended release is a legal judgment; whether either store accepts it is a review outcome, not a guarantee.

## Proposed decision order

Finish edition verification first. Then choose either a documented US-limited web release path or pursue permission for the intended broader distribution. Keep native distribution as a separate decision. None of these options has been implemented or selected by this document, and no external request has been sent.

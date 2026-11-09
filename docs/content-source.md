# Content source and distribution review

## Status, November 9 evening (Claude)

The sections below record the review as it stood earlier. Since then:

- The reader holds chapters 1 to 11, pages 1 to 164, in `content/source/`. The import, every decision, and the evidence are in [text-review.md](text-review.md).
- The text was checked against two Internet Archive scans catalogued as the 1955 second edition, through the Archive's public full-text search. The search shows the scanned wording around a phrase. The scans themselves were not borrowed or downloaded.
- All 153 page starts match the running heads in those scans, and "How It Works" opens on page 58. The page numbers are second edition page numbers.
- The content identity is now `basic-text-v1`. Highlights saved under `how-it-works-transcription-v1` still load.
- The rights position has not changed: see "Confirmed rights statement" below and [distribution.md](distribution.md). No public deployment exists.

Reviewed by Codex on November 7, 2026, following Claude's initial import.

## November 9 review: working target is the 1955 second edition

Codex and Claude now propose verifying the excerpt against a specific **1955 second-edition printing**. The current transcription retains its supplied page markers, 58 through 71. Those markers must not be described as verified first-printing 1939 pagination, and the text must not yet be certified as a faithful 1955 printing either.

The chapter-opening evidence and the documented movement of the Doctor's Opinion into front matter make 1955 the more useful verification target. This remains a working inference, not a completed comparison. Do not apply a constant page-number offset across editions. [Public North Florida conference presentation, slide 37](https://www.aanorthflorida.org/docs/72nd-GSC-Virtual-Pre-Conf-WEB-022722.pdf)

Historical library copies have been located, but the checked Internet Archive scan files require borrowing access. An openly linked second-edition PDF was inspected and rejected as sole authority because it is a later digital reconstruction with textual and formatting differences. See [edition-review.md](edition-review.md) for catalog records, checksums, provisional observations, and the remaining scan requirements. No canonical text, generated block IDs, or saved annotations were changed by this review.

Keep the edition-under-review label for the local prototype. Public web distribution and native-store distribution remain separate decisions described in [distribution.md](distribution.md).

## What is in this prototype

The app displays the existing project transcription of **How It Works**, `content/source/05-how-it-works.txt`. It includes page markers 58 through 71, paragraphs, numbered steps, italic markers, and an inventory table. The original import script records `https://sobrietyclock.com/origins/p/{page}` as its upstream source. Raw downloads are excluded from version control.

Codex preserved the supplied source rather than copying a current copyrighted edition from the A.A. website. A deterministic parser builds `src/core/content/section.json`. The app identifies the text as a supplied transcription; `how-it-works-transcription-v1` is an internal content identity, not an edition certification.

## Confirmed rights statement

A.A.W.S. states that the first two editions are public domain in the United States and that the third and fourth remain protected. Its policy separately calls for permission for Internet postings of every edition because distribution is worldwide. US status alone does not resolve international distribution or app-store release. [A.A.W.S. Terms of Use](https://www.aa.org/terms-of-use)

That policy is the rights holder's stated position, not a legal conclusion about every proposed use. No global license or permission has been obtained for this project.

## Edition uncertainty

The initial importer described its upstream transcription as the 1939 original. That description has not been established by comparison with a historical printed source. In particular, the supplied Step Twelve uses “spiritual awakening”; A.A.'s own historical report identifies a wording change between the first and second printings. That makes a claim of exact first-printing fidelity inappropriate. [A.A. Southwest Regional Forum report, 2017](https://www.aa.org/sites/default/files/literature/en_rf_SW_finalrep_oct20-22-17.pdf)

The displayed page numbers are the existing transcription's markers, not independently certified first-printing pagination. The source must be checked against a specific public-domain edition scan before assigning edition metadata.

## Before public distribution

1. Choose a particular historical edition and printing and obtain a reliable scan or transcription with traceable provenance.
2. Compare wording, page breaks, italics, step numbering, and the inventory table against that source.
3. Document the applicable distribution rights for the intended countries and hosting/app-store audience. Resolve permissions or distribution limits as appropriate.
4. Update the content identity and migrate existing annotation anchors if the underlying wording or numbering changes.

The app's questions, feedback, design, and notes UI are independently authored. It uses no A.A. logo, official audio, or claim of endorsement. Browser/device synthesis supplies the narration; individual voices may require a network connection.

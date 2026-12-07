# cards-feature

Custom **cards** block. Purpose: grid of flat feature panels with eyebrow, large title, copy and an optional button (value props, deployment options, eBook teasers).

## Authoring (Universal Editor / xwalk)

Model: `collection` (container `cards-feature`, item `cards-feature-card`). One row per card:

| Image or icon | Text |
| --- | --- |
| Optional; leave empty for a text-only panel | Eyebrow paragraph, H3 heading, description (links allowed), optional CTA link alone in the last paragraph |

- The paragraph directly before the heading is the eyebrow.
- A trailing paragraph holding only a link becomes the outlined button, pinned to the card bottom.
- SVGs or images up to 128px wide render as a small icon above the eyebrow; larger images render as a full-width cover on top.
- Layout follows the card count: 2-up for 2 or 4 cards, 1 card full width, otherwise 3-up; one column on mobile.

## Supported variations

| Variation | Option class |
| --- | --- |
| Plain (no panel) | `plain` |

- `plain`: no panel fill or padding and a smaller H4-style title; use for short text-only overview items (author the title as H3) or image-on-top items such as Enable / Optimize / Deploy AI.

## Universal Editor fields

- Block `classes` (select): Options — Default or Plain (no panel).
- Card `image` (reference) and `imageAlt` (text): optional image or icon.
- Card `text` (richtext): eyebrow, heading, description, CTA.

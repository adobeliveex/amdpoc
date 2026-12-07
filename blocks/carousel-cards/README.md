# carousel-cards

Custom **carousel** block. Purpose: rotating row of story/teaser cards (e.g. customer success stories).

## Authoring (Universal Editor / xwalk)

Model: `collection` (container `carousel-cards`, item `carousel-cards-slide`). One row per card:

| Image | Text |
| --- | --- |
| Card image (shown 16:9) | H3 heading (ideally linked), description, CTA link alone in the last paragraph |

- The heading link (or, if none, the CTA link) makes the whole card clickable. Links to hosts other than amd.com open in a new tab.
- Cards per view: 1 below 992px, 2 from 992px, 4 from 1200px. The carousel moves one card at a time.
- Prev/next arrows show from 1200px. Dots and a pause/play toggle show whenever the cards overflow one view.
- Autoplay advances every 9s. It pauses on hover or keyboard focus, is off with `prefers-reduced-motion`, and is off in Universal Editor.
- The carousel region is labelled by the section heading above it.
- In Universal Editor, card clicks select the card instead of following its link, and selecting a card that is out of view scrolls it into view.

## Supported variations

No variations.

## Universal Editor fields

- Slide `image` (reference) and `imageAlt` (text).
- Slide `text` (richtext): heading, description, CTA.

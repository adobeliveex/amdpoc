# hero-banner

Custom **hero** block. Purpose: full-width photo banner with the page title (breadcrumb, H1, subheading, optional CTA), or with the `centered` option a tall centred photo band.

## Authoring (Universal Editor / xwalk)

Model: `standalone` (`hero-banner`: image, imageAlt, text, video).

| Row | Content |
| --- | --- |
| 1 | Background image |
| 2 | Text: optional breadcrumb list (before the H1), optional eyebrow paragraph, H1, subheading paragraph, optional CTA link alone in a paragraph |
| 3 | Optional: link to a background video file (.mp4/.webm) |

- A text cell holding only the title (optionally after a breadcrumb) renders the compact banner.
- A link alone in its paragraph becomes a button.

## Supported variations

| Variation | Option class |
| --- | --- |
| Centered (tall photo band) | `centered` |

- `centered`: tall band (about 760px at desktop) with the photo covering the block, no left gradient fade, and centred heading + paragraph. Author the heading as H2 when the band is not the page title (e.g. "together we advance_AI").

## Universal Editor fields

- `image` (reference) and `imageAlt` (text): background image.
- `text` (richtext): breadcrumb, title, subheading, CTA.
- `video` (aem-content): optional background video.
- `classes` (select): Options — Default or Centered (tall photo band).

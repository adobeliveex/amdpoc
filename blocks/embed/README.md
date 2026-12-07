# embed

Boilerplate **embed** block. Purpose: embed a YouTube, Vimeo or Twitter/X URL, optionally behind a poster image with a play button.

## Authoring (Universal Editor / xwalk)

Model: `standalone` (`embed`: embed_placeholder, embed_placeholderAlt, embed_uri).

One cell: optional poster image above the URL (e.g. `https://www.youtube.com/watch?v=...`).

- With a poster image, the video loads and plays in place when the play button is clicked.
- Without one, the embed loads lazily when it scrolls into view.

## Supported variations

No variations.

## Universal Editor fields

- `embed_placeholder` (reference) and `embed_placeholderAlt` (text): optional poster image.
- `embed_uri` (text): URL of the video or post.

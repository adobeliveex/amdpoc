/* eslint-disable */
/* global WebImporter */

/**
 * Parser for embed (boilerplate block).
 * Source: https://www.amd.com/en/solutions/ai/advancing-science.html
 * Selector: .columns.parbase:has(.yt-play-button)
 * Model (xwalk): embed -> embed_placeholder (reference, embed_placeholderAlt collapsed),
 *   embed_uri (text). Both fields share the "embed" prefix, so they share one cell.
 * Library convention: 1 column, one row with the poster image above the video URL.
 * The source is an AEM image whose link (a.cmp-image__link) opens a YouTube modal:
 * video id in data-bs-yt-video-id, URL in href (https://www.youtube.com/embed/<id>).
 * The decorative play-button SVG (.yt-play-button, data: URI) is dropped.
 */
function youtubeId(value) {
  if (!value) return '';
  const m = value.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|v\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  return m ? m[1] : '';
}

export default function parse(element, { document }) {
  const cells = [];

  // Video link: the modal trigger carries the id; fall back to any YouTube link/attribute
  const trigger = element.querySelector('[data-bs-yt-video-id]')
    || element.querySelector('a[href*="youtube.com"], a[href*="youtu.be"]');
  let videoId = trigger ? (trigger.getAttribute('data-bs-yt-video-id') || '') : '';
  if (!videoId && trigger) videoId = youtubeId(trigger.getAttribute('href'));
  if (!videoId) {
    const withAttr = Array.from(element.querySelectorAll('[href], [data-src], [data-video-url]'))
      .map((el) => el.getAttribute('href') || el.getAttribute('data-src') || el.getAttribute('data-video-url'))
      .find((v) => youtubeId(v));
    videoId = youtubeId(withAttr);
  }
  const videoUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';

  // Poster image: the real photo, never the play-button SVG
  const img = Array.from(element.querySelectorAll('img'))
    .find((i) => !i.closest('.yt-play-button') && !/^data:/i.test(i.getAttribute('src') || ''));

  const frag = document.createDocumentFragment();
  if (img) {
    frag.appendChild(document.createComment(' field:embed_placeholder '));
    frag.appendChild(img.closest('picture') || img);
  }
  if (videoUrl) {
    frag.appendChild(document.createComment(' field:embed_uri '));
    const a = document.createElement('a');
    a.href = videoUrl;
    a.textContent = videoUrl;
    frag.appendChild(a);
  }
  cells.push([frag]);

  const block = WebImporter.Blocks.createBlock(document, { name: 'embed', cells });
  element.replaceWith(block);
}

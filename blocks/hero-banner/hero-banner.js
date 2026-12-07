import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';

/**
 * A list placed before the H1 whose items are links, except optionally the
 * last one (the current page), is rendered as a breadcrumb trail.
 * @param {Element} contentRow
 */
function decorateBreadcrumb(contentRow) {
  const h1 = contentRow.querySelector('h1');
  if (!h1) return;
  const list = [...contentRow.querySelectorAll('ul, ol')].find((el) => {
    // eslint-disable-next-line no-bitwise
    if (!(el.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)) return false;
    const items = [...el.children];
    if (items.length < 2) return false;
    return items.every((li, i) => {
      const links = li.querySelectorAll('a');
      if (i === items.length - 1 && !links.length) return li.textContent.trim() !== '';
      return links.length === 1 && li.textContent.trim() === links[0].textContent.trim();
    });
  });
  if (!list) return;

  const nav = document.createElement('nav');
  nav.className = 'hero-banner-breadcrumb';
  nav.setAttribute('aria-label', 'Breadcrumb');
  list.replaceWith(nav);
  nav.append(list);

  const items = [...list.children];
  const last = items[items.length - 1];
  if (!last.querySelector('a')) last.setAttribute('aria-current', 'page');

  // first crumb shows a home icon; its text stays available to assistive tech
  const home = items[0].querySelector('a');
  home.classList.add('hero-banner-breadcrumb-home');
  const label = document.createElement('span');
  label.className = 'hero-banner-sr-only';
  label.append(...home.childNodes);
  home.append(label);
}

const VIDEO_EXT = /\.(mp4|webm|ogv|mov|m4v)$/i;

/**
 * A row whose only content is a single link to a video file is the optional
 * background video (xwalk field `video`). Returns the URL or null.
 * @param {Element} row
 */
function getVideoUrl(row) {
  if (row.querySelector('picture, h1, h2, h3, h4, h5, h6, ul, ol')) return null;
  const links = row.querySelectorAll('a[href]');
  let href = '';
  if (links.length === 1 && row.textContent.trim() === links[0].textContent.trim()) {
    href = links[0].getAttribute('href');
  } else if (!links.length) {
    href = row.textContent.trim();
  }
  if (!href || /\s/.test(href)) return null;
  try {
    const url = new URL(href, window.location.href);
    return VIDEO_EXT.test(url.pathname) ? url.href : null;
  } catch (e) {
    return null;
  }
}

/**
 * Muted looping background video over the poster image, with a pause/play
 * toggle. Does not autoplay when the user prefers reduced motion.
 * @param {Element} block
 * @param {Element} mediaRow
 * @param {string} src
 */
function decorateVideo(block, mediaRow, src) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const video = document.createElement('video');
  video.className = 'hero-banner-video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('tabindex', '-1');
  video.preload = reduced ? 'none' : 'auto';
  const poster = mediaRow.querySelector('img');
  if (poster) video.poster = poster.currentSrc || poster.src;
  const source = document.createElement('source');
  source.src = src;
  const ext = new URL(src).pathname.split('.').pop().toLowerCase();
  if (ext === 'mp4' || ext === 'm4v') source.type = 'video/mp4';
  else if (ext === 'webm') source.type = 'video/webm';
  video.append(source);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-banner-video-toggle';
  const render = () => {
    const { paused } = video;
    toggle.classList.toggle('is-paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
  };
  toggle.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', render);
  video.addEventListener('pause', render);
  // the poster image stays visible until the video can actually play
  video.addEventListener('playing', () => block.classList.add('hero-banner-video-playing'), { once: true });

  mediaRow.append(video);
  block.append(toggle);
  block.classList.add('hero-banner-has-video');
  render();

  if (!reduced) {
    video.autoplay = true;
    video.play().catch(() => render());
  }
}

/**
 * Hero banner: background image row + text row (H1, subheading, optional CTA)
 * + optional background video row (link to a video file).
 * @param {Element} block
 */
export default function decorate(block) {
  const rows = [...block.children];
  let mediaRow = null;
  let contentRow = null;
  let videoUrl = null;

  rows.forEach((row) => {
    const onlyPicture = row.querySelector('picture')
      && !row.textContent.trim();
    const rowVideo = !videoUrl && !onlyPicture ? getVideoUrl(row) : null;
    if (rowVideo) {
      videoUrl = rowVideo;
      row.remove();
    } else if (onlyPicture && !mediaRow) mediaRow = row;
    else if (!contentRow && row.textContent.trim()) contentRow = row;
  });

  if (mediaRow) {
    mediaRow.classList.add('hero-banner-media');
    const img = mediaRow.querySelector('picture > img');
    if (img) {
      const url = new URL(img.src, window.location.href);
      if (url.origin === window.location.origin && !/\.svg$/i.test(url.pathname)) {
        const optimized = createOptimizedPicture(img.src, img.alt, true, [{ width: '2000' }]);
        moveInstrumentation(img, optimized.querySelector('img'));
        img.closest('picture').replaceWith(optimized);
      } else {
        img.loading = 'eager';
      }
    }
  } else if (!videoUrl) {
    block.classList.add('hero-banner-no-image');
  }

  if (videoUrl) {
    if (!mediaRow) {
      mediaRow = document.createElement('div');
      mediaRow.classList.add('hero-banner-media');
      block.prepend(mediaRow);
    }
    decorateVideo(block, mediaRow, videoUrl);
  }

  if (contentRow) {
    contentRow.classList.add('hero-banner-content');
    decorateBreadcrumb(contentRow);
    // a short paragraph directly above the H1 is the eyebrow (source .pre-title)
    const eyebrow = contentRow.querySelector('h1')?.previousElementSibling;
    if (eyebrow?.tagName === 'P' && !eyebrow.querySelector('a, picture') && eyebrow.textContent.trim()) {
      eyebrow.classList.add('hero-banner-eyebrow');
    }
    // a title-only text cell (optionally led by a breadcrumb trail) renders the
    // compact banner; any supporting copy or CTA keeps the tall expressive look
    const hasCopy = [...contentRow.querySelectorAll('p, ul, ol')]
      .some((el) => !el.closest('.hero-banner-breadcrumb') && el.textContent.trim());
    if (!hasCopy) block.classList.add('hero-banner-compact');
    contentRow.querySelectorAll('a').forEach((a) => {
      const p = a.closest('p');
      if (p && p.textContent.trim() === a.textContent.trim()) {
        a.classList.add('button');
        p.classList.add('button-container');
      }
    });
  }
}

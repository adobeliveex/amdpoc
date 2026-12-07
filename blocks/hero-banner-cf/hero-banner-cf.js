const ENDPOINT = 'https://publish-p46827-e1901641.adobeaemcloud.com/graphql/execute.json/amdpoc/herobypath;path=';

const VIDEO_EXT = /\.(mp4|webm|ogv|mov|m4v)$/i;

/**
 * Reads the content fragment path the author picked (rendered as a link or text).
 * @param {Element} block
 */
function getFragmentPath(block) {
  const link = block.querySelector('a[href]');
  const raw = link ? link.getAttribute('href') : block.textContent.trim();
  if (!raw) return '';
  try {
    return new URL(raw, window.location.href).pathname.replace(/\.html$/, '');
  } catch (e) {
    return raw;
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
  video.className = 'hero-banner-cf-video';
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('muted', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('aria-hidden', 'true');
  video.setAttribute('tabindex', '-1');
  video.preload = reduced ? 'none' : 'auto';
  const poster = mediaRow.querySelector('img');
  if (poster) video.poster = poster.src;
  const source = document.createElement('source');
  source.src = src;
  const ext = new URL(src).pathname.split('.').pop().toLowerCase();
  if (ext === 'mp4' || ext === 'm4v') source.type = 'video/mp4';
  else if (ext === 'webm') source.type = 'video/webm';
  video.append(source);

  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-banner-cf-video-toggle';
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
  video.addEventListener('playing', () => block.classList.add('hero-banner-cf-video-playing'), { once: true });

  mediaRow.append(video);
  block.append(toggle);
  block.classList.add('hero-banner-cf-has-video');
  render();

  if (!reduced) {
    video.autoplay = true;
    video.play().catch(() => render());
  }
}

/**
 * Hero banner populated from a content fragment via the herobypath persisted query.
 * @param {Element} block
 */
export default async function decorate(block) {
  const path = getFragmentPath(block);
  block.textContent = '';
  if (!path) {
    block.classList.add('hero-banner-cf-no-image');
    return;
  }

  let item;
  try {
    const resp = await fetch(`${ENDPOINT}${path}`);
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const json = await resp.json();
    item = json?.data?.heroBannerByPath?.item;
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('hero-banner-cf: failed to load content fragment', path, e);
  }
  if (!item) {
    block.classList.add('hero-banner-cf-no-image');
    return;
  }

  const imageUrl = item.image?._publishUrl; // eslint-disable-line no-underscore-dangle
  const videoUrl = item.video?._publishUrl; // eslint-disable-line no-underscore-dangle

  let mediaRow = null;
  if (imageUrl || (videoUrl && VIDEO_EXT.test(new URL(videoUrl).pathname))) {
    mediaRow = document.createElement('div');
    mediaRow.className = 'hero-banner-cf-media';
    if (imageUrl) {
      const picture = document.createElement('picture');
      const img = document.createElement('img');
      img.src = imageUrl;
      img.alt = '';
      img.loading = 'eager';
      img.fetchPriority = 'high';
      picture.append(img);
      mediaRow.append(picture);
    }
    block.append(mediaRow);
  } else {
    block.classList.add('hero-banner-cf-no-image');
  }

  const contentRow = document.createElement('div');
  contentRow.className = 'hero-banner-cf-content';
  const inner = document.createElement('div');
  if (item.eyebrow) {
    const eyebrow = document.createElement('p');
    eyebrow.className = 'hero-banner-cf-eyebrow';
    eyebrow.textContent = item.eyebrow;
    inner.append(eyebrow);
  }
  if (item.title) {
    const h1 = document.createElement('h1');
    h1.textContent = item.title;
    inner.append(h1);
  }
  const body = item.body?.plaintext?.trim();
  if (body) {
    const p = document.createElement('p');
    p.textContent = body;
    inner.append(p);
  } else {
    block.classList.add('hero-banner-cf-compact');
  }
  contentRow.append(inner);
  block.append(contentRow);

  if (mediaRow && videoUrl && VIDEO_EXT.test(new URL(videoUrl).pathname)) {
    decorateVideo(block, mediaRow, videoUrl);
  }
}

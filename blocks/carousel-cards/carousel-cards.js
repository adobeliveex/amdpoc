import { createOptimizedPicture } from '../../scripts/aem.js';
import { moveInstrumentation } from '../../scripts/scripts.js';
import { fetchPlaceholders } from '../../scripts/placeholders.js';

const AUTOPLAY_DELAY = 9000;
const INTERACTIVE = 'a, button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/** amd.com (and subdomains) and the current host count as internal. */
function isExternal(a) {
  const { hostname } = a;
  if (!hostname || hostname === window.location.hostname) return false;
  return !(hostname === 'amd.com' || hostname.endsWith('.amd.com'));
}

let carouselId = 0;

/** Universal Editor renders instrumented blocks (data-aue-resource). */
function isEditing(block) {
  return block.hasAttribute('data-aue-resource');
}

/** Cells the editor binds a field to must stay in the DOM, even when empty. */
function isInstrumented(el) {
  return el.hasAttribute('data-aue-prop') || el.hasAttribute('data-richtext-prop');
}

/** Name the carousel region after the section heading that introduces it. */
function labelRegion(block, fallback) {
  const section = block.closest('.section');
  const heading = section && [...section.querySelectorAll('h1, h2, h3')]
    .filter((h) => !block.contains(h)
      // eslint-disable-next-line no-bitwise
      && (h.compareDocumentPosition(block) & Node.DOCUMENT_POSITION_FOLLOWING))
    .pop();
  if (heading?.id) block.setAttribute('aria-labelledby', heading.id);
  else block.setAttribute('aria-label', fallback);
}

/** Number of cards visible per view, set per breakpoint in CSS. */
function getPerView(block) {
  const v = parseInt(getComputedStyle(block).getPropertyValue('--carousel-cards-per-view'), 10);
  return Number.isNaN(v) || v < 1 ? 1 : v;
}

function getSlides(block) {
  return [...block.querySelectorAll('.carousel-cards-slide')];
}

/** Number of distinct start positions (the carousel advances one card at a time). */
function getPositionCount(block) {
  return Math.max(1, getSlides(block).length - getPerView(block) + 1);
}

function getStep(block) {
  const slides = getSlides(block);
  if (slides.length < 2) return slides[0]?.offsetWidth || 1;
  return slides[1].offsetLeft - slides[0].offsetLeft || 1;
}

function getActiveIndex(block) {
  const track = block.querySelector('.carousel-cards-slides');
  return Math.min(getPositionCount(block) - 1, Math.round(track.scrollLeft / getStep(block)));
}

export function showSlide(block, index, behavior = 'smooth') {
  const positions = getPositionCount(block);
  let target = index;
  if (target < 0) target = positions - 1;
  if (target >= positions) target = 0;
  const slides = getSlides(block);
  const track = block.querySelector('.carousel-cards-slides');
  track.scrollTo({ top: 0, left: slides[target].offsetLeft - slides[0].offsetLeft, behavior });
}

/** Sync dots, disabled states and focusability with the visible window. */
function updateState(block) {
  const active = getActiveIndex(block);
  const perView = getPerView(block);
  block.dataset.activeSlide = active;

  getSlides(block).forEach((slide, idx) => {
    const visible = idx >= active && idx < active + perView;
    slide.setAttribute('aria-hidden', !visible);
    slide.querySelectorAll('a, button').forEach((el) => {
      if (visible) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', '-1');
    });
  });

  block.querySelectorAll('.carousel-cards-indicator').forEach((dot, idx) => {
    // aria-current (not disabled) so a focused dot keeps focus when it becomes active
    const btn = dot.querySelector('button');
    if (idx === active) btn.setAttribute('aria-current', 'true');
    else btn.removeAttribute('aria-current');
  });
}

/** One dot per start position; rebuilt when the per-view count changes. */
function buildIndicators(block, placeholders) {
  const list = block.querySelector('.carousel-cards-indicators');
  if (!list) return;
  const positions = getPositionCount(block);
  if (list.children.length === positions) return;
  list.textContent = '';
  for (let i = 0; i < positions; i += 1) {
    const li = document.createElement('li');
    li.className = 'carousel-cards-indicator';
    li.dataset.targetSlide = i;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', `${placeholders.showSlide || 'Show Slide'} ${i + 1} ${placeholders.of || 'of'} ${positions}`);
    btn.addEventListener('click', () => showSlide(block, i));
    li.append(btn);
    list.append(li);
  }
  block.classList.toggle('carousel-cards-static', positions < 2);
}

function setupAutoplay(block, placeholders) {
  const toggle = block.querySelector('.carousel-cards-toggle');
  const track = block.querySelector('.carousel-cards-slides');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer = null;
  // no autoplay while authoring in Universal Editor
  let userPaused = reduced || isEditing(block);
  let hoverPaused = false;
  // a carousel styled without the pause/play toggle (e.g. news cards) never autoplays
  const noAutoplay = () => getComputedStyle(toggle).display === 'none';

  const render = () => {
    const playing = !userPaused && !noAutoplay();
    toggle.classList.toggle('is-paused', !playing);
    toggle.setAttribute('aria-label', playing
      ? (placeholders.pauseCarousel || 'Pause automatic slide show')
      : (placeholders.playCarousel || 'Play automatic slide show'));
    // announce slide changes only when they are user-driven
    track.setAttribute('aria-live', playing ? 'off' : 'polite');
  };
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };
  const start = () => {
    stop();
    if (userPaused || hoverPaused || noAutoplay() || getPositionCount(block) < 2) return;
    timer = setInterval(() => showSlide(block, getActiveIndex(block) + 1), AUTOPLAY_DELAY);
  };

  toggle.addEventListener('click', () => {
    userPaused = !userPaused;
    render();
    start();
  });
  // pause while the user hovers or keyboard focus is inside the slides
  const slidesContainer = block.querySelector('.carousel-cards-slides-container');
  slidesContainer.addEventListener('mouseenter', () => { hoverPaused = true; stop(); });
  slidesContainer.addEventListener('mouseleave', () => { hoverPaused = false; start(); });
  slidesContainer.addEventListener('focusin', () => { hoverPaused = true; stop(); });
  slidesContainer.addEventListener('focusout', (e) => {
    if (slidesContainer.contains(e.relatedTarget)) return;
    hoverPaused = false;
    start();
  });
  // only run while on screen
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) start();
    else stop();
  }).observe(block);

  render();
  return { restart: start };
}

function createSlide(row, idx, id) {
  const slide = document.createElement('li');
  slide.className = 'carousel-cards-slide';
  slide.dataset.slideIndex = idx;
  slide.id = `carousel-cards-${id}-slide-${idx}`;
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'slide');
  moveInstrumentation(row, slide);

  [...row.children].forEach((col) => {
    if (col.querySelector('picture') && !col.textContent.trim()) {
      col.className = 'carousel-cards-slide-image';
    } else if (!col.textContent.trim() && !col.querySelector('img') && !isInstrumented(col)) {
      col.remove();
      return;
    } else {
      col.className = 'carousel-cards-slide-content';
    }
    slide.append(col);
  });

  const heading = slide.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    if (!heading.id) heading.id = `${slide.id}-title`;
    slide.setAttribute('aria-labelledby', heading.id);
  }

  // trailing link-only paragraph is the card CTA
  const content = slide.querySelector('.carousel-cards-slide-content');
  const last = content?.lastElementChild;
  if (last && last.tagName === 'P' && content.children.length > 1) {
    const links = last.querySelectorAll('a');
    if (links.length === 1 && last.textContent.trim() === links[0].textContent.trim()) {
      last.classList.add('carousel-cards-cta');
    }
  }

  // as on source: external links open in a new tab; the title link makes the whole card clickable
  slide.querySelectorAll('a[href]').forEach((a) => {
    if (isExternal(a)) {
      a.target = '_blank';
      a.rel = 'noopener';
    }
  });
  const primary = heading?.querySelector('a[href]') || content?.querySelector('.carousel-cards-cta a[href]');
  if (primary) {
    primary.classList.add('carousel-cards-primary');
    slide.classList.add('carousel-cards-linked');
  }
  return slide;
}

/** Whole-card click: a click on a card outside its links activates its primary link. */
function activateCard(e) {
  // in Universal Editor a click selects the card; never navigate
  if (isEditing(e.currentTarget.closest('.carousel-cards'))) return;
  const slide = e.target.closest('.carousel-cards-slide.carousel-cards-linked');
  if (!slide) return;
  const hit = e.target.closest(INTERACTIVE);
  if (hit && slide.contains(hit)) return;
  if (e.type === 'click' && e.button !== 0) return;
  if (e.type === 'auxclick' && e.button !== 1) return;
  if (window.getSelection()?.toString()) return;
  const link = slide.querySelector('a.carousel-cards-primary');
  if (!link) return;
  if (e.type === 'auxclick' || e.ctrlKey || e.metaKey || e.shiftKey) {
    window.open(link.href, '_blank', 'noopener');
  } else {
    link.click();
  }
}

/**
 * Card carousel: one row per slide, [image, text]. Several cards per view
 * (per-breakpoint, via --carousel-cards-per-view), advancing one card at a time,
 * with arrows, dots, autoplay and a pause/play toggle.
 * @param {Element} block
 */
export default async function decorate(block) {
  carouselId += 1;
  const id = carouselId;
  block.id = `carousel-cards-${id}`;
  const rows = [...block.querySelectorAll(':scope > div')];
  const placeholders = await fetchPlaceholders();

  block.setAttribute('role', 'region');
  const { carousel: carouselLabel } = placeholders;
  block.setAttribute('aria-roledescription', carouselLabel || 'Carousel');
  labelRegion(block, carouselLabel || 'Carousel');

  const container = document.createElement('div');
  container.className = 'carousel-cards-slides-container';
  const track = document.createElement('ul');
  track.className = 'carousel-cards-slides';

  rows.forEach((row, idx) => {
    track.append(createSlide(row, idx, id));
    row.remove();
  });

  track.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    const optimized = createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]);
    moveInstrumentation(img, optimized.querySelector('img'));
    img.closest('picture').replaceWith(optimized);
  });

  container.append(track);
  block.textContent = '';
  block.append(container);
  track.addEventListener('click', activateCard);
  track.addEventListener('auxclick', activateCard);

  if (rows.length < 2) {
    block.classList.add('carousel-cards-static');
    return;
  }

  const nav = document.createElement('div');
  nav.className = 'carousel-cards-navigation-buttons';
  nav.innerHTML = `
    <button type="button" class="carousel-cards-prev" aria-label="${placeholders.previousSlide || 'Previous Slide'}"></button>
    <button type="button" class="carousel-cards-next" aria-label="${placeholders.nextSlide || 'Next Slide'}"></button>
  `;
  container.append(nav);

  const controls = document.createElement('div');
  controls.className = 'carousel-cards-controls';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'carousel-cards-toggle';
  const dotsNav = document.createElement('nav');
  dotsNav.setAttribute('aria-label', placeholders.carouselSlideControls || 'Carousel Slide Controls');
  const dots = document.createElement('ol');
  dots.className = 'carousel-cards-indicators';
  dotsNav.append(dots);
  controls.append(toggle, dotsNav);
  block.append(controls);

  buildIndicators(block, placeholders);
  const autoplay = setupAutoplay(block, placeholders);

  const go = (delta) => {
    showSlide(block, getActiveIndex(block) + delta);
    autoplay.restart();
  };
  nav.querySelector('.carousel-cards-prev').addEventListener('click', () => go(-1));
  nav.querySelector('.carousel-cards-next').addEventListener('click', () => go(1));

  let raf = 0;
  track.addEventListener('scroll', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => updateState(block));
  }, { passive: true });

  new ResizeObserver(() => {
    buildIndicators(block, placeholders);
    updateState(block);
  }).observe(track);

  // Universal Editor: bring a selected card that is scrolled out of view into the window
  if (isEditing(block)) {
    block.closest('main')?.addEventListener('aue:ui-select', (e) => {
      const resource = e.detail?.resource;
      if (!resource || !block.isConnected) return;
      const el = block.querySelector(`[data-aue-resource="${resource}"]`);
      const slide = el?.closest('.carousel-cards-slide');
      if (!slide) return;
      const idx = getSlides(block).indexOf(slide);
      const active = getActiveIndex(block);
      if (idx < active || idx >= active + getPerView(block)) {
        showSlide(block, Math.min(idx, getPositionCount(block) - 1), 'instant');
      }
    });
  }

  updateState(block);
}

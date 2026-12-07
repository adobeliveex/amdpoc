/* eslint-disable */
/* global WebImporter */

/**
 * AMD site cleanup transformer.
 * Removes non-authorable chrome (global header/footer, consent, widgets, modals)
 * captured from https://www.amd.com/en/developer.html, the driver/download pages and
 * https://www.amd.com/en/solutions/ai.html; also sets page Metadata "theme" for dark source pages.
 */

function removeAll(root, selectors) {
  selectors.forEach((sel) => {
    root.querySelectorAll(sel).forEach((el) => el.remove());
  });
}

// Page-level theme (page Metadata "theme" -> body class via scripts/aem.js decorateTemplateAndTheme).
// Driven by the source page background wrapper so only dark pages (e.g. /en/solutions/ai.html,
// <div class="amd-bs5 background-black">) get it; white pages (background-white) get nothing.
const THEME_ATTR = 'data-excat-page-theme';
const SOURCE_THEMES = [
  { selector: '.amd-bs5.background-black', theme: 'dark' },
];

function detectPageTheme(element) {
  const hit = SOURCE_THEMES.find(({ selector }) => element.matches(selector) || element.querySelector(selector));
  return hit ? hit.theme : '';
}

function isEmptyElement(el) {
  return !el.textContent.trim()
    && !el.querySelector('img, picture, video, iframe, a[href], table, hr');
}

// Heading id the importer generates (e.g. "AI & HPC Development" -> "ai--hpc-development",
// "together we advance_AI" -> "together-we-advance_ai": underscores are kept)
function headingSlug(text) {
  return text.toLowerCase().trim().replace(/\s+/g, '-').replace(/[^a-z0-9_-]/g, '');
}

// Heading text as the importer sees it: a <br> contributes nothing and the whitespace around
// it is dropped ("Industry-Leading <br>Products" -> "industry-leadingproducts").
function headingText(heading) {
  if (!heading.querySelector('br')) return heading.textContent.trim();
  const clone = heading.cloneNode(true);
  clone.querySelectorAll('br').forEach((br) => br.replaceWith('\u0000'));
  return clone.textContent.replace(/\s*\u0000\s*/g, '').trim();
}

// "On this page" links point at AMD container ids that do not survive the import:
// retarget them to the id of the first heading inside the target.
function retargetAnchorLinks(element) {
  const doc = element.ownerDocument;
  element.querySelectorAll('.anchorBar a[href^="#"]').forEach((a) => {
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    if (!id) return;
    const target = doc.getElementById(id);
    if (!target || /^H[1-6]$/.test(target.tagName)) return;
    const heading = target.querySelector('h1, h2, h3, h4, h5, h6');
    if (!heading) return;
    // A title split over consecutive same-level headings (e.g. "AI Is Essential." +
    // "The Path Is Complex." on /en/solutions/ai) is merged into one heading by the parsers,
    // joined by a <br> (no text), so the generated id runs the parts together.
    let text = headingText(heading);
    let next = heading.nextElementSibling;
    while (next && next.tagName === heading.tagName) {
      text += headingText(next);
      next = next.nextElementSibling;
    }
    const slug = headingSlug(text);
    if (slug) a.setAttribute('href', `#${slug}`);
  });
}

// Block instance selectors of the current template (payload.template.blocks[].instances).
function templateInstances(payload) {
  return ((payload && payload.template && payload.template.blocks) || [])
    .flatMap((b) => b.instances || []);
}

// True when el is, or is inside, a block instance of the current template.
function inBlockInstance(el, instances) {
  return instances.some((sel) => { try { return !!el.closest(sel); } catch (e) { return false; } });
}

// Default-content AMD button components -> opt-in EDS buttons:
// solid (btn-Solid-Black / btn-Primary-Black) => <strong><a>, other button styles => <em><a>.
// Buttons inside block instances are left to the block parsers.
function markDefaultContentButtons(element, payload) {
  const doc = element.ownerDocument;
  const instances = templateInstances(payload);
  element.querySelectorAll('.button.btn a[href], .btn.button a[href]').forEach((a) => {
    if (a.closest('strong, em')) return;
    if (inBlockInstance(a, instances)) return;
    const wrapper = a.closest('.button.btn');
    const solid = /btn-(Solid|Primary)-Black/.test(wrapper.className);
    const mark = doc.createElement(solid ? 'strong' : 'em');
    a.replaceWith(mark);
    mark.append(a);
  });
}

export default function transform(hookName, element, payload) {
  if (hookName === 'beforeTransform') {
    // Record the theme before any removal; read back in afterTransform (attributes survive).
    const theme = detectPageTheme(element);
    if (theme) element.setAttribute(THEME_ATTR, theme);

    // Eyebrows marked up as headings (e.g. <h2 class="text-eyebrow">Resources</h2>) are
    // paragraphs; the title after them takes the eyebrow's heading level.
    element.querySelectorAll('h1.text-eyebrow, h2.text-eyebrow, h3.text-eyebrow, h4.text-eyebrow').forEach((h) => {
      const doc = h.ownerDocument;
      const title = h.parentElement && h.parentElement.querySelector(':scope > .cmp-text h1, :scope > .cmp-text h2, :scope > .cmp-text h3, :scope > .cmp-text h4, :scope > .cmp-text h5');
      if (title && Number(title.tagName[1]) > Number(h.tagName[1])) {
        const promoted = doc.createElement(h.tagName.toLowerCase());
        promoted.innerHTML = title.innerHTML;
        title.replaceWith(promoted);
      }
      const p = doc.createElement('p');
      p.className = h.className;
      p.innerHTML = h.innerHTML;
      h.replaceWith(p);
    });

    // Dark pages: teal-highlighted heading words -> <em> (styled teal, upright, by the dark
    // theme CSS); bold wrappers inside headings are redundant.
    if (theme === 'dark') {
      element.querySelectorAll('h1 .text-teal, h2 .text-teal, h3 .text-teal, h4 .text-teal').forEach((span) => {
        const em = span.ownerDocument.createElement('em');
        em.innerHTML = span.innerHTML;
        span.replaceWith(em);
      });
      element.querySelectorAll('h1 b, h2 b, h3 b, h4 b, h1 strong, h2 strong, h3 strong, h4 strong').forEach((b) => {
        b.replaceWith(...b.childNodes);
      });
    }

    // Unicode line/paragraph separators (U+2028/U+2029) authored inside text, e.g. the Silo AI
    // heading "Industry-Leading Products": the importer drops them, gluing the words
    // together, so turn them into plain spaces first.
    const walker = element.ownerDocument.createTreeWalker(element, 4 /* NodeFilter.SHOW_TEXT */);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (/[\u2028\u2029]/.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(/[\u2028\u2029]/g, ' ');
    }

    retargetAnchorLinks(element);
    markDefaultContentButtons(element, payload);
    removeAll(element, [
      // Global header experience fragment (+ by structural selector from analysis)
      '#container-6d64022eea > div:nth-child(1) > div:nth-child(1) > div:nth-child(2)',
      '.cmp-experiencefragment--header',
      // Global footer
      '#footer-8f9eca7dc1',
      '.cmp-experiencefragment--footer',
      // Empty hello bar + skip link
      '.helloBar',
      '#skipToMain',
      // OneTrust cookie banner / preference center
      '#onetrust-consent-sdk',
      '#onetrust-banner-sdk',
      '#onetrust-pc-sdk',
      '.onetrust-pc-dark-filter',
      // AI DevDay popup modal (experience fragment) + backdrop
      '.cmp-experiencefragment--ai-dev-day-world-tour-26',
      '#dev-day-26',
      '.customModal',
      '.modal-backdrop',
      // Video modal templates
      '#youtube-embed-modal',
      '#html5-video-embed-modal',
      // Feedback widget
      '.feedback.text',
      '#feedback-container',
      '.feedback-button-wrapper',
      'amd-modal.amd-modal-feedback',
      // UserWay accessibility widget, skip-links bar and reading guides
      '.uw-sl',
      '.uwy',
      '.userway_buttons_wrapper',
      '[class*="uw-s10-"]',
      '.uw-s12-tooltip',
      // Ask AMD chatbot widget
      '.chatbot',
      '.chatbot-container',
      // Focus-trap sentinels left by the open modal
      'q-focus-sentinel',
      // Ad/analytics tracking pixels and the Qualified chat beacon appended to <body>
      'img[src*="t.co/"]',
      'img[src*="bat.bing.com"]',
      'img[src*="rlcdn.com"]',
      'img[src*="doubleclick.net"]',
      'img[src*="facebook.com/tr"]',
      'a[href*="app.qualified.com"]',
    ]);

    // Anchor bar: drop the "More" dropdown when its menu is empty
    // Product specs "Expand All / Collapse All" control — the accordion-specs block builds its own button
    element.querySelectorAll('.product-specifications > button.expansion-toggle').forEach((b) => b.remove());

    // Anchor bar: icon-only mobile menu toggle (no href, no text) — the EDS anchor bar builds its own toggle
    element.querySelectorAll('.anchorBar a.anchor-bar-toggle:not([href])').forEach((a) => a.remove());

    element.querySelectorAll('.anchorBar li.anchor-bar-more').forEach((li) => {
      const menu = li.querySelector('.anchor-bar-more-menu');
      if (!menu || !menu.querySelector('li, a')) li.remove();
    });

    // Empty-heading markers injected by the UserWay widget ("Empty heading" spans in card titles)
    element.querySelectorAll('span.data-uw-rm-autofix-hide').forEach((el) => el.remove());

    // Band background images are styling (reproduced by section styles), not content.
    // Images of containers that are, or are inside, a block instance of the current template
    // are block content (e.g. hero photo, columns-media row photo) and are kept.
    const instances = templateInstances(payload);
    // Decorative "weave" background behind the developer-tools band (styling, not content)
    element.querySelectorAll('.fixed-parallax > .cmp-container > .cmp-container__image').forEach((el) => {
      if (!inBlockInstance(el.parentElement, instances)) el.remove();
    });
    // Dark pages (e.g. /en/solutions/ai/*): every band container's direct background image
    // (abstract shapes, teal glows, space photo, solutions/silo backgrounds).
    if (theme === 'dark') {
      element.querySelectorAll('.cmp-container > .cmp-container__image').forEach((el) => {
        if (!inBlockInstance(el.parentElement, instances)) el.remove();
      });
    }

    // Decorative gradient divider images (e.g. pearl-to-white / white-pearl strips between
    // sections). Matched by DAM path so real content images are never affected; the whole
    // AEM image component is removed so no empty wrapper is left behind.
    element.querySelectorAll('img, source').forEach((node) => {
      const urls = [node.getAttribute('src'), node.getAttribute('srcset'), node.getAttribute('data-src')]
        .filter(Boolean).join(' ');
      if (!/\/backgrounds\/dividers\/|gradient-divider\./i.test(urls)) return;
      const component = node.closest('.image.aem-GridColumn') || node.closest('.cmp-image') || node.closest('picture') || node;
      component.remove();
    });

    // Empty experience fragment wrappers (left after removals or empty on capture)
    element.querySelectorAll('.experiencefragment').forEach((xf) => {
      if (isEmptyElement(xf)) xf.remove();
    });

    // Hidden, empty runtime placeholder div appended to <body> (style="display: none")
    element.querySelectorAll(':scope > div[style*="display: none"]').forEach((el) => {
      if (isEmptyElement(el)) el.remove();
    });
  }

  if (hookName === 'afterTransform') {
    // Page Metadata "theme". Only on the page body (fragments are finalized with this hook too).
    // The import script's createMetadata adds Title/Description in its own Metadata table; the
    // xwalk converter merges every Metadata table into the page properties.
    const doc = element.ownerDocument;
    const isPage = !payload || !payload.document || element === payload.document.body;
    const theme = element.getAttribute(THEME_ATTR) || (isPage ? detectPageTheme(element) : '');
    element.removeAttribute(THEME_ATTR);
    if (isPage && theme && payload && payload.params) {
      // Preferred: hand the value to the import script, which merges it into the page's single
      // Metadata table (a second Metadata table is ignored by the preview and shown as content).
      payload.params.pageMetadata = { ...(payload.params.pageMetadata || {}), theme };
    } else if (isPage && theme) {
      const metadata = WebImporter.Blocks.createBlock(doc, {
        name: 'Metadata',
        cells: { theme },
      });
      element.append(metadata);
    }

    removeAll(element, [
      'header',
      'footer',
      'noindex',
      'script',
      'style',
      'noscript',
      'link',
      'template',
      'iframe.uwif',
      'iframe.ot-text-resize',
      'iframe.amd-feedback-iframe',
      // LiveIntent tracking sync iframe
      'iframe#li_sync_frame',
      'iframe[src*="liadm.com"]',
      // Tracking pixels / Qualified chat iframe injected at runtime (after beforeTransform)
      'img[src*="t.co/"]',
      'img[src*="analytics.twitter.com"]',
      'img[src*="/adsct"]',
      'img[src*="bat.bing.com"]',
      'img[src*="rlcdn.com"]',
      'img[src*="doubleclick.net"]',
      'img[src*="facebook.com/tr"]',
      'iframe[src*="qualified.com"]',
      'a[href*="app.qualified.com"]',
    ]);
    // Any other third-party pixel outside the parsed blocks (blocks are tables at this point):
    // AMD content images are always served from amd.com.
    element.querySelectorAll('img[src^="http"]').forEach((img) => {
      if (img.closest('table')) return;
      let host = '';
      try { host = new URL(img.getAttribute('src')).hostname; } catch (e) { return; }
      if (!/(^|\.)amd\.com$/i.test(host)) (img.closest('picture') || img).remove();
    });
    // Paragraphs left empty by the pixel removal
    element.querySelectorAll('p, picture').forEach((el) => {
      if (el.isConnected && isEmptyElement(el)) el.remove();
    });

    // Empty spacer divider components (div.divider). Removed after parsing so that
    // nth-child-based section/block selectors still see the original sibling order.
    element.querySelectorAll('div.divider').forEach((el) => {
      if (el.isConnected && isEmptyElement(el)) el.remove();
    });

    // Empty page-level content-wrapper containers (e.g. the two empty parsys slots around
    // .support-details on product driver pages). Removed after parsing for the same
    // nth-child reason as dividers; non-empty wrappers (developer/download content) stay.
    element.querySelectorAll('.container-parsys.content-wrapper').forEach((el) => {
      if (el.isConnected && isEmptyElement(el)) el.remove();
    });

    // Strip tracking / runtime attributes
    element.querySelectorAll('*').forEach((el) => {
      [...el.attributes].forEach((attr) => {
        const n = attr.name;
        if (n.startsWith('data-cmp-') || n.startsWith('data-bs-') || n.startsWith('on')
          || n === 'data-and-label' || n === 'data-function') {
          el.removeAttribute(n);
        }
      });
    });
  }
}

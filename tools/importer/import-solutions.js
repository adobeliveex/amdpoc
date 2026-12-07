/* eslint-disable */
/* global WebImporter */

import heroBannerParser from './parsers/hero-banner.js';
import columnsMediaParser from './parsers/columns-media.js';
import cardsFeatureParser from './parsers/cards-feature.js';
import carouselCardsParser from './parsers/carousel-cards.js';
import cardsBorderedParser from './parsers/cards-bordered.js';
import cleanupTransformer from './transformers/amd-cleanup.js';
import sectionsTransformer from './transformers/amd-sections.js';

const PAGE_TEMPLATE = {
  "name": "solutions",
  "urls": [
    "https://www.amd.com/en/solutions/ai.html"
  ],
  "representativeUrl": "https://www.amd.com/en/solutions/ai.html",
  "description": "AMD solutions landing page (dark theme, e.g. AI Solutions): video hero banner, anchor bar, text+image challenge band, feature card grids, ebook cards, customer-stories card carousel and resource tiles.",
  "urlPattern": "/en/solutions/*",
  "blocks": [
    {
      "name": "hero-banner",
      "instances": [
        ".cmp-container:has(> .cmp-container__content.bkgGradient)"
      ]
    },
    {
      "name": "columns-media",
      "instances": [
        "#challenge .columns.parbase.amd-flex-align-middle"
      ]
    },
    {
      "name": "cards-feature",
      "instances": [
        "#why-amd .columns.parbase.amd-flex-align-stretch-bg",
        "#development .columns.parbase.amd-flex-align-stretch",
        "#get-started .columns.parbase.amd-flex-align-stretch"
      ]
    },
    {
      "name": "carousel-cards",
      "instances": [
        ".carousel.panelcontainer"
      ]
    },
    {
      "name": "cards-bordered",
      "instances": [
        "#container-2f5a7b5724 .columns.parbase.amd-flex-align-stretch"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "hero",
      "selector": [
        ".cmp-container:has(> .cmp-container__content.bkgGradient)",
        "#container-5f7c5fbf1a"
      ],
      "style": null,
      "blocks": [
        "hero-banner"
      ],
      "defaultContent": []
    },
    {
      "id": "s2",
      "name": "anchor-bar",
      "selector": [
        ".anchorBar"
      ],
      "style": "dark-gradient",
      "blocks": [],
      "defaultContent": [
        ".anchorBar nav.navbar"
      ]
    },
    {
      "id": "s3",
      "name": "the-ai-challenge",
      "selector": [
        "#challenge"
      ],
      "style": null,
      "blocks": [
        "columns-media"
      ],
      "defaultContent": []
    },
    {
      "id": "s4",
      "name": "why-amd",
      "selector": [
        "#why-amd"
      ],
      "style": "centered",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#why-amd .text.eyebrowLarge",
        "#container-f8b7a3b06b"
      ]
    },
    {
      "id": "s5",
      "name": "development",
      "selector": [
        "#development"
      ],
      "style": "centered",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#development .text.eyebrowLarge",
        "#container-7b9e99a639"
      ]
    },
    {
      "id": "s6",
      "name": "get-started",
      "selector": [
        "#get-started"
      ],
      "style": "centered",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#get-started .text.eyebrowLarge",
        "#container-aa9f4cb447"
      ]
    },
    {
      "id": "s7",
      "name": "customer-success-stories",
      "selector": [
        "#container-08d197eeee"
      ],
      "style": "centered",
      "blocks": [
        "carousel-cards"
      ],
      "defaultContent": [
        "#container-08d197eeee .text.eyebrowLarge",
        "#container-08d197eeee > .cmp-container__content > .container-lg > .aem-Grid > .columns.parbase.amd-flex-justify-center"
      ]
    },
    {
      "id": "s8",
      "name": "resources",
      "selector": [
        "#container-2f5a7b5724"
      ],
      "style": "centered",
      "blocks": [
        "cards-bordered"
      ],
      "defaultContent": [
        "#container-b1fb86d9b1"
      ]
    }
  ]
};

const parsers = {
  'hero-banner': heroBannerParser,
  'columns-media': columnsMediaParser,
  'cards-feature': cardsFeatureParser,
  'carousel-cards': carouselCardsParser,
  'cards-bordered': cardsBorderedParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections ({sitename}-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    // One Metadata table: the standard fields plus any page metadata the transformers set
    // (amd-cleanup sets params.pageMetadata.theme = 'dark' for dark source pages).
    const meta = { ...WebImporter.Blocks.getMetadata(document), ...(params.pageMetadata || {}) };
    if (Object.keys(meta).length) main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};

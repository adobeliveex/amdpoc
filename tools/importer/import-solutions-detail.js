/* eslint-disable */
/* global WebImporter */

import heroBannerParser from './parsers/hero-banner.js';
import embedParser from './parsers/embed.js';
import carouselCardsParser from './parsers/carousel-cards.js';
import cardsBorderedParser from './parsers/cards-bordered.js';
import cardsFeatureParser from './parsers/cards-feature.js';
import columnsMediaParser from './parsers/columns-media.js';
import accordionParser from './parsers/accordion.js';
import cleanupTransformer from './transformers/amd-cleanup.js';
import sectionsTransformer from './transformers/amd-sections.js';

const PAGE_TEMPLATE = {
  "name": "solutions-detail",
  "urls": [
    "https://www.amd.com/en/solutions/ai/advancing-science.html",
    "https://www.amd.com/en/solutions/ai/silo-ai.html"
  ],
  "representativeUrl": "https://www.amd.com/en/solutions/ai/advancing-science.html",
  "description": "AMD AI solution detail pages (dark theme, e.g. Advancing Science, AMD Silo AI): photo hero, anchor bar, centered bands with card grids, card carousels, text+image rows, resource tiles, footnotes.",
  "urlPattern": "/en/solutions/ai/*",
  "blocks": [
    {
      "name": "hero-banner",
      "instances": [
        ".cmp-container:has(> .cmp-container__image.cover):has(.breadcrumb)",
        "#container-b7cca017eb"
      ]
    },
    {
      "name": "embed",
      "instances": [
        ".columns.parbase:has(.yt-play-button)"
      ]
    },
    {
      "name": "carousel-cards",
      "instances": [
        ".carousel.panelcontainer",
        ".relatedContent"
      ]
    },
    {
      "name": "cards-bordered",
      "instances": [
        ".columns.parbase.amd-flex-align-stretch"
      ]
    },
    {
      "name": "cards-feature",
      "instances": [
        "#container-40f409a497 .columns.parbase:has(h4)",
        "#container-431f93a663 .columns.parbase:has(h4)",
        "#container-a7367ad98e .columns.parbase:has(h4)"
      ]
    },
    {
      "name": "columns-media",
      "instances": [
        ".slab-middle > .cmp-container",
        "#container-431f93a663 .columns.parbase:has(picture):not(:has(h4))",
        "#container-7bbb6bd58e .columns.parbase"
      ]
    },
    {
      "name": "accordion",
      "instances": [
        ".footnotes.text"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "hero",
      "selector": [
        ".cmp-container:has(> .cmp-container__image.cover):has(.breadcrumb)"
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
      "id": "as-s3",
      "name": "overview",
      "selector": [
        "#container-40f409a497"
      ],
      "style": "centered, bg-abstract",
      "blocks": [
        "embed",
        "cards-feature"
      ],
      "defaultContent": [
        "#container-40f409a497 .columns.parbase.amd-flex-justify-center:not(:has(h4))"
      ]
    },
    {
      "id": "as-s4",
      "name": "health-life-sciences",
      "selector": [
        "#container-c34f39f4b8"
      ],
      "style": "centered, bg-teal-glow",
      "blocks": [
        "carousel-cards"
      ],
      "defaultContent": [
        "#container-c34f39f4b8 .columns.parbase.amd-flex-justify-center"
      ]
    },
    {
      "id": "as-s5",
      "name": "earth-planetary-sciences",
      "selector": [
        "#container-6795579f27"
      ],
      "style": "centered, bg-space",
      "blocks": [
        "carousel-cards"
      ],
      "defaultContent": [
        "#container-6795579f27 .columns.parbase.amd-flex-justify-center"
      ]
    },
    {
      "id": "as-s6",
      "name": "physical-ai-autonomous-systems",
      "selector": [
        "#container-3ef183dd31"
      ],
      "style": "centered, bg-teal-glow",
      "blocks": [
        "carousel-cards"
      ],
      "defaultContent": [
        "#container-3ef183dd31 .columns.parbase.amd-flex-justify-center"
      ]
    },
    {
      "id": "as-s7",
      "name": "technologies",
      "selector": [
        "#container-9ff94c2e4c"
      ],
      "style": "centered",
      "blocks": [
        "cards-bordered"
      ],
      "defaultContent": [
        "#container-9ff94c2e4c .columns.parbase.amd-flex-justify-center:not(.amd-flex-align-stretch)"
      ]
    },
    {
      "id": "as-s8",
      "name": "product-portfolio",
      "selector": [
        "#container-2128c7deed"
      ],
      "style": "centered",
      "blocks": [
        "cards-bordered"
      ],
      "defaultContent": [
        "#container-2128c7deed .columns.parbase.amd-flex-justify-center:not(.amd-flex-align-stretch)"
      ]
    },
    {
      "id": "as-s9",
      "name": "resources",
      "selector": [
        "#container-cf75aeb659"
      ],
      "style": "centered, bg-teal-bottom-glow",
      "blocks": [
        "cards-bordered"
      ],
      "defaultContent": [
        "#container-cf75aeb659 .columns.parbase.amd-flex-justify-center:not(.amd-flex-align-stretch)"
      ]
    },
    {
      "id": "as-s10",
      "name": "footnotes",
      "selector": [
        ".footnotes.text"
      ],
      "style": "dark-grey",
      "blocks": [
        "accordion"
      ],
      "defaultContent": []
    },
    {
      "id": "silo-s3",
      "name": "overview",
      "selector": [
        "#container-431f93a663"
      ],
      "style": "centered, bg-solutions",
      "blocks": [
        "cards-feature",
        "columns-media"
      ],
      "defaultContent": [
        "#container-431f93a663 .columns.parbase.amd-flex-justify-center:not(:has(picture))"
      ]
    },
    {
      "id": "silo-s4",
      "name": "products-services",
      "selector": [
        "#container-a7367ad98e"
      ],
      "style": "centered, bg-silo",
      "blocks": [
        "cards-feature"
      ],
      "defaultContent": [
        "#container-a7367ad98e .columns.parbase.amd-flex-justify-center:not(:has(h4))"
      ]
    },
    {
      "id": "silo-s5",
      "name": "world-class-ai-lab",
      "selector": [
        "#container-243ce8dfa4"
      ],
      "style": null,
      "blocks": [
        "columns-media"
      ],
      "defaultContent": []
    },
    {
      "id": "silo-s6",
      "name": "platforms-solutions",
      "selector": [
        "#container-b0aaa23735"
      ],
      "style": null,
      "blocks": [
        "columns-media"
      ],
      "defaultContent": []
    },
    {
      "id": "silo-s7",
      "name": "enterprise-ai-reference-stack",
      "selector": [
        "#container-7bbb6bd58e"
      ],
      "style": "bg-solutions",
      "blocks": [
        "columns-media"
      ],
      "defaultContent": []
    },
    {
      "id": "silo-s8",
      "name": "get-started",
      "selector": [
        "#container-b7cca017eb"
      ],
      "style": null,
      "blocks": [
        "hero-banner"
      ],
      "defaultContent": []
    },
    {
      "id": "silo-s9",
      "name": "latest-news",
      "selector": [
        "#container-b23435be3b"
      ],
      "style": "dark-grey",
      "blocks": [
        "carousel-cards"
      ],
      "defaultContent": [
        "#container-b23435be3b .columns.parbase.amd-flex-align-middle"
      ]
    }
  ]
};

const parsers = {
  'hero-banner': heroBannerParser,
  'embed': embedParser,
  'carousel-cards': carouselCardsParser,
  'cards-bordered': cardsBorderedParser,
  'cards-feature': cardsFeatureParser,
  'columns-media': columnsMediaParser,
  'accordion': accordionParser,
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

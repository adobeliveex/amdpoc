/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-solutions-detail.js
  var import_solutions_detail_exports = {};
  __export(import_solutions_detail_exports, {
    default: () => import_solutions_detail_default
  });

  // tools/importer/parsers/hero-banner.js
  var SOURCE_ORIGIN = "https://www.amd.com";
  function absoluteUrl(src) {
    try {
      return new URL(src, SOURCE_ORIGIN).href;
    } catch (e) {
      return src;
    }
  }
  function parse(element, { document }) {
    const cells = [];
    const img = element.querySelector(":scope > .cmp-container__image img") || element.querySelector(".cmp-container__image img");
    const videoEl = element.querySelector(".cmp-container__video video");
    const videoSource = videoEl ? videoEl.querySelector("source[src]") || (videoEl.getAttribute("src") ? videoEl : null) : null;
    const videoSrc = videoSource ? videoSource.getAttribute("src") : "";
    const imageFrag = document.createDocumentFragment();
    if (img) {
      imageFrag.appendChild(document.createComment(" field:image "));
      const picture = img.closest("picture");
      imageFrag.appendChild(picture || img);
    } else if (videoEl && videoEl.getAttribute("poster")) {
      const poster = document.createElement("img");
      poster.src = absoluteUrl(videoEl.getAttribute("poster"));
      poster.alt = "";
      imageFrag.appendChild(document.createComment(" field:image "));
      imageFrag.appendChild(poster);
    }
    cells.push([imageFrag]);
    const content = element.querySelector(".hero-content-background") || element.querySelector(".cmp-container__content");
    const textFrag = document.createDocumentFragment();
    if (content) {
      const breadcrumb = content.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]') || element.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]');
      let breadcrumbList = null;
      if (breadcrumb) {
        breadcrumbList = document.createElement("ul");
        breadcrumb.querySelectorAll("a[href]").forEach((link) => {
          let label = link.textContent.replace(/\s+/g, " ").trim();
          if (!label) {
            const titled = link.querySelector("[title]");
            label = titled && titled.getAttribute("title") || link.getAttribute("aria-label") || link.getAttribute("title") || "";
          }
          if (!label) return;
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = link.getAttribute("href");
          a.textContent = label;
          li.appendChild(a);
          breadcrumbList.appendChild(li);
        });
        const active = breadcrumb.querySelector('.cmp-breadcrumb__item--active, [aria-current="page"]');
        const activeText = active ? active.textContent.replace(/\s+/g, " ").trim() : "";
        if (activeText && !active.querySelector("a[href]")) {
          const li = document.createElement("li");
          li.textContent = activeText;
          breadcrumbList.appendChild(li);
        }
        if (!breadcrumbList.children.length) breadcrumbList = null;
      }
      const isInBreadcrumb = (node) => !!(breadcrumb && breadcrumb.contains(node));
      const heading = content.querySelector("h1, h2");
      const preTitle = content.querySelector("p.pre-title");
      const subtitle = Array.from(content.querySelectorAll("p.sub-title, p.title, p")).find((p) => !isInBreadcrumb(p) && p !== preTitle) || null;
      const ctas = Array.from(content.querySelectorAll("a[href]")).filter((a) => !isInBreadcrumb(a));
      const preTitleText = preTitle ? preTitle.textContent.replace(/\s+/g, " ").trim() : "";
      if (breadcrumbList || preTitleText || heading || subtitle || ctas.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        if (breadcrumbList) textFrag.appendChild(breadcrumbList);
        if (preTitleText) {
          const p = document.createElement("p");
          p.textContent = preTitleText;
          textFrag.appendChild(p);
        }
        if (heading) textFrag.appendChild(heading);
        if (subtitle) {
          const p = document.createElement("p");
          p.innerHTML = subtitle.innerHTML.trim();
          textFrag.appendChild(p);
        }
        ctas.forEach((a) => {
          const p = document.createElement("p");
          const link = document.createElement("a");
          link.href = a.getAttribute("href");
          link.textContent = a.textContent.trim();
          p.appendChild(link);
          textFrag.appendChild(p);
        });
      }
    }
    cells.push([textFrag]);
    const parent = element.parentElement;
    const centered = !!(parent && parent.matches(".fixed-parallax") && img && !element.querySelector("h1") && !element.querySelector('.cmp-breadcrumb, nav[class*="breadcrumb"]'));
    if (videoSrc) {
      const videoUrl = absoluteUrl(videoSrc);
      const videoFrag = document.createDocumentFragment();
      videoFrag.appendChild(document.createComment(" field:video "));
      const a = document.createElement("a");
      a.href = videoUrl;
      a.textContent = "Background video";
      videoFrag.appendChild(a);
      cells.push([videoFrag]);
    }
    const name = centered ? "hero-banner (centered)" : "hero-banner";
    const block = WebImporter.Blocks.createBlock(document, { name, cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/embed.js
  function youtubeId(value) {
    if (!value) return "";
    const m = value.match(/(?:youtube(?:-nocookie)?\.com\/(?:embed\/|watch\?(?:.*&)?v=|v\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    return m ? m[1] : "";
  }
  function parse2(element, { document }) {
    const cells = [];
    const trigger = element.querySelector("[data-bs-yt-video-id]") || element.querySelector('a[href*="youtube.com"], a[href*="youtu.be"]');
    let videoId = trigger ? trigger.getAttribute("data-bs-yt-video-id") || "" : "";
    if (!videoId && trigger) videoId = youtubeId(trigger.getAttribute("href"));
    if (!videoId) {
      const withAttr = Array.from(element.querySelectorAll("[href], [data-src], [data-video-url]")).map((el) => el.getAttribute("href") || el.getAttribute("data-src") || el.getAttribute("data-video-url")).find((v) => youtubeId(v));
      videoId = youtubeId(withAttr);
    }
    const videoUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : "";
    const img = Array.from(element.querySelectorAll("img")).find((i) => !i.closest(".yt-play-button") && !/^data:/i.test(i.getAttribute("src") || ""));
    const frag = document.createDocumentFragment();
    if (img) {
      frag.appendChild(document.createComment(" field:embed_placeholder "));
      frag.appendChild(img.closest("picture") || img);
    }
    if (videoUrl) {
      frag.appendChild(document.createComment(" field:embed_uri "));
      const a = document.createElement("a");
      a.href = videoUrl;
      a.textContent = videoUrl;
      frag.appendChild(a);
    }
    cells.push([frag]);
    const block = WebImporter.Blocks.createBlock(document, { name: "embed", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/carousel-cards.js
  function parse3(element, { document }) {
    const cells = [];
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const visibleText = (el) => {
      if (!el) return "";
      const copy = el.cloneNode(true);
      copy.querySelectorAll(".sr-only, .visually-hidden, .data-uw-rm-autofix-hide").forEach((n) => n.remove());
      return clean(copy.textContent.replace(/Empty heading/g, ""));
    };
    const cardImage = (card, selector) => Array.from(card.querySelectorAll(selector)).find((i) => !i.closest(".yt-play-button") && !/^data:/i.test(i.getAttribute("src") || "")) || null;
    const slides = Array.from(element.querySelectorAll(".glide__slides > .glide__slide")).filter((s) => !s.classList.contains("glide__slide--clone"));
    const seen = /* @__PURE__ */ new Set();
    slides.forEach((slide) => {
      const related = slide.querySelector(".related-content-card");
      if (related) {
        const imageFrag2 = document.createDocumentFragment();
        const img2 = cardImage(related, ".card-img-top img, img");
        if (img2) {
          imageFrag2.appendChild(document.createComment(" field:image "));
          imageFrag2.appendChild(img2.closest("picture") || img2);
        }
        const textNodes2 = [];
        const titleEl2 = related.querySelector(".card-title");
        const titleLink2 = titleEl2 ? titleEl2.querySelector("a[href]") : null;
        const href2 = titleLink2 && titleLink2.getAttribute("href") || (related.querySelector("a[href]") || { getAttribute: () => null }).getAttribute("href");
        const titleText2 = visibleText(titleLink2 || titleEl2);
        const key2 = `${titleText2}|${href2 || ""}`;
        if (titleText2 && seen.has(key2)) return;
        seen.add(key2);
        if (titleText2) {
          const h = document.createElement("h3");
          if (href2) {
            const a = document.createElement("a");
            a.href = href2;
            a.textContent = titleText2;
            h.appendChild(a);
          } else {
            h.textContent = titleText2;
          }
          textNodes2.push(h);
        }
        const date = visibleText(related.querySelector(".card-date"));
        if (date) {
          const p = document.createElement("p");
          p.textContent = date;
          textNodes2.push(p);
        }
        const desc = visibleText(related.querySelector(".card-text"));
        if (desc) {
          const p = document.createElement("p");
          p.textContent = desc;
          textNodes2.push(p);
        }
        const textFrag2 = document.createDocumentFragment();
        if (textNodes2.length) {
          textFrag2.appendChild(document.createComment(" field:text "));
          textNodes2.forEach((n) => textFrag2.appendChild(n));
        }
        if (!img2 && !textNodes2.length) return;
        cells.push([imageFrag2, textFrag2]);
        return;
      }
      const card = slide.querySelector("article.card") || slide;
      const imageFrag = document.createDocumentFragment();
      const img = cardImage(card, ".horzimage img, .card-img-top img, .cmp-image img");
      const textNodes = [];
      const titleEl = card.querySelector(".card-title");
      const titleLink = titleEl ? titleEl.querySelector("a[href]") : null;
      const imageLink = card.querySelector("a.card-image-link");
      const href = titleLink && titleLink.getAttribute("href") || imageLink && imageLink.getAttribute("href") || null;
      const titleText = titleLink ? clean(titleLink.textContent) : titleEl ? clean(titleEl.textContent.replace(/Empty heading/g, "")) : "";
      const key = `${titleText}|${href || ""}|${img ? img.getAttribute("src") : ""}`;
      if (titleText && seen.has(key)) return;
      seen.add(key);
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        const picture = img.closest("picture");
        imageFrag.appendChild(picture || img);
      }
      if (titleText) {
        const h = document.createElement(titleEl && /^H[1-6]$/.test(titleEl.tagName) ? titleEl.tagName.toLowerCase() : "h3");
        if (href) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = titleText;
          h.appendChild(a);
        } else {
          h.textContent = titleText;
        }
        textNodes.push(h);
      }
      const descEl = card.querySelector(".card-text");
      if (descEl) {
        const blocks = Array.from(descEl.querySelectorAll(":scope > p, :scope > ul, :scope > ol"));
        if (blocks.length) {
          blocks.forEach((p) => {
            if (clean(p.textContent)) textNodes.push(p);
          });
        } else if (clean(descEl.textContent)) {
          const p = document.createElement("p");
          p.innerHTML = descEl.innerHTML.trim();
          textNodes.push(p);
        }
      }
      card.querySelectorAll(".card-links a[href]").forEach((cta) => {
        const label = clean(cta.textContent);
        if (!label) return;
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = cta.getAttribute("href");
        a.textContent = label;
        p.appendChild(a);
        textNodes.push(p);
      });
      const textFrag = document.createDocumentFragment();
      if (textNodes.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        textNodes.forEach((n) => textFrag.appendChild(n));
      }
      if (!img && !textNodes.length) return;
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-cards", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-bordered.js
  function parse4(element, { document }) {
    const cells = [];
    const cards = Array.from(element.querySelectorAll("article.card"));
    cards.forEach((card) => {
      const imageFrag = document.createDocumentFragment();
      const img = card.querySelector(".horzimage img, .card-img-top img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        const picture = img.closest("picture");
        imageFrag.appendChild(picture || img);
      }
      const textFrag = document.createDocumentFragment();
      const titleEl = card.querySelector(".card-title");
      const titleLink = titleEl ? titleEl.querySelector("a.card-heading-link, a[href]") : null;
      const imageLink = card.querySelector("a.card-image-link");
      const href = titleLink && titleLink.getAttribute("href") || imageLink && imageLink.getAttribute("href") || null;
      const titleText = titleLink ? titleLink.textContent.replace(/\s+/g, " ").trim() : titleEl ? titleEl.textContent.replace(/Empty heading/g, "").replace(/\s+/g, " ").trim() : "";
      const descEl = card.querySelector(".card-text");
      const ctaLinks = Array.from(card.querySelectorAll(".card-links a[href]"));
      const textNodes = [];
      if (titleText) {
        const h = document.createElement(titleEl && /^H[1-6]$/.test(titleEl.tagName) ? titleEl.tagName.toLowerCase() : "h3");
        if (href) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = titleText;
          h.appendChild(a);
        } else {
          h.textContent = titleText;
        }
        textNodes.push(h);
      }
      if (descEl) {
        const paras = Array.from(descEl.querySelectorAll(":scope > p, :scope > ul, :scope > ol"));
        if (paras.length) {
          paras.forEach((p) => {
            if (p.textContent.trim()) textNodes.push(p);
          });
        } else if (descEl.textContent.trim()) {
          const p = document.createElement("p");
          p.innerHTML = descEl.innerHTML.trim();
          textNodes.push(p);
        }
      }
      ctaLinks.forEach((cta) => {
        const label = cta.textContent.replace(/\s+/g, " ").trim();
        if (!label) return;
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = cta.getAttribute("href");
        a.textContent = label;
        p.appendChild(a);
        textNodes.push(p);
      });
      if (textNodes.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        textNodes.forEach((n) => textFrag.appendChild(n));
      }
      cells.push([imageFrag, textFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-bordered", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-feature.js
  function parse5(element, { document }) {
    const cells = [];
    let row = element.querySelector(":scope > .row") || element;
    if (row.children.length === 1) {
      const inner = row.children[0].querySelector(".columns.parbase > .row");
      if (inner && inner.children.length >= 2) row = inner;
    }
    const cards = Array.from(row.children).map((col) => col.querySelector(".cmp-container")).filter(Boolean);
    const hasPanel = (card) => Array.from(card.classList).some((c) => c.startsWith("background-color:"));
    const plain = cards.length > 0 && !cards.some(hasPanel);
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    cards.forEach((card) => {
      const imageFrag = document.createDocumentFragment();
      const img = card.querySelector(".cmp-image img");
      if (img) {
        imageFrag.appendChild(document.createComment(" field:image "));
        const picture = img.closest("picture");
        imageFrag.appendChild(picture || img);
      }
      const textNodes = [];
      card.querySelectorAll(".text").forEach((textComp) => {
        const eyebrow = textComp.querySelector("p.text-eyebrow");
        if (eyebrow && clean(eyebrow.textContent)) {
          const p = document.createElement("p");
          p.textContent = clean(eyebrow.textContent);
          textNodes.push(p);
        }
        const cmpText = textComp.querySelector(".cmp-text");
        if (cmpText) {
          Array.from(cmpText.children).forEach((child) => {
            if (!clean(child.textContent)) return;
            if (/^H[1-6]$/.test(child.tagName)) {
              const h = document.createElement("h3");
              h.innerHTML = child.innerHTML.trim();
              textNodes.push(h);
            } else {
              textNodes.push(child);
            }
          });
        }
      });
      card.querySelectorAll(".button a[href]").forEach((cta) => {
        const label = clean(cta.textContent);
        if (!label) return;
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = cta.getAttribute("href");
        a.textContent = label;
        p.appendChild(a);
        textNodes.push(p);
      });
      const textFrag = document.createDocumentFragment();
      if (textNodes.length) {
        textFrag.appendChild(document.createComment(" field:text "));
        textNodes.forEach((n) => textFrag.appendChild(n));
      }
      if (!img && !textNodes.length) return;
      cells.push([imageFrag, textFrag]);
    });
    const name = plain ? "cards-feature (plain)" : "cards-feature";
    const block = WebImporter.Blocks.createBlock(document, { name, cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/columns-media.js
  function colSpan(col) {
    const m = (col.className || "").match(/\bcol-(?:(?:sm|md|lg|xl|xxl)-)?(\d{1,2})\b/);
    return m ? Number(m[1]) : 0;
  }
  function parse6(element, { document }) {
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const bandImage = element.matches(".cmp-container") ? element.querySelector(":scope > .cmp-container__image img") : null;
    const bandColumns = bandImage ? element.querySelector(":scope > .cmp-container__content .columns.parbase") : null;
    let row = (bandColumns || element).querySelector(":scope > .row") || bandColumns || element;
    let unwrapped = false;
    if (!bandImage && row.children.length === 1) {
      const inner = row.children[0].querySelector(".columns.parbase > .row");
      if (inner && inner.children.length >= 2) {
        row = inner;
        unwrapped = true;
      }
    }
    const cols = Array.from(row.children);
    const cells = [];
    const rowCells = [];
    let imageCol = null;
    let textCol = null;
    cols.forEach((col) => {
      const frag = document.createDocumentFragment();
      let hasContent = false;
      const img = col.querySelector(".cmp-image img");
      const textComps = Array.from(col.querySelectorAll(".text"));
      if (img && !textComps.length) {
        frag.appendChild(img.closest("picture") || img);
        rowCells.push(frag);
        imageCol = col;
        return;
      }
      if (bandImage && !img && !textComps.length && !clean(col.textContent)) {
        frag.appendChild(bandImage.closest("picture") || bandImage);
        rowCells.push(frag);
        imageCol = col;
        return;
      }
      let heading = null;
      textComps.forEach((comp) => {
        const eyebrow = comp.querySelector(":scope > p.text-eyebrow");
        if (eyebrow && clean(eyebrow.textContent)) {
          const p = document.createElement("p");
          p.textContent = clean(eyebrow.textContent);
          frag.appendChild(p);
          hasContent = true;
        }
        const cmpText = comp.querySelector(".cmp-text");
        if (!cmpText) return;
        Array.from(cmpText.children).forEach((child) => {
          if (!clean(child.textContent)) return;
          if (/^H[1-6]$/.test(child.tagName)) {
            const highlighted = !!child.querySelector(".text-teal, em");
            const text = clean(child.textContent);
            if (!heading) {
              heading = document.createElement(child.tagName.toLowerCase());
              frag.appendChild(heading);
            } else {
              heading.appendChild(document.createElement("br"));
            }
            if (highlighted) {
              const em = document.createElement("em");
              em.textContent = text;
              heading.appendChild(em);
            } else {
              heading.appendChild(document.createTextNode(text));
            }
          } else {
            heading = null;
            frag.appendChild(child);
          }
          hasContent = true;
        });
      });
      col.querySelectorAll(".button a[href]").forEach((cta) => {
        if (cta.closest(".text")) return;
        const label = clean(cta.textContent);
        if (!label) return;
        const p = document.createElement("p");
        const a = document.createElement("a");
        a.href = cta.getAttribute("href");
        a.textContent = label;
        p.appendChild(a);
        frag.appendChild(p);
        hasContent = true;
      });
      if (img) {
        frag.appendChild(img.closest("picture") || img);
        hasContent = true;
      }
      if (hasContent) {
        rowCells.push(frag);
        if (!textCol) textCol = col;
      }
    });
    while (rowCells.length < 2) rowCells.push("");
    cells.push(rowCells);
    let name = "columns-media";
    if (bandImage && bandColumns) {
      name = "columns-media (full-bleed)";
    } else if (unwrapped && imageCol && textCol && colSpan(imageCol) && colSpan(imageCol) < colSpan(textCol)) {
      name = "columns-media (narrow-image)";
    }
    const block = WebImporter.Blocks.createBlock(document, { name, cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/accordion.js
  function parse7(element, { document }) {
    const cells = [];
    const clean = (s) => (s || "").replace(/\s+/g, " ").trim();
    const items = Array.from(element.querySelectorAll("details"));
    items.forEach((details) => {
      const summaryEl = details.querySelector(":scope > summary");
      const labelEl = summaryEl ? summaryEl.querySelector(".label") || summaryEl : null;
      const label = clean(labelEl ? labelEl.textContent : "") || "Footnotes";
      const summaryFrag = document.createDocumentFragment();
      summaryFrag.appendChild(document.createComment(" field:summary "));
      summaryFrag.appendChild(document.createTextNode(label));
      const bodyRoot = details.querySelector(".footnote-details-container .col") || details.querySelector(".footnote-details-container") || details;
      const bodyNodes = Array.from(bodyRoot.querySelectorAll("ol, ul, p, table")).filter((n) => n !== summaryEl && !(summaryEl && summaryEl.contains(n))).filter((n, i, all) => !all.some((o) => o !== n && o.contains(n))).filter((n) => clean(n.textContent));
      const bodyFrag = document.createDocumentFragment();
      if (bodyNodes.length) {
        bodyFrag.appendChild(document.createComment(" field:text "));
        bodyNodes.forEach((n) => bodyFrag.appendChild(n));
      }
      cells.push([summaryFrag, bodyFrag]);
    });
    const block = WebImporter.Blocks.createBlock(document, { name: "accordion", cells });
    element.replaceWith(block);
  }

  // tools/importer/transformers/amd-cleanup.js
  function removeAll(root, selectors) {
    selectors.forEach((sel) => {
      root.querySelectorAll(sel).forEach((el) => el.remove());
    });
  }
  var THEME_ATTR = "data-excat-page-theme";
  var SOURCE_THEMES = [
    { selector: ".amd-bs5.background-black", theme: "dark" }
  ];
  function detectPageTheme(element) {
    const hit = SOURCE_THEMES.find(({ selector }) => element.matches(selector) || element.querySelector(selector));
    return hit ? hit.theme : "";
  }
  function isEmptyElement(el) {
    return !el.textContent.trim() && !el.querySelector("img, picture, video, iframe, a[href], table, hr");
  }
  function headingSlug(text) {
    return text.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9_-]/g, "");
  }
  function headingText(heading) {
    if (!heading.querySelector("br")) return heading.textContent.trim();
    const clone = heading.cloneNode(true);
    clone.querySelectorAll("br").forEach((br) => br.replaceWith("\0"));
    return clone.textContent.replace(/\s*\u0000\s*/g, "").trim();
  }
  function retargetAnchorLinks(element) {
    const doc = element.ownerDocument;
    element.querySelectorAll('.anchorBar a[href^="#"]').forEach((a) => {
      const id = decodeURIComponent(a.getAttribute("href").slice(1));
      if (!id) return;
      const target = doc.getElementById(id);
      if (!target || /^H[1-6]$/.test(target.tagName)) return;
      const heading = target.querySelector("h1, h2, h3, h4, h5, h6");
      if (!heading) return;
      let text = headingText(heading);
      let next = heading.nextElementSibling;
      while (next && next.tagName === heading.tagName) {
        text += headingText(next);
        next = next.nextElementSibling;
      }
      const slug = headingSlug(text);
      if (slug) a.setAttribute("href", `#${slug}`);
    });
  }
  function templateInstances(payload) {
    return (payload && payload.template && payload.template.blocks || []).flatMap((b) => b.instances || []);
  }
  function inBlockInstance(el, instances) {
    return instances.some((sel) => {
      try {
        return !!el.closest(sel);
      } catch (e) {
        return false;
      }
    });
  }
  function markDefaultContentButtons(element, payload) {
    const doc = element.ownerDocument;
    const instances = templateInstances(payload);
    element.querySelectorAll(".button.btn a[href], .btn.button a[href]").forEach((a) => {
      if (a.closest("strong, em")) return;
      if (inBlockInstance(a, instances)) return;
      const wrapper = a.closest(".button.btn");
      const solid = /btn-(Solid|Primary)-Black/.test(wrapper.className);
      const mark = doc.createElement(solid ? "strong" : "em");
      a.replaceWith(mark);
      mark.append(a);
    });
  }
  function transform(hookName, element, payload) {
    if (hookName === "beforeTransform") {
      const theme = detectPageTheme(element);
      if (theme) element.setAttribute(THEME_ATTR, theme);
      element.querySelectorAll("h1.text-eyebrow, h2.text-eyebrow, h3.text-eyebrow, h4.text-eyebrow").forEach((h) => {
        const doc = h.ownerDocument;
        const title = h.parentElement && h.parentElement.querySelector(":scope > .cmp-text h1, :scope > .cmp-text h2, :scope > .cmp-text h3, :scope > .cmp-text h4, :scope > .cmp-text h5");
        if (title && Number(title.tagName[1]) > Number(h.tagName[1])) {
          const promoted = doc.createElement(h.tagName.toLowerCase());
          promoted.innerHTML = title.innerHTML;
          title.replaceWith(promoted);
        }
        const p = doc.createElement("p");
        p.className = h.className;
        p.innerHTML = h.innerHTML;
        h.replaceWith(p);
      });
      if (theme === "dark") {
        element.querySelectorAll("h1 .text-teal, h2 .text-teal, h3 .text-teal, h4 .text-teal").forEach((span) => {
          const em = span.ownerDocument.createElement("em");
          em.innerHTML = span.innerHTML;
          span.replaceWith(em);
        });
        element.querySelectorAll("h1 b, h2 b, h3 b, h4 b, h1 strong, h2 strong, h3 strong, h4 strong").forEach((b) => {
          b.replaceWith(...b.childNodes);
        });
      }
      const walker = element.ownerDocument.createTreeWalker(
        element,
        4
        /* NodeFilter.SHOW_TEXT */
      );
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (/[\u2028\u2029]/.test(node.nodeValue)) node.nodeValue = node.nodeValue.replace(/[\u2028\u2029]/g, " ");
      }
      retargetAnchorLinks(element);
      markDefaultContentButtons(element, payload);
      removeAll(element, [
        // Global header experience fragment (+ by structural selector from analysis)
        "#container-6d64022eea > div:nth-child(1) > div:nth-child(1) > div:nth-child(2)",
        ".cmp-experiencefragment--header",
        // Global footer
        "#footer-8f9eca7dc1",
        ".cmp-experiencefragment--footer",
        // Empty hello bar + skip link
        ".helloBar",
        "#skipToMain",
        // OneTrust cookie banner / preference center
        "#onetrust-consent-sdk",
        "#onetrust-banner-sdk",
        "#onetrust-pc-sdk",
        ".onetrust-pc-dark-filter",
        // AI DevDay popup modal (experience fragment) + backdrop
        ".cmp-experiencefragment--ai-dev-day-world-tour-26",
        "#dev-day-26",
        ".customModal",
        ".modal-backdrop",
        // Video modal templates
        "#youtube-embed-modal",
        "#html5-video-embed-modal",
        // Feedback widget
        ".feedback.text",
        "#feedback-container",
        ".feedback-button-wrapper",
        "amd-modal.amd-modal-feedback",
        // UserWay accessibility widget, skip-links bar and reading guides
        ".uw-sl",
        ".uwy",
        ".userway_buttons_wrapper",
        '[class*="uw-s10-"]',
        ".uw-s12-tooltip",
        // Ask AMD chatbot widget
        ".chatbot",
        ".chatbot-container",
        // Focus-trap sentinels left by the open modal
        "q-focus-sentinel",
        // Ad/analytics tracking pixels and the Qualified chat beacon appended to <body>
        'img[src*="t.co/"]',
        'img[src*="bat.bing.com"]',
        'img[src*="rlcdn.com"]',
        'img[src*="doubleclick.net"]',
        'img[src*="facebook.com/tr"]',
        'a[href*="app.qualified.com"]'
      ]);
      element.querySelectorAll(".product-specifications > button.expansion-toggle").forEach((b) => b.remove());
      element.querySelectorAll(".anchorBar a.anchor-bar-toggle:not([href])").forEach((a) => a.remove());
      element.querySelectorAll(".anchorBar li.anchor-bar-more").forEach((li) => {
        const menu = li.querySelector(".anchor-bar-more-menu");
        if (!menu || !menu.querySelector("li, a")) li.remove();
      });
      element.querySelectorAll("span.data-uw-rm-autofix-hide").forEach((el) => el.remove());
      const instances = templateInstances(payload);
      element.querySelectorAll(".fixed-parallax > .cmp-container > .cmp-container__image").forEach((el) => {
        if (!inBlockInstance(el.parentElement, instances)) el.remove();
      });
      if (theme === "dark") {
        element.querySelectorAll(".cmp-container > .cmp-container__image").forEach((el) => {
          if (!inBlockInstance(el.parentElement, instances)) el.remove();
        });
      }
      element.querySelectorAll("img, source").forEach((node) => {
        const urls = [node.getAttribute("src"), node.getAttribute("srcset"), node.getAttribute("data-src")].filter(Boolean).join(" ");
        if (!/\/backgrounds\/dividers\/|gradient-divider\./i.test(urls)) return;
        const component = node.closest(".image.aem-GridColumn") || node.closest(".cmp-image") || node.closest("picture") || node;
        component.remove();
      });
      element.querySelectorAll(".experiencefragment").forEach((xf) => {
        if (isEmptyElement(xf)) xf.remove();
      });
      element.querySelectorAll(':scope > div[style*="display: none"]').forEach((el) => {
        if (isEmptyElement(el)) el.remove();
      });
    }
    if (hookName === "afterTransform") {
      const doc = element.ownerDocument;
      const isPage = !payload || !payload.document || element === payload.document.body;
      const theme = element.getAttribute(THEME_ATTR) || (isPage ? detectPageTheme(element) : "");
      element.removeAttribute(THEME_ATTR);
      if (isPage && theme && payload && payload.params) {
        payload.params.pageMetadata = __spreadProps(__spreadValues({}, payload.params.pageMetadata || {}), { theme });
      } else if (isPage && theme) {
        const metadata = WebImporter.Blocks.createBlock(doc, {
          name: "Metadata",
          cells: { theme }
        });
        element.append(metadata);
      }
      removeAll(element, [
        "header",
        "footer",
        "noindex",
        "script",
        "style",
        "noscript",
        "link",
        "template",
        "iframe.uwif",
        "iframe.ot-text-resize",
        "iframe.amd-feedback-iframe",
        // LiveIntent tracking sync iframe
        "iframe#li_sync_frame",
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
        'a[href*="app.qualified.com"]'
      ]);
      element.querySelectorAll('img[src^="http"]').forEach((img) => {
        if (img.closest("table")) return;
        let host = "";
        try {
          host = new URL(img.getAttribute("src")).hostname;
        } catch (e) {
          return;
        }
        if (!/(^|\.)amd\.com$/i.test(host)) (img.closest("picture") || img).remove();
      });
      element.querySelectorAll("p, picture").forEach((el) => {
        if (el.isConnected && isEmptyElement(el)) el.remove();
      });
      element.querySelectorAll("div.divider").forEach((el) => {
        if (el.isConnected && isEmptyElement(el)) el.remove();
      });
      element.querySelectorAll(".container-parsys.content-wrapper").forEach((el) => {
        if (el.isConnected && isEmptyElement(el)) el.remove();
      });
      element.querySelectorAll("*").forEach((el) => {
        [...el.attributes].forEach((attr) => {
          const n = attr.name;
          if (n.startsWith("data-cmp-") || n.startsWith("data-bs-") || n.startsWith("on") || n === "data-and-label" || n === "data-function") {
            el.removeAttribute(n);
          }
        });
      });
    }
  }

  // tools/importer/transformers/amd-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && template.sections || [];
    if (sections.length < 2) return;
    const document = element.ownerDocument || payload.document;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el || !el.parentNode) continue;
        if (i === 0 && !section.style) continue;
        const hr = document.createElement("hr");
        if (section.style) hr.setAttribute(MARKER, section.id);
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const marker = element.querySelector(`hr[${MARKER}="${section.id}"]`);
        if (section.style) {
          const metadata = WebImporter.Blocks.createBlock(document, {
            name: "Section Metadata",
            cells: { style: section.style }
          });
          if (marker) {
            marker.after(metadata);
          } else {
            const el = findSectionElement(element, section);
            if (el) el.after(metadata);
          }
        }
        if (marker) {
          if (i === 0) marker.remove();
          else marker.removeAttribute(MARKER);
        }
      }
    }
  }

  // tools/importer/import-solutions-detail.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-banner": parse,
    "embed": parse2,
    "carousel-cards": parse3,
    "cards-bordered": parse4,
    "cards-feature": parse5,
    "columns-media": parse6,
    "accordion": parse7
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_solutions_detail_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      const meta = __spreadValues(__spreadValues({}, WebImporter.Blocks.getMetadata(document)), params.pageMetadata || {});
      if (Object.keys(meta).length) main.append(WebImporter.Blocks.getMetadataBlock(document, meta));
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_solutions_detail_exports);
})();

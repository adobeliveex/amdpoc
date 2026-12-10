# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--amdpoc--adobeliveex.aem.page/
- Live: https://main--amdpoc--adobeliveex.aem.live/

## Documentation

Before using the aem-block-collection, we recommand you to go through the documentation on https://www.aem.live/docs/ and more specifically:
1. [Developer Tutorial](https://www.aem.live/developer/ue-tutorial)
1. [Creating Blocks](https://www.aem.live/developer/universal-editor-blocks) and [Content Modelling](https://www.aem.live/developer/component-model-definitions)
1. [The Anatomy of a Project](https://www.aem.live/developer/anatomy-of-a-project)
1. [Web Performance](https://www.aem.live/developer/keeping-it-100)
1. [Markup, Sections, Blocks, and Auto Blocking](https://www.aem.live/developer/markup-sections-blocks)
1. [AEM Block Collection](https://www.aem.live/developer/block-collection#block-collection-1)

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Runtime scripts

Keep the shared scripts needed by the site:

- [aem.js](scripts/aem.js) and [scripts.js](scripts/scripts.js): EDS utilities and page initialization.
- [widget.js](scripts/widget.js): widget loading, autoblocking and lifecycle cleanup.
- [coveo.js](scripts/coveo.js), [coveo-widgets.js](scripts/coveo-widgets.js) and [result templates](scripts/coveo-result-templates.json): shared Coveo search behavior and rendering.
- [placeholders.js](scripts/placeholders.js): localized labels used by search, carousels and accordions.
- [editor-support.js](scripts/editor-support.js), [editor-support-rte.js](scripts/editor-support-rte.js) and [dompurify.min.js](scripts/dompurify.min.js): Universal Editor updates, rich-text instrumentation and sanitization.

## Coveo Search Section

Search Section is a container with only a Section Name property. Its authoring
filter allows Coveo Search, Coveo Search Box, Coveo Facet and Coveo Sort only.
Normal Sections do not allow adding these components.

Add one Coveo Search block to the Search Section and configure all search settings
on that block. Add multiple Coveo Facet blocks and at most one Coveo Sort as
siblings in the same section. No search widget is inserted automatically.

Previously authored search settings on the section are ignored; move those values
to the Coveo Search block. Existing AEM properties are not deleted. Standalone
URL-based widgets still support URL parameters, but do not inherit section settings.

## Custom page tags

The page metadata model exposes **Custom Tags**, stored separately as
`custom-tags`. This replaces the `cq:tags` picker in Universal Editor but
does not migrate or delete existing `cq:tags` values. Those existing tags may
still be emitted as `cq-tags` metadata.

After deploying the model, select multiple tags, reopen the page properties,
and verify they persist. Preview the page and inspect the delivered HTML for
`<meta name="custom-tags" content="...">`; custom tag picker persistence and
metadata serialization must be verified on the connected AEM environment.

## Local development

1. Create a new repository based on the `aem-block-collection` template and add a mountpoint in the `fstab.yaml`
1. Add the [AEM Code Sync GitHub App](https://github.com/apps/aem-code-sync) to the repository
1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start AEM Proxy: `aem up` (opens your browser at `http://localhost:3000`)
1. Open the `amdpoc` directory in your favorite IDE and start coding :)
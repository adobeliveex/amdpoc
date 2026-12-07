# columns-media

Custom **columns** block. Purpose: a text column paired with a single image, side by side (e.g. "The Challenge Ahead" on /en/solutions/ai).

## Authoring (Universal Editor / xwalk)

Model: `standalone` (library `columns` component: `columns` and `rows`, default 2 x 1).

One row, two cells:

| Text | Image |
| --- | --- |
| Eyebrow paragraph, H2 (use a line break and italic for the teal second line), paragraph, bullet list | Image only |

- The cell that holds only an image is the image column; it is vertically centred. Put it first to show the image on the left.
- On mobile the cells stack in authored order.

## Supported variations

| Variation | Option class |
| --- | --- |
| Narrow image (1/3) | `narrow-image` |
| Full-bleed image | `full-bleed` |

- `narrow-image`: image column ~5/12 and text ~7/12, side by side from tablet width, the pair centred in the container (e.g. Compute to Impact, Enterprise AI Reference Stack teasers with a button).
- `full-bleed`: the image runs to the screen edge on its side with soft faded edges. Put the image cell first for a left image, last for a right image.

## Universal Editor fields

- Block: `columns` and `rows` (keep 2 columns, 1 row).
- Block `classes` (select): Options — Default, Narrow image (1/3) or Full-bleed image.
- Each column accepts Text, Image, Button and Title components.

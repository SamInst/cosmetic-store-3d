# cosmetic-store-3d

**3D Product Store**: a cosmetics and perfume storefront with products shown as 3D models on a shelf. Each product page has free 3D viewing (drag, zoom, preset views), a slow rotation that pauses on interaction and resumes afterwards, and a hover lift.

Built with React, TypeScript, Vite, Tailwind CSS, shadcn, Motion and three.js. The interface is in Brazilian Portuguese.

## Run

```bash
npm install
npm run dev
```

The text under the shelves is in `src/components/store-footer.tsx`; its layout is `src/components/ui/footer-7.tsx`. Social icons are left out until there are accounts to link: pass `socialLinks` to add them.

The bag's buy button takes **no payment** and sends no order. It shows a ticket marked as a demo (`src/components/ui/payment-ticket.tsx`) and removes the bought items from the bag. Keep that notice until real payments exist.

The search field and filters at the top (`src/components/ui/glass-search.tsx`) narrow the shelves by name, category and price order. The glass look is the `.glass` class in `src/index.css`.

The first screen (`src/components/store-intro.tsx`) has the name of the store, what it does and a video of a glass sphere in water behind the name (`public/media/glass-sphere-soft.mp4`, shown by `src/components/ui/glass-video.tsx`). That file was edited from the original recording (`public/media/glass-sphere.mp4`, no longer used): the page header drawn across its top is cut off, the glass is softened with a blur into a simpler sphere, the motion is slowed to about 0.35 speed (a 15-second loop) with the steps between source pictures smoothed, and the end melts into the start so it loops without a cut. The edit was recorded in Chrome from a canvas. The video fades into the page at its edges, plays only while on screen and holds still with reduced motion. A simple CSS water sphere (`water-bubble.tsx`) and a three.js glass cube (`glass-cube.tsx`) are also in the project as alternatives.

## Products

The catalogue is in `src/data/products.ts`. Only the Sceptre perfume and the Isabelle La Belle spray have ingredient lists. The others are still missing, as are most directions for use, the foundation's shade and volume. The prices of the Sceptre and both Al Noble Wazeer products are made-up placeholders: replace them before selling. The spray's details come from its label. The Sceptre's ingredient list and both perfumes' scent notes come from online listings, which do not all agree. Check the product claims against the packaging before publishing the store.

The star ratings, review counts and client comments are **not real**: they are samples to show the layout. The published site marks them "exemplo" next to the rating, and the reviews page says they are examples (your local preview, `npm run dev`, omits the mark next to the rating). When you have real ones, replace each `sampleRating(...)` in `src/data/products.ts` with real `rating`, `reviews` and `testimonials` (`name`, `text`, `rating`), or delete the line to hide the stars.

The web models are in `public/models`. To compress a new `.glb`:

```bash
npx @gltf-transform/cli optimize input.glb public/models/output.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify true --simplify-ratio 0.08 --simplify-error 0.001
```

The Sceptre bottle is not a scan: `scripts/sceptre/build.mjs` draws it from measurements taken off photos of the real one. Change the shape or colours there, then run `node scripts/sceptre/build.mjs`. Its gold artwork is in `scripts/sceptre/art`, traced by `trace-art.mjs` from the product photos and the maker’s logo.

The two Al Noble Wazeer bottles are built the same way, with scripts in `scripts/al-noble`:

- `build-spray.mjs` makes the Isabelle La Belle spray from photos of it.
- `build-lattafa.mjs` makes the Lattafa flask from one small front picture, so its depth, back and deer cap are estimates. `sculpt.mjs` shapes the deer. Compress the result afterwards, using a temporary copy as the input: `npx @gltf-transform/cli meshopt copy.glb public/models/al-noble-wazeer-lattafa.glb`.
- `trace-art.mjs` traces the printed artwork, used by both bottles, from the spray photos.

Gold looks polished because materials marked `studio` in these three bottles reflect their own set of softboxes, defined in `src/lib/gold-studio.ts`. Make a panel brighter there for more shine, or lift the dark cards for lighter gold.

## Wall and shelves

The page background is the `store-wall` class in `src/index.css` (the `--page-bg` variable): the soft grey-green backdrop of the sphere video, lighter at the left and deeper at the right, so the sphere sits on it without a seam. Every screen uses it; the footer has its own plain light colour. The shelves are `floating-shelf.tsx`.

## Bag

The bag button opens `cart-view.tsx`, which lists each item with `product-card-1.tsx`. Ticked items count toward the total, and items without a price are listed separately. The bag is kept only while the page is open, and there is no checkout yet.

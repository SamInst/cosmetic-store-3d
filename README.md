# cosmetic-store-3d

**3D Product Store**: a cosmetics and perfume storefront with products shown as 3D models on a shelf. Each product page has free 3D viewing (drag, zoom, preset views), a slow rotation that pauses on interaction and resumes afterwards, and a hover lift.

Built with React, TypeScript, Vite, Tailwind CSS, shadcn, Motion and three.js. The interface is in Brazilian Portuguese.

## Run

```bash
npm install
npm run dev
```

The text under the shelves is in `src/components/store-footer.tsx`; its layout is `src/components/ui/wordmark-footer.tsx`.

The bag's buy button takes **no payment** and sends no order. It shows a ticket marked as a demo (`src/components/ui/payment-ticket.tsx`) and removes the bought items from the bag. Keep that notice until real payments exist.

## Products

The catalogue is in `src/data/products.ts`. Only the Sceptre perfume and the Isabelle La Belle spray have ingredient lists. The others are still missing, as are most directions for use, the foundation's shade and volume. The prices of the Sceptre and both Al Noble Wazeer products are made-up placeholders: replace them before selling. The spray's details come from its label. The Sceptre's ingredient list and both perfumes' scent notes come from online listings, which do not all agree. Check the product claims against the packaging before publishing the store.

The star ratings and review counts are **not real**: they are samples to show the layout. They appear only on the local preview (`npm run dev`), where the reviews page says they are examples; the built site (`npm run build`) has no stars or reviews for them. When you have real ones, replace each `sampleRating(...)` in `src/data/products.ts` with real `rating`, `reviews` and `testimonials` (`name`, `text`, `rating`; the cards that open when the rating is clicked), or delete the line to hide the stars.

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

The wall is the `store-wall` class in `src/index.css`, using a seamless plaster tile drawn by `node scripts/wall/build.mjs` (change its colour or texture there). The shelves are `floating-shelf.tsx`.

## Bag

The bag button opens `cart-view.tsx`, which lists each item with `product-card-1.tsx`. Ticked items count toward the total, and items without a price are listed separately. The bag is kept only while the page is open, and there is no checkout yet.

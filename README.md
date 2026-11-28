# cosmetic-store-3d

**3D Product Store**: a cosmetics and perfume storefront with products shown as 3D models on a shelf. Each product page has free 3D viewing (drag, zoom, preset views), a slow rotation that pauses on interaction and resumes afterwards, and a hover lift.

Built with React, TypeScript, Vite, Tailwind CSS, shadcn, Motion and three.js. The interface is in Brazilian Portuguese.

## Run

```bash
npm install
npm run dev
```

## Products

The catalogue is in `src/data/products.ts`. Ingredient lists and directions for use are still missing, as are the foundation's shade and volume and the Sceptre perfume's price. The perfume's scent notes come from online listings, which do not all agree. Check the product claims against the packaging before publishing the store.

The web models are in `public/models`. To compress a new `.glb`:

```bash
npx @gltf-transform/cli optimize input.glb public/models/output.glb --compress meshopt --texture-compress webp --texture-size 2048 --simplify true --simplify-ratio 0.08 --simplify-error 0.001
```

The Sceptre bottle is not a scan: `scripts/sceptre/build.mjs` draws it from measurements taken off photos of the real one. Change the shape or colours there, then run `node scripts/sceptre/build.mjs`. Its gold artwork is in `scripts/sceptre/art`, traced by `trace-art.mjs` from the product photos and the maker’s logo.

## Credits

The shelf component was designed and built by [Aakash Mehra](https://aakashmehra.com/ref/productshelf), and adapted here for 3D products.

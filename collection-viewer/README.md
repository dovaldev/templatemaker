# Collection paper preview

Build from the project root with `npm ci` and `node collection-viewer/build.mjs`.
The build replaces the output folder. Keep reviewed swatches in separate storage.
Prepare one metadata-free WebP strip per eligible collection outside the repository.
Name each strip `<post ID>.webp`. Use a single row of 2–18 square crops,
144–768 px per side, up to 2 MB per strip. Prefer 384–768 px from an
authorized high-resolution source. Check the paper selection, crop and post
mapping. Assume anyone can copy the reduced previews. Never package originals,
private file URLs or personal data.

Run this after building, substituting your own source folder and plugin URL.

```sh
php collection-viewer/package.php /path/to/strips https://example.org/wp-content/plugins/scrapbujo-pliega
```

Install the resulting `dist-collection/scrapbujo-pliega` folder as a WordPress plugin.
On single published collection pages it prepends a lazy-loaded viewer when a
matching preview exists. Remove the corresponding HTML when retiring a collection.
No artwork is included in this repository. Paper rights are separate from MIT and CC0.

The sandboxed frame uses one static script hosted on the WordPress site.
It receives the strip inline. Selection and rendering stay in memory.
The embedding site still handles page, preview and script requests.
Pattern size is illustrative. The viewer uses default dimensions and 0.3 mm stock.

Run `npm run build` and `npx vite preview --port 4173 --strictPort`, then
`node collection-viewer/check.mjs` with Chrome installed. The synthetic
fixture allows local network access in the test browser for the loopback
script. To test a deployed page with normal browser settings, pass a collection
URL and the editor root URL (with trailing slash) as positional arguments.

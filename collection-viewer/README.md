# Collection paper preview

Build from the project root with `npm ci` and `node collection-viewer/build.mjs`.
The build replaces the output folder. Keep reviewed swatches in separate storage.
Install the resulting `dist-collection/scrapbujo-pliega` folder as a WordPress plugin.
On single published collection pages it prepends a viewer to the main post content
when a matching swatch sheet exists.

After building, put one metadata-free WebP strip per eligible collection in
`swatches/<post ID>.webp` inside the plugin. Use a single row of 2–18 square
144 px crops from authorized public thumbnails, up to 160000 bytes per strip.
Review the crops and post mapping before deployment. Assume every strip is
public and can be copied. Never package originals, private file URLs or
personal data. Remove the strip when retiring a collection. No artwork is
included in this repository. Paper rights are separate from MIT and CC0.

The sandboxed frame uses one static script hosted on the WordPress site.
It receives the strip inline. Selection and rendering stay in memory.
The embedding site still handles normal page and script requests.
Pattern size is illustrative. The viewer uses default dimensions and 0.3 mm stock.

Run `npm run build` and `npx vite preview --port 4173 --strictPort`, then
`node collection-viewer/check.mjs` with Chrome installed. The synthetic
fixture allows local network access in the test browser for the loopback
script. To test a deployed page with normal browser settings, pass a collection
URL and the editor root URL (with trailing slash) as positional arguments.

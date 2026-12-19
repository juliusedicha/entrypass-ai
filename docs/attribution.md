# Third-party materials

The [MIT licence](../LICENSE) covers original EntryPass AI source code only. Artwork and third-party materials retain their separate terms.

- The [artwork manifest](../public/photos/sources.txt) covers 13 locally served illustrations created from text with OpenAI image generation. See the [clearance table](assets.md) for provenance and the excluded historical photographs. No exclusive rights or general licence for artwork are asserted.
- Plus Jakarta Sans is a locally hosted Latin variable WOFF2 from Fontsource. Preserve the [SIL OFL 1.1 and copyright notice](../public/font-license.txt) with the font.
- TensorPass AI Connect, React bindings and design package carry Apache-2.0 and TensorPass NOTICE files. Retain the licence and applicable notices and identify any changes to upstream works. The SDK source has not been edited.
- React, React DOM, Next.js and Zod use MIT. Lucide and qrcode.react carry ISC notices and additional bundled notices. Retain the included copyright and permission notices.
- [Runtime notices](../public/third-party-notices.txt) collect licence and NOTICE texts available in installed runtime packages. The [lockfile inventory](dependency-licences.tsv) includes optional platforms and development dependencies. Refresh both after dependency changes.
- This source repository does not vendor node_modules, build outputs or native binaries. Check the host’s resolved dependencies before redistributing compiled artifacts. In particular, bundled libvips and its libraries have separate LGPL and other obligations. Consult the [sharp-libvips distribution](https://github.com/lovell/sharp-libvips) and preserve applicable notices and source access when redistributing binaries. Build tooling also includes caniuse-lite data under CC BY 4.0. Keep upstream attribution if distributing the data.

The app icon is local SVG markup. Screenshots in this repository are captures of the application. Private design references, active wallet sessions and real reservation data are excluded.

# Original UI icons — v01

New geometric paths authored for Orvalis Asset Studio on 2026-11-29. No external
icon paths or font outlines are inputs. Apache-2.0, under the project LICENSE.
Names, code points, canvas sizes and advance widths retain layout compatibility;
they do not import legacy drawing geometry.

Sources: designs.js and manifest.json. Rebuild with npm run build:icons.
The 37 raster roles produce 74 normal/retina files. The 18 font roles retain
the existing markup API. Retired asset digests and retrieval commit are recorded
in retired-assets.json. Historical credits remain preserved.

Build-only dependencies pinned in package-lock.json: @resvg/resvg-js 2.6.2
(MPL-2.0), svg2ttf 6.1.0, ttf2woff 3.0.0 and svgpath 2.6.0 (MIT).
The tools themselves are not copied into dest/prod. Polygon coordinates use ten
decimal places to avoid CPU-dependent last-bit trigonometric serialization.
PNG/font output stayed byte-identical after this normalization.

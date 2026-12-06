# Third-party attribution audit

Piskel copyright 2017 Julian Descottes, Apache-2.0 (LICENSE preserved; original README content retained below a fork notice).
This inventory does not replace original license texts or constitute release approval.

| Component | Evidence in imported source | Status |
|---|---|---|
| jQuery 3.7.1 | src/js/lib/jquery-3.7.1.js; licenses/jquery-MIT.txt | Updated from pinned npm source, MIT |
| jQuery UI 1.14.2 custom Sortable | src/js/lib/jquery-ui-1.14.2.custom.js; licenses/jquery-ui-MIT.txt | Updated from pinned npm modules, MIT |
| pubsub | src/js/lib/pubsub.js header, MIT/GPL | Preserved; MIT option recorded |
| Bootstrap | src/js/lib/bootstrap/bootstrap.js header, Apache-2.0 | Preserved |
| Spectrum 1.1.2 | src/js/lib/spectrum/spectrum.js header, MIT | Preserved |
| JSZip and embedded zlib.js | src/js/lib/jszip/jszip.min.js header, MIT/GPLv3 and MIT | Preserved; MIT option recorded |
| gif.js and gif.worker.js | src/js/lib/gif/, upstream README credits | MIT text recovered from gif.js v0.1.6 README; see licenses/gif.js-MIT.txt and embedded notices |
| Modified SuperGif/libgif | src/js/lib/gif/libgif.js, upstream README credits | MIT text recovered from upstream commit 8f57a8d (2011); see licenses/libgif-MIT.txt |
| canvas-toBlob | upstream README credits | Not present in current src; historical README credit preserved |
| Legacy Noun Project icons | misc/icons/noun-project/*/license.txt and README | Historical references only; replaced in product |

- Sheep by Unrecognized MJ from The Noun Project.
- Undo by Kyle Levi Fox from The Noun Project.
- Folder by Simple Icons from The Noun Project (upstream README).

The icon license files specify Creative Commons Attribution without a version;
the original downloads have been retained and are also included under licenses/.
The original source pages confirm [Undo #10033 by Kyle Levi Fox](https://thenounproject.com/icon/undo-10033/)
and [Sheep #8389 by Unrecognized MJ](https://thenounproject.com/icon/sheep-8389/).
[Current Noun Project creator terms](https://thenounproject.com/legal/creator-terms/icons/)
identify the attribution option as CC BY 3.0. This does not by itself prove the
historical version of each downloaded grant. The Folder by Simple Icons asset
still lacks an exact original source ID. These historical assets are not used in the current UI.
No paid-license exemption is assumed.

The updated lockfile license inventory is in
.planning/phases/00-foundation/evidence/remediation/dependency-licenses.json. It records
package declarations, not independent license verification. npm audit does not
cover vendored browser libraries. The updated npm audit reports zero known vulnerabilities in the npm tree.
Retire.js also reports no known findings among detected libraries after the
jQuery updates. Neither scan is an exhaustive security clearance. Historical icon provenance gaps remain recorded; no permission is inferred for reusing those archived assets. The build now includes LICENSE,
this notice, and licenses/ alongside the packaged JavaScript, including the
Anthony Dekker notice for the NeuQuant code embedded in the GIF worker.

Provenance: gif.js tag v0.1.6 resolves to
fe18289fa675333d36ba4cd9f86a56ffc20c3c5a; its README grants MIT copyright
2013 Johan Nordberg. Piskel's gif.js files are modified derivatives (worker
embedding and color handling), not claimed to be identical copies. The libgif
MIT license commit 8f57a8d0ebf6f815b42faa6291a5ea3f98698fb7 predates Piskel's
initial 2014-04-12 import (a59bfcab). Full evidence is recorded in
.planning/phases/00-foundation/evidence/remediation/license-provenance.txt.


## Original Orvalis UI icons (2026-11-29)

The current UI uses 37 original raster roles (74 normal/retina PNGs) and 18
original font glyphs. Editable geometry and the generation manifest are in
assets-src/ui-original/v01/, licensed under the project Apache-2.0 LICENSE.
No third-party paths or font outlines are generation inputs. Existing names,
code points, dimensions and advances are retained for compatibility.

Legacy PNGs remain retrievable from Git history; legacy fonts are retained in
misc/icons/retired-fonts/ for historical reference, outside dest/prod. Original
credits and license notices are preserved and do not grant a new license to
those archived files. npm run check:original-ui rejects known retired file
hashes and old font filenames in the product build. This replacement does not
constitute release approval.


The original-icon generation tools are development dependencies only:
@resvg/resvg-js 2.6.2 declares MPL-2.0; svg2ttf 6.1.0, ttf2woff 3.0.0 and
svgpath 2.6.0 declare MIT. Their package sources/license files remain available
through the pinned lockfile dependencies; the tools are not copied into the
product build. Current lockfile declarations are recorded in
.planning/phases/00-foundation/evidence/original-icons/dependency-licenses.json.

### Tiny Town pilot collection

Contains 27 unmodified 16×16 PNG tiles from **Kenney — Tiny Town 1.1**,
dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
[Creator's pack page](https://kenney.nl/assets/tiny-town) ·
[Creator's OpenGameArt release](https://opengameart.org/content/tiny-town) ·
[Included license notice](licenses/kenney-tiny-town-CC0.txt).
The optional credit is “Kenney”. These assets are not part of the editor UI
art or the official Orvalis game assets.

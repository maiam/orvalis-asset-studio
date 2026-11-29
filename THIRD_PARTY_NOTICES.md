# Third-party attribution audit

Piskel copyright 2017 Julian Descottes, Apache-2.0 (LICENSE and README.md preserved).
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
| Noun Project icons | misc/icons/noun-project/*/license.txt and README | Attribution required; preserved below |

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
still lacks an exact original source ID; confirm it before release.
No paid-license exemption is assumed.

The updated lockfile license inventory is in
.planning/phases/00-foundation/evidence/remediation/dependency-licenses.json. It records
package declarations, not independent license verification. npm audit does not
cover vendored browser libraries. The updated npm audit reports zero known vulnerabilities in the npm tree.
Retire.js also reports no known findings among detected libraries after the
jQuery updates. Neither scan is an exhaustive security clearance. Remaining icon
provenance gaps still block release approval. The build now includes LICENSE,
this notice, and licenses/ alongside the packaged JavaScript, including the
Anthony Dekker notice for the NeuQuant code embedded in the GIF worker.

Provenance: gif.js tag v0.1.6 resolves to
fe18289fa675333d36ba4cd9f86a56ffc20c3c5a; its README grants MIT copyright
2013 Johan Nordberg. Piskel's gif.js files are modified derivatives (worker
embedding and color handling), not claimed to be identical copies. The libgif
MIT license commit 8f57a8d0ebf6f815b42faa6291a5ea3f98698fb7 predates Piskel's
initial 2014-04-12 import (a59bfcab). Full evidence is recorded in
.planning/phases/00-foundation/evidence/remediation/license-provenance.txt.

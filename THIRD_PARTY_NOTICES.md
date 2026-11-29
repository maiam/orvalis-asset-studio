# Third-party attribution audit

Piskel copyright 2017 Julian Descottes, Apache-2.0 (LICENSE and README.md preserved).
This inventory does not replace original license texts or constitute release approval.

| Component | Evidence in imported source | Status |
|---|---|---|
| jQuery 1.8.0 | src/js/lib/jquery-1.8.0.js header, MIT | Preserved |
| jQuery UI 1.10.3 | src/js/lib/jquery-ui-1.10.3.custom.js header, MIT | Preserved |
| pubsub | src/js/lib/pubsub.js header, MIT/GPL | Preserved; MIT option recorded |
| Bootstrap | src/js/lib/bootstrap/bootstrap.js header, Apache-2.0 | Preserved |
| Spectrum 1.1.2 | src/js/lib/spectrum/spectrum.js header, MIT | Preserved |
| JSZip and embedded zlib.js | src/js/lib/jszip/jszip.min.js header, MIT/GPLv3 and MIT | Preserved; MIT option recorded |
| gif.js and gif.worker.js | src/js/lib/gif/, upstream README credits | Full license text/provenance needs confirmation before distribution |
| Modified SuperGif/libgif | src/js/lib/gif/libgif.js, upstream README credits | Full license text/provenance needs confirmation before distribution |
| canvas-toBlob | upstream README credits | Check historical provenance and whether still included before distribution |
| Noun Project icons | misc/icons/noun-project/*/license.txt and README | Attribution required; preserved below |

- Sheep by Unrecognized MJ from The Noun Project.
- Undo by Kyle Levi Fox from The Noun Project.
- Folder by Simple Icons from The Noun Project (upstream README).

The icon license files specify Creative Commons Attribution without a version;
confirm exact terms before distribution. No paid-license exemption is assumed.

The lockfile license inventory is in
.planning/phases/00-foundation/evidence/dependency-licenses.json. It records
package declarations, not independent license verification. npm audit does not
cover vendored browser libraries. Open license gaps and vulnerabilities block
release approval, while preserving the selected baseline for comparison.

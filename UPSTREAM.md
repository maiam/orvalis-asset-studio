# Upstream provenance

Orvalis Asset Studio derives from Piskel by Julian Descottes, Vincent Renaudin and contributors.

- Source: https://github.com/piskelapp/piskel.git
- Baseline: `13ada0e22d71712cd5b06586c9a13a48a389689e`
- Import date: 2026-11-29
- License: Apache-2.0; see the unchanged LICENSE and upstream README.md.
- The baseline has 2,090 reachable commits. The import merges unrelated histories,
  retaining all eight original Orvalis documentation commits without rewriting either history.
- Upstream tags remain local provenance references; they are not Orvalis releases.

Changes from the baseline: GSD documentation, publication safeguards, test exit status
handling and CI targeting main. See .planning/phases/00-foundation/VERIFICATION.md.
No upstream NOTICE file exists at this baseline. Third-party notices remain in their
original source locations; see THIRD_PARTY_NOTICES.md for the audit and open gaps.

Foundation remediation updates build tools and jQuery/UI, adds an independently
checked local PNG compositor, ships third-party license texts and preserves
legacy UI behavior. The imported baseline remains unchanged in history; see
.planning/phases/00-foundation/REMEDIATION.md for changes, checks and open provenance.

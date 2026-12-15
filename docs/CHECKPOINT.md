# Frame engine checkpoint

Base: e17513e7. Branch: feature/original-frame-integration. Source asset commit: bef8bc16af43a3af38a250b41f31ad14f4b3afec.

Completed: inspected 22 source JSON files, 49 slots with nonempty clip paths and positive bounds. All asset rights unverified; no private artwork or source geometry copied. Added standalone public/frame-geometry.mjs (c9d9df3), frame-geometry.test.mjs (5b3e70d), npm test wiring (68d93e7). No UI changes.

Tests: authored, not executed; local clone failed DNS resolution. Browser Path2D and real asset rendering not verified. Existing server does not serve .mjs; integration must add MIME support or bundle module. Resolve latest checkpoint commit with git rev-parse HEAD.

Pending: run npm test, verify actual geometry in private environment, rights-cleared selective export, recover six-page Work source, integrate UI, browser tests and staging. Five photos retained in tray with four slots; six uses F22. No production deploy or main merge.

## CI update
Added .mjs MIME support (3721962), HTTP module and isolation assertions (a3b9d15), Node 22 standard Ubuntu CI with read-only permissions and five-minute timeout (67c4f38). No UI changes. GitHub returned no push workflow runs for 67c4f38 at inspection; test execution remains unverified. Next inspect Actions run, fix failures if any, then continue standalone engines. No paid services or deployment. Latest checkpoint SHA: resolve branch HEAD.

## Verified CI result (supersedes pending status above)
Run 49525384548, job 152475472042, tested 67c4f3895b3ef6b6ee928b8d5f87cceea39e496f. Logs inspected: Node 22.23.5, npm test, 5 passed, 0 failed, 0 skipped. Renderer test uses mocked canvas/Path2D; actual browser and private artwork still pending. Runner warns checkout/setup-node v4 target deprecated Node 20; upgrade actions in future maintenance. Documentation-only follow-up commits not yet verified. Next standalone sticker or capture engine. No UI, main, deployment changes.

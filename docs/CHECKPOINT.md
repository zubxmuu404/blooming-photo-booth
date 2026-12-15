# Frame engine checkpoint

Base: e17513e7. Branch: feature/original-frame-integration. Source asset commit: bef8bc16af43a3af38a250b41f31ad14f4b3afec.

Completed: inspected 22 source JSON files, 49 slots with nonempty clip paths and positive bounds. All asset rights unverified; no private artwork or source geometry copied. Added standalone public/frame-geometry.mjs (c9d9df3), frame-geometry.test.mjs (5b3e70d), npm test wiring (68d93e7). No UI changes.

Tests: authored, not executed; local clone failed DNS resolution. Browser Path2D and real asset rendering not verified. Existing server does not serve .mjs; integration must add MIME support or bundle module. Resolve latest checkpoint commit with git rev-parse HEAD.

Pending: run npm test, verify actual geometry in private environment, rights-cleared selective export, recover six-page Work source, integrate UI, browser tests and staging. Five photos retained in tray with four slots; six uses F22. No production deploy or main merge.

## CI update
Added .mjs MIME support (3721962), HTTP module and isolation assertions (a3b9d15), Node 22 standard Ubuntu CI with read-only permissions and five-minute timeout (67c4f38). No UI changes. GitHub returned no push workflow runs for 67c4f38 at inspection; test execution remains unverified. Next inspect Actions run, fix failures if any, then continue standalone engines. No paid services or deployment. Latest checkpoint SHA: resolve branch HEAD.

## Verified CI result (supersedes pending status above)
Run 49525384548, job 152475472042, tested 67c4f3895b3ef6b6ee928b8d5f87cceea39e496f. Logs inspected: Node 22.23.5, npm test, 5 passed, 0 failed, 0 skipped. Renderer test uses mocked canvas/Path2D; actual browser and private artwork still pending. Runner warns checkout/setup-node v4 target deprecated Node 20; upgrade actions in future maintenance. Documentation-only follow-up commits not yet verified. Next standalone sticker or capture engine. No UI, main, deployment changes.

## Standalone sticker engine
Added public/sticker-transform.mjs (6c9e70e), sticker-transform.test.mjs (2ea867d), npm test wiring (7ffde08). Independent instances, selection, deletion, normalized center/width, aspect-preserving resize, rotation in radians, shared drawStickers renderer, pointer capture and touch-action cleanup. UI must provide hit testing, handles and redraw; no UI changes. CI run 49525657997 job 152476392021 tested 7ffde0863fa5c2ffbd2969a4fa9e84ba891be5e9: logs inspected, 8 passed, 0 failed, 0 skipped. Pointer and canvas tests use mocks, not real browser/device; export parity requires same aspect ratio and renderer in integration. Single pointer gestures only. Next flexible capture engine or selective export. No main merge, deployment or private assets copied. Resolve latest checkpoint SHA from branch HEAD.

## Standalone flexible capture
Added public/photo-capture.mjs (82359a8), photo-capture.test.mjs (d62be83), test wiring (296ae48). Session holds 0–6 active original payload references in memory; continue requires at least one. Gallery batches reject overflow or null atomically; retake replaces selected payload with stable ID; delete intentionally removes selected entry. Frame handoff uses existing eligibleFrames/createPlacement, retaining five entries for four slots and F22 for six. UI must supply camera permission, actual capture, image decoding/type validation, file picker and rendering of original payloads. No persistent storage or upload; no undo archive for retake/delete. CI run 49526612335 job 152479694276 tested 296ae4807b5668d0e5874c5fc107e4960e6bd234: logs inspected, 12 passed, 0 failed, 0 skipped. Browser/device integration pending. No UI, main, paid services, private assets or deployment changes. Next selective asset export and browser QA; recover Work UI before integration. Resolve latest checkpoint SHA from branch HEAD.

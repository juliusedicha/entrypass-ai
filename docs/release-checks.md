# Phase 7 verification record

These are local checks of a demonstration build. No live URL, public repository or authenticated provider session was created.

## Results

- ESLint, strict TypeScript and Next.js production compilation with Webpack passed. The build includes seven application routes. Invalid paths, unknown event IDs, malformed reservation quantities and invalid ticket filters returned HTTP 404 in Chrome. Moving the root loading boundary to Discovery and Concierge corrected streamed HTTP 200 responses for invalid dynamic URLs.
- The Node suite passed 50 tests, including all 48 prior checks. Newly covered cases include conflicting UUIDs, invalid status/timestamp pairs and malformed persisted records. SDK replays use scripted model tool choices. They do not measure live tool counts.
- Chrome with Playwright exercised the wallet picker without authorising a provider, navigation, draft transfer, combined filters, sorting, list/grid modes, empty states, About and event links. It checked navigation bounds and horizontal overflow at 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. No unexpected console errors or non-aborted network failures were reported by the main navigation suite.
- A nonpersistent macOS WKWebView verified the main landmark, five navigation links and document width for seven routes at all eight widths. This is a system WebKit smoke test, not a Safari wallet flow. The slow Playwright WebKit download was stopped.
- An isolated Chrome context exercised free and paid reservations, two concurrent tabs, extra confirmation for a separate booking, cancellation after reload, decline, interruption before confirmation, disabled storage, malformed rows, keyboard dismissal and confirmed clearing. Two rendered QR codes decoded to separate opaque IDs. Print media CSS displayed the active record. Physical printing was not tested.
- The comparison and budget screenshots used the actual local tools and result component in a temporary development route. Its label identifies scripted input. The quote action led to a quantity of two in the application form. The temporary route is excluded from the release. The project owner reported seven successful authenticated Phase 6 scenarios. Phase 7 did not independently repeat those sessions.
- The npm registry audit reported zero known vulnerabilities. This is a package advisory snapshot. It cannot guarantee application security.

## Accessibility and performance

axe-core scanned seven initial route states at 390 and 1440 pixels with WCAG A/AA tags through 2.2. It reported zero automated violations. Keyboard checks included opening the wallet picker, Escape and focus restoration in the native clear dialog. No full screen-reader or WCAG conformance audit was conducted. Decorative catalogue imagery uses empty alt text alongside the event name. Ticket codes have event and sequence labels plus a visible text reference.

Measurements below use the Chrome Resource Timing decoded body sizes of script URLs and Navigation Timing DOMContentLoaded end, before axe injection. They include fetched chunks, may include prefetching and are not compressed transfer sizes. Each row is a single observation per build, on localhost with sequential navigation and no throttling.

| Route | Before JS bytes | Final JS bytes | Before DOM ms | Final DOM ms |
| --- | ---: | ---: | ---: | ---: |
| Home | 959316 | 960308 | 323 | 1810 |
| Discovery | 959316 | 960308 | 213 | 364 |
| Concierge | 959316 | 960308 | 116 | 107 |
| Event details | 959316 | 960308 | 452 | 122 |
| About | 959316 | 960308 | 104 | 60 |
| Reservation | 969985 | 971828 | 3181 | 105 |
| Empty tickets | 987202 | 977938 | 245 | 249 |

Lazy QR loading reduced empty-ticket script bytes by 9,264. Shared script bytes rose by 992. Earlier and final home timing varied substantially. The slower final home observation warrants a repeat on a representative host. These samples establish neither a general speedup nor a Lighthouse score. Keep the shared SDK provider mounted to preserve authorisation and conversation behaviour.

## Release gates

1. Recheck the [manual scenarios](acceptance.md) with a supported wallet and a private HTTPS preview. Verify provider popup behaviour with the configured CSP.
2. Confirm image provenance, permissions for any recognisable subjects and deployment-specific notices. Decide the project licence separately.
3. Review with real mobile devices, assistive technology and production performance traces. Keep all use demonstrational. Real commerce would require a separately designed server, account model, revocation and payment workflow.

## Reproducing the tool screenshots

The optional local harness lives in `tests/fixtures.tsx`. In a disposable local checkout only, re-export its default component from a temporary `app/qa-preview/page.tsx`, start development on localhost port 3147 and run `node tests/capture-tools.mjs`. This renders the application component with scripted arguments and no provider. Do not include this route in a deployment. Discard the temporary checkout after collecting screenshots to avoid stale Next.js route types. The normal application and tests do not require the harness.

During QA an ambiguous fixture import and stale generated type file caused an initial capture timeout and build failure. The fixture filename was separated from the runner and the generated preview type was removed. A Playwright context error in the invalid-route test was also fixed before the final run. The development fixture emitted a Next image preload advisory for a budget card. Only the large detail image is preloaded to avoid eager loading every possible result.

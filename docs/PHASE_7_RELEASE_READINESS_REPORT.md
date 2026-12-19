# EntryPass AI — Phase 7 release-readiness report

19 December 2026 · Developer Julius Edicha · Independent demonstration project

**Verdict — CONDITIONALLY READY FOR PHASE 8**

The local demonstration passed its engineering checks. Before public release, approve the source licence, resolve photo provenance and rights, and repeat authenticated acceptance on the intended HTTPS origin. No public deployment, GitHub push or Phase 8 work was performed.

## 1. Verification summary

| Verification area | Status | Evidence | Remaining issues |
|---|---|---|---|
| Automated testing | PASS | 50/50 tests, lint and types passed | Live provider behaviour is outside this count |
| Security and privacy | PARTIAL | Validated local writes, consent, audit and scoped deletion | Shared browser storage, limited CSP and pattern-based secret scan |
| Performance | PARTIAL | Empty-ticket JS fell 9,264 bytes | Home timing regressed in one sample. No Lighthouse run |
| Accessibility | PARTIAL | Zero axe findings in 14 route/width scans, keyboard checks passed | Screen readers and complete WCAG 2.2 AA review outstanding |
| Responsive design | PASS | Seven routes at eight widths in Chrome and system WebKit | Real-device testing outstanding |
| TensorPass integration | PARTIAL | Official SDK, 16 read-only tools, picker and scripted checks | No independent Phase 7 authenticated run |
| Reservation workflow | PASS | Consent, concurrent submissions, reload, cancellation, QR decoding and clearing passed | Demo only. Physical printing untested |
| Git repository | PASS | Independent local baseline, 80 tracked files, no remote | Report intentionally untracked |
| Documentation | PASS | README, architecture, acceptance, evidence and notices present | No deployed-origin runbook verified |
| Licence and assets | PARTIAL | Dependency inventory, font licence and 13 photo URLs | Project licence and individual photo clearance pending |
| Production build | PASS | Next.js Webpack build and local production checks passed | Default Turbopack build unverified for this baseline |
| Vercel deployment readiness | PARTIAL | Compatible framework and runtime available | No hosted build, origin or cost validation |

## 2. Test evidence

The reporting pass reran ESLint, TypeScript and the Node suite. The production build, browser, accessibility and npm audit results come from the completed Phase 7 checks on the same application code. See `docs/release-checks.md`.

- **Previous 48. Current 50. Passed 50, failed 0, skipped 0, cancelled 0, todo 0.** Browser suites are separate.
- Two new tests in `lib/reservations.test.ts` verify isolation of damaged rows and colliding QR IDs, then stored status, timestamps and opaque UUID validation.
- `npm run lint` passed for app and lib. `npm run typecheck` passed with strict TypeScript. `npm run build -- --webpack` passed.
- `tests/ui.mjs` passed navigation, wallet picker, hero draft transfer, combined filters, sorting, grid/list, empty states, details, About and invalid URLs. Five invalid URLs returned HTTP 404 after narrowing the loading boundary.
- `tests/tickets.mjs` passed paid and free flows, decline, interruption before submission, double-clicks, two tabs, deliberate second bookings, persistence, QR, print CSS, cancellation, disabled storage, damaged rows and clearing.
- Earlier verification encountered a screenshot import collision, stale generated route types and an invalid Playwright context call. All were corrected before the successful reruns. A temporary development fixture emitted an image preload advisory. The final navigation suite reported no unexpected console errors or non-aborted request failures. It did not certify a warning-free authenticated session.

## 3. Security, privacy and outstanding Phase 6 work

| Control | Verified implementation |
|---|---|
| Authorisation | Review, approval checkbox and separate confirmation button. Cancellation has its own approval and confirmation. No model-callable write tool |
| Validation | Strict Zod schemas, catalogue event IDs, 1–20 whole tickets, attendee checks and catalogue-derived NGN amounts. Invalid URL quantities and ticket filters return 404 |
| Idempotency | Reviewed UUID, in-flight UI lock, serialised IndexedDB read-write transaction and extra approval for a matching attendee/event. Cancelled intents cannot be reused |
| Persistence | Success follows commit. Records validate prices, timestamps, status and distinct UUIDv4 values. Malformed or colliding rows are hidden. Valid tickets remain readable and new bookings are blocked while integrity is uncertain |
| Recovery | My Tickets offers a confirmation dialog to clear all demo reservations, including damaged records. Escape restores focus. Only the reservation store is cleared. Disabled browser storage must be restored first |
| QR and print | Two codes decoded to distinct opaque ticket UUIDs. No name, wallet secret or payment data in the payload. Cancelled codes disappear. Printed copies cannot be revoked |
| Privacy | Only the attendee name is retained with booking data. Email and phone remain in the form. AI tools return public quotes or navigation, never private records. Chat text goes to the connected provider |
| Hardening | No framework signature, nosniff, no-referrer, anti-framing and CSP restrictions on base URLs, objects and form destinations. Script and network sources remain unrestricted |
| Dependency and secret review | npm audit reported zero known vulnerabilities. Tracked paths, text patterns, lockfile origins and publication assets were inspected. No credentials identified. No dedicated secret scanner ran |

The identified Phase 6 gaps are covered for demonstration use. Browser profiles provide no account isolation. Same-origin scripts and anyone using that profile may access or alter records. Clearing is irreversible. A transaction already submitted can finish after navigation. Check My Tickets before retrying. No physical print, device-level recovery, mid-commit crash or exhaustive assistive-technology test was performed. The original truncated text cannot establish any further requirements.

## 4. Performance, accessibility and responsive behaviour

Chrome Resource Timing measured decoded JavaScript resource bytes. Navigation Timing measured DOMContentLoaded end in milliseconds. These are single local observations before axe injection, with sequential navigation and possible prefetching. They are neither compressed bundle sizes nor field benchmarks.

| Route | JS bytes before → final | DOM ms before → final |
|---|---:|---:|
| Home | 959,316 → 960,308 | 323 → 1,810 |
| Discovery | 959,316 → 960,308 | 213 → 364 |
| Concierge | 959,316 → 960,308 | 116 → 107 |
| Event details | 959,316 → 960,308 | 452 → 122 |
| About | 959,316 → 960,308 | 104 → 60 |
| Reservation | 969,985 → 971,828 | 3,181 → 105 |
| Empty tickets | 987,202 → 977,938 | 245 → 249 |

Lazy QR loading reduced empty-ticket JS. Shared JS rose 992 bytes. Repeat cold and warm home measurements on representative hosting before drawing conclusions. No Lighthouse or Core Web Vitals scores were collected.

Catalogue photography uses Next Image, responsive sizes and detail-image preload. Hero photography remains a local CSS background. Local Plus Jakarta Sans WOFF2 uses preload and swap. Decorative images have adjacent event text. QR codes have descriptive labels.

Chrome exercised all seven routes at **320, 375, 390, 430, 768, 1024, 1440 and 1920 px**. Navigation bounds and horizontal overflow checks passed. A nonpersistent macOS WKWebView passed route, navigation and width smoke checks at the same sizes. The slow Playwright WebKit download was stopped. Full Safari, Firefox and physical devices were not tested.

axe-core 4.14.1 found zero automated violations on seven initial routes at 390 and 1440 px using WCAG A/AA tags through 2.2. Keyboard checks covered the wallet picker, clear dialog, Escape and focus return. Focus styling, reduced motion, labels and status messages are present. Full keyboard traversal, all dynamic states and screen-reader use remain unverified.

## 5. TensorPass AI Connect

Installed `@tensorpass/aiconnect` and `@tensorpass/aiconnect-react` are both **0.1.24**. The shared provider and AiChatInline retain SDK-managed connection, streaming, stop, reset and approval behaviour. The active ToolSource returned **16 tools**, all annotated read-only.

| Tool | Responsibility |
|---|---|
| `list_events` | Entire catalogue |
| `free_events` | Free nationwide events |
| `city_events` | Single city |
| `category_events` | Single category |
| `date_events` | Exact ISO day |
| `city_category_price` | City, category and inclusive price ceiling |
| `search_events` | Combined optional filters |
| `get_event_details` | Catalogue details by ID |
| `recommend_events` | Rank matching candidates |
| `cheapest_events` | Lowest-price ties within supplied IDs |
| `compare_events` | Ordered comparison and price difference |
| `plan_event_budget` | Maximise attendance within a total |
| `plan_filtered_budget` | Budget plan with extra constraints |
| `prepare_reservation` | Validated quote and review link |
| `list_reservations` | Private My Tickets navigation |
| `get_reservation` | Event-specific ticket navigation |

The renderer checks current-turn arguments, canonical event rows and plan arithmetic. Recovery catalogues are separate from matches. Inconclusive results can offer verification. Duplicate searches share work within an SDK run. The ₦20,000 plan selects six tickets for ₦16,500, leaving ₦3,500.

The SDK cannot establish which call supports each sentence of provider prose. Unrequested filters, repeated calls, wrong counts and incorrect previous IDs remain possible. Scripted replays verify predetermined tool choices, not live routing. The owner reported seven successful authenticated Phase 6 scenarios. Phase 7 verified the picker and local tool flows without independently authenticating. Current wallet authorisation was left untouched and is not asserted.

## 6. Repository and documentation

- Project root, independent Git repository, branch `main`, 80 tracked files, no remotes.
- Commit `7357e6bda80888fba9d29d1e48c80a1e09cda787` — Establish EntryPass AI demonstration baseline with verified ticket recovery, accessibility checks and release documentation.
- Clean before report delivery. The sole expected change is untracked `docs/PHASE_7_RELEASE_READINESS_REPORT.md`. No commit was made for this report.
- Tracked `.gitignore` excludes dependencies, build caches, environment files, credentials, profiles, local data, logs and design references. No tracked ignored files were found. Localhost references are confined to testing and instructions. No work was performed in the Flutter or separate TensorPass repositories.
- The baseline is technically prepared for GitHub. Hold public publication for the release gates below.

All paths are relative to the repository root.

| Path | Contents and completeness |
|---|---|
| `README.md` | Overview, Julius Edicha attribution, installation, wallet guide, tools, limitations, privacy, tests, build and hosting guidance |
| `docs/architecture.md` | Component responsibilities, Mermaid flows, trust boundaries, IndexedDB, QR and deployment constraints |
| `docs/acceptance.md` | Manual authenticated checklist, pending execution for this release |
| `docs/release-checks.md` | Test history, measurements and limitations |
| `docs/attribution.md`, `docs/dependency-licences.tsv`, `public/third-party-notices.txt` | Asset review, dependency inventory and available runtime notices |
| `public/photos/sources.txt`, `public/font-license.txt` | Photo URL manifest and font licence |
| `docs/screenshots/{home,mobile,discover,concierge,ticket}.png` | Five tracked README images |
| `design-references/implementation-review/phase-7/` | 22 local captures, excluded from Git. Comparison and budget examples are scripted |

Local setup is documented. Hosted deployment instructions remain advisory until a real preview is verified.

## 7. Licence and assets

No project-wide licence exists. I recommend the [MIT licence](https://opensource.org/license/mit) for the original code because it permits broad reuse with a short notice requirement. It has not been applied.

Preserve TensorPass Apache-2.0 licence and NOTICE material, MIT and ISC notices, bundled icon and QR notices, and the Plus Jakarta Sans SIL OFL 1.1 copyright and licence. Review platform-specific native dependencies, especially libvips LGPL obligations, before distributing binaries. The lock inventory also includes CC BY 4.0 data.

The [Unsplash licence](https://unsplash.com/license) permits redistribution of covered photos within the application without mandatory photographer credit. [Separate rights](https://unsplash.com/terms) may apply to identifiable people, brands and artwork. The 13 CDN URLs do not prove individual provenance or releases. Confirm each image before publication or replace unresolved images and regenerate affected screenshots. Keep private reference PNGs, real attendee data, browser profiles and credential-bearing captures excluded.

## 8. Vercel readiness

| Setting | Recommendation |
|---|---|
| Framework | Next.js 16.5.3 App Router, React 19.3.1, Next.js hosting preset |
| Runtime | Local Node.js 26.13.1. Select [Vercel Node 26.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions) to match the tested major. The project does not pin engines |
| Package manager | npm 11.20.0 locally with package-lock.json |
| Install and build | `npm ci` then `npm run build -- --webpack`. Use the framework output defaults, not static export |
| Environment | No default application secrets, custom environment variables or database service required |
| Domain | HTTPS, root-relative assets and routes, no hardcoded localhost dependency in runtime code |
| Costs | [Vercel Hobby](https://vercel.com/pricing) is free with usage caps. Eligibility, traffic, domain and AI provider costs for this project are unverified |

A private preview must verify extension access, provider popups, current security headers, authentication redirects and local persistence on the new origin. A different hostname, protocol or port has separate browser storage. Local reservations will not migrate automatically. No hosted build or public deployment was performed.

## 9. Outstanding issues by severity

- **Critical:** None identified within the reviewed demonstration scope.
- **High:** No confirmed high-severity software vulnerability. Publication gate — approve the source licence and resolve image-specific permissions before public redistribution.
- **Medium:** Repeat authenticated acceptance on the intended origin. Verify provider routing, CSP compatibility, persistence and mobile accessibility. Shared browser storage is unsuitable for real personal records. Investigate the home timing variance and run a dedicated secret scan before publication.
- **Low:** Physical printing, Firefox and broader device coverage remain untested. Review the image preload advisory and refresh notices for the target deployment. Decide whether to commit this report.

## 10. Current server and decision

[http://localhost:3147](http://localhost:3147) returned **HTTP 200** during this verification. The existing server was left running. The reporting pass did not change the browser profile, wallet connection or stored reservations.

**CONDITIONALLY READY FOR PHASE 8** — suitable for controlled evaluation. Public release should wait for the permissions decision, a dedicated repository scan and successful hosted acceptance under separate approval.

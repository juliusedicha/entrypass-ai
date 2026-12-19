# Phase 8A publication clearance

**CONDITIONALLY READY** · 19 December 2026

The local demonstration passed verification. Keep the original Git history private because it contains photographs and screenshots with unresolved rights.

## Artwork and licensing

All 13 CDN requests lacked complete evidence of permission. The [Unsplash licence](https://unsplash.com/license) permits redistribution of covered photos with optional credit. [Separate rights](https://unsplash.com/terms) may apply. The [clearance table](assets.md) records each URL, source and photographer leads, uncertainties, rights concerns and replacement.

Replaced the hero and all 12 event photos with original text-generated illustrations. Updated the WebP manifest, attribution, README and screenshots. The layout and palette remain intact. The artwork carries no blanket downstream licence.

The standard MIT draft for original code, Copyright (c) 2026 Julius Edicha, is inactive and excluded from Git. TensorPass Apache-2.0 notices and the Plus Jakarta Sans SIL OFL 1.1 remain intact.

## Security and privacy

Gitleaks 8.30.1 found no secrets in the baseline, history, configuration or staged release, including documentation and lockfiles. No project environment files surfaced. Git exclusions cover credentials, local drafts, caches and private captures. Deployment exclusions mirror them.

Local OCR and QR checks covered 64 earlier images and 40 current images. No credentials or wallet data surfaced. Contact flags concerned private references or demo forms. Detected ticket codes contained UUIDs. Automated scans can miss sensitive content.

Production responses retained framing denial, nosniff, no-referrer and CSP limits on framing, objects, base URLs and forms. A self-only script and connection policy produced ten script violations in a report-only homepage test. Script and network sources remain unrestricted by CSP. Test inline-script authorisation and wallet, loopback and provider connections before tightening it.

Demo notices cover fictional events, browser-only reservations, invalid admission tickets, no payments and avoiding sensitive details.

## Verification

ESLint, TypeScript, 50 of 50 existing tests, 13 artwork integrity checks and the production Webpack build passed. npm audit reported zero known vulnerabilities. All seven routes and 16 read-only tools remain. Chrome and system WebKit passed layout checks at eight widths from 320 to 1920 pixels. Chrome passed navigation, invalid routes, wallet picker, IndexedDB recovery, reservation, cancellation and QR checks. Axe reported zero findings on tested pages. Scripted tool captures passed. A development fixture suggested eager loading one budget image. Live provider authorisation and physical devices remain unverified.

## Homepage performance

Chrome 159 PerformanceObserver, local production build, 1440 × 900, five fresh browser contexts per build with same-tab reloads. Values are minimum / median / maximum milliseconds.

| Build and cache | DOMContentLoaded | First paint of content | Largest contentful paint |
|---|---:|---:|---:|
| Baseline cold | 22 / 108 / 133 | 84 / 132 / 236 | 84 / 148 / 236 |
| Baseline warm | 15 / 23 / 67 | 68 / 84 / 152 | 68 / 84 / 152 |
| Release cold | 17 / 73 / 413 | 68 / 152 / 316 | 68 / 196 / 444 |
| Release warm | 14 / 23 / 93 | 72 / 88 / 284 | 72 / 88 / 284 |

Phase 7’s 1,810 ms outlier did not recur. Cold hero transfer fell from 245,987 to 206,652 bytes, but median cold LCP rose by 48 ms. Small local samples cannot establish cause or predict hosted performance. No further tuning was justified.

## Hosting and approval

Vercel lists [Node 26.x, 24.x and 22.x](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). Use 26.x to match local checks. The [Next.js](https://vercel.com/docs/frameworks/full-stack/nextjs) preset in vercel.json uses [custom commands](https://vercel.com/docs/project-configuration/vercel-json) `npm ci` and `npm run build -- --webpack`. App paths are origin-relative. A new HTTPS origin has separate browser storage and requires fresh wallet verification.

[Hobby terms](https://vercel.com/legal/terms) limit use to personal or non-commercial purposes. [Usage caps](https://vercel.com/docs/plans/hobby) may interrupt service for up to 30 days. [Vercel Authentication](https://vercel.com/docs/deployment-protection/methods-to-protect-deployments/vercel-authentication) is available on all plans. [Standard Protection](https://vercel.com/docs/deployment-protection) excludes production domains.

Local main preserves baseline 7357e6b. No remote, push, deployment or charge. The updated app returned HTTP 200 at [localhost](http://localhost:3147) and opened in Chrome without clearing storage.

1. Review the illustrations and explicitly approve MIT activation for original code.
2. Approve a clean snapshot for future distribution. Keep the historical repository local.
3. Confirm plan eligibility and separately authorise a protected preview. Verify anonymous access is denied, then test wallet sign-in, provider tools and persistence on HTTPS before any public release. GitHub publication and production deployment require separate approval.

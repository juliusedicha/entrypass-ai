# EntryPass AI

Explore 12 fictional Nigerian events, compare ticket prices with your own AI provider and make a demonstration reservation. EntryPass AI is an independent project by **Julius Edicha** built with the official TensorPass AI Connect SDK. TensorPass has not endorsed the project. No partnership or employment relationship is implied.

![EntryPass AI landing page with event discovery and a question field](docs/screenshots/home.png)

[Mobile experience](docs/screenshots/mobile.png) · [Event discovery](docs/screenshots/discover.png) · [AI Concierge](docs/screenshots/concierge.png) · [Digital demo tickets](docs/screenshots/ticket.png)

## What to explore

- Search by event, city or venue. Combine category, inclusive date range, price and free-only filters. Sort by date or price and switch between cards and lists.
- Send a question from the homepage, compare real catalogue entries, or plan a combination within a budget. AI access is optional for browsing and manual reservations.
- Review a ticket quote, explicitly confirm a demo reservation, print individual QR codes and manage cancellations in My Tickets.

All events and venues are fictional. No payment, email, inventory hold or admission credential is created. Use fictional attendee details. Never enter sensitive personal information.

## Run locally

Use Node.js 24 or later with npm. The checks were run on Node 26. Chrome is needed for the browser tests. From the project directory run

```sh
npm ci
npm run dev -- --webpack -H localhost -p 3147
```

Open [localhost:3147](http://localhost:3147). No environment variables, backend service, wallet credentials or site keys are required for the default configuration. Keep provider credentials in the provider’s own connection flow. Never paste them into chat, source, environment examples or issue reports.

### Connect your AI

1. Install [TensorPass AI Wallet](https://tensorpass.app/) and configure a supported provider in the wallet, or choose an available sign-in method in the SDK picker.
2. Reload the app and choose **Connect AI Wallet**. On a phone, open the header menu first. Review the requested access before accepting. Provider usage may incur charges.
3. Open **AI Concierge** and send a question. A question from the homepage remains editable until sent. Use **Manage AI Wallet** to manage the connection.

Try “Show me all free events across Nigeria”, “Compare Lagoon After Dark and Garden Jazz Sessions” or “Which events can I attend for ₦20,000?” Follow the plan with “Which of those is cheapest?” Try “Reserve two tickets for Cloud Engineering Day” to open a quote.

## Architecture

Next.js App Router and React render the application. Strict TypeScript and Zod define data contracts. The UI uses authored CSS, a Tailwind PostCSS toolchain, Plus Jakarta Sans and Lucide icons. IndexedDB stores demo records. qrcode.react produces the codes locally.

The shared shell owns AI Connect and navigation. Catalogue operations read `lib/catalog.ts`. The SDK handles authentication, chat, tool execution policy, streaming, stopping and reset. The result view checks returned records against the catalogue. Only local application controls can change reservations.

[Architecture and data flows](docs/architecture.md) · [Manual acceptance](docs/acceptance.md) · [Third-party materials](docs/attribution.md)

### Read-only AI tools

| Tools | Purpose |
| --- | --- |
| `list_events`, `free_events` | List the catalogue or free entries without arguments |
| `city_events`, `category_events`, `date_events` | One city, category or exact ISO date |
| `city_category_price`, `search_events` | Combined filters and inclusive maximum price |
| `get_event_details` | Look up a known event ID |
| `recommend_events`, `cheapest_events` | Rank candidates by price and date or find minimum-price ties within supplied IDs |
| `compare_events` | Compare distinct IDs in request order |
| `plan_event_budget`, `plan_filtered_budget` | Maximise attendance with one ticket per event, with optional explicit restrictions in the filtered variant |
| `prepare_reservation` | Calculate a quote for 1–20 tickets |
| `list_reservations`, `get_reservation` | Offer private navigation to My Tickets without disclosing stored records |

Ticket plans use whole NGN and WAT. Cheapest entries come first, then earlier dates, then catalogue order. A ₦20,000 unrestricted plan covers six events for ₦16,500 with ₦3,500 remaining. Transport, travel conflicts and accommodation are outside the model.

Providers sometimes introduce unrequested filters, repeat calls, miscount results or lose previous IDs. Narrow schemas and local checks reduce these errors. A verification link appears when the app cannot safely show structured matches. Natural-language intent and live provider behaviour cannot be guaranteed.

## Reservations and privacy

Select an event, enter fictional attendee details, check quantity and review the catalogue price. Tick the approval box and select **Confirm demo reservation**. A success screen appears after IndexedDB commits. Email and phone stay in the form. The name is stored with the reservation. Chat text is sent to the connected AI service, so keep personal details out of chat.

Records belong to one browser profile and origin. They are neither account-isolated nor synchronised. Anyone using that profile may access them. QR codes contain random ticket UUIDs only. Cancelling requires a separate confirmation and hides active codes. Printed copies cannot be withdrawn. **Clear demo reservations** permanently erases all demo records after confirmation, without clearing wallet storage.

## Build and verify

```sh
npm run lint
npm run typecheck
npm test
node tests/artwork.mjs
npm audit
npm run build -- --webpack
npx next start -H 127.0.0.1 -p 3151
```

With the production server running, use a second terminal for isolated browser checks.

```sh
node tests/ui.mjs
node tests/tickets.mjs
node tests/a11y.mjs
node tests/performance.mjs
```

The Node suite includes scripted AI Connect sessions with predetermined tool choices. The Chrome suites use temporary profiles and fictional data. They do not authorise a provider. Release captures go to the ignored `design-references/implementation-review/phase-8a/` directory. On macOS with Swift installed, run `swift tests/webkit.swift` against the same server for a nonpersistent system WebKit layout check. See the [release verification record](docs/release-checks.md).

## Hosting and licensing

Use a Next.js host with HTTPS, Node runtime support, image optimisation and custom response headers. A static export alone does not cover the dynamic ticket and reservation routes. [Vercel’s Next.js integration](https://vercel.com/docs/frameworks/full-stack/nextjs) is a candidate. Verify wallet permissions, sign-in popups and origin-specific storage on a private preview before publication. The [deployment configuration](vercel.json) uses npm ci and Webpack. Select Node.js 26.x and verify preview protection before any upload. No public deployment is configured.

See the [illustration provenance](docs/assets.md) and [third-party notices](docs/attribution.md). Plus Jakarta Sans is distributed under the [SIL Open Font License](public/font-license.txt). Third-party licences remain with their respective owners. Original EntryPass AI source code is available under the [MIT licence](LICENSE), Copyright (c) 2026 Julius Edicha. Artwork and third-party materials are excluded from this grant.

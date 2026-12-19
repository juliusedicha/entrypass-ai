# Application architecture

EntryPass AI is a single Next.js App Router application. The server renders public pages from a fixed Nigerian catalogue. No app server endpoint receives attendee records or accepts booking commands.

```mermaid
flowchart LR
  Catalogue[lib/catalog.ts] --> Pages[Home, Discover, event details]
  Catalogue --> Tools[Read-only ToolSource]
  Catalogue --> Pricing[Local price calculation]
  Shell[Layout and shared SDK provider] --> Wallet[Official connection picker]
  Shell --> Chat[AiChatInline]
  Chat <--> Wallet
  Chat <--> Tools
  Chat --> Results[Turn validation and result panels]
  Results --> Form[Attendee form and review]
  Pages --> Form
  Pricing --> Form
  Form --> Approval[Explicit local approval]
  Approval --> DB[(IndexedDB)]
  DB --> Tickets[My Tickets and QR codes]
  Tickets --> Approval
```

## Responsibilities

| Location | Responsibility |
| --- | --- |
| `app/layout.tsx`, `app/discovery.tsx` | Shared navigation, wallet picker, one SDK client per mounted shell and in-memory draft transfer |
| `app/page.tsx`, `app/about`, `app/discover`, `app/events/[id]` | Server-rendered public content and interactive client filters |
| `app/catalogue.tsx` | Shared event artwork, date and NGN display, event links |
| `lib/tools.ts`, `lib/discovery-tools.ts`, `lib/advanced.ts` | Schema generation, lookup, ranking, comparisons, planning and scoped deduplication |
| `lib/concierge.ts`, `lib/turn-results.ts`, `app/concierge` | Tool instructions, SDK UI, result selection and catalogue verification |
| `lib/ticket-tools.ts` | Public quotes and navigation only |
| `lib/reservations.ts`, `app/reservation.tsx`, `app/ticket-store.ts` | Domain checks, attendee review and transaction boundary |
| `app/tickets` | Read valid records, render tickets, print, cancel and clear locally |

## Tool execution and trust

```mermaid
sequenceDiagram
  participant U as Visitor
  participant S as SDK chat
  participant P as Connected provider
  participant T as Local tools
  participant R as Result view
  U->>S: Send question
  S->>P: Conversation and offered schemas
  P->>S: Proposed tool arguments
  S->>T: Call after applicable SDK checks
  T->>T: Validate arguments and evaluate catalogue
  T-->>S: JSON result
  S->>P: Tool output
  P-->>S: Assistant text
  S->>R: Current ChatTurn
  R->>R: Check call, records and request constraints
  R-->>U: Verified rows, quote or recovery path
```

The visitor chooses a supported provider through TensorPass AI Connect. The installed SDK handles connection state, streaming, approval policy, cancellation and reset. The host never reads wallet secrets. Zod strict objects reject unknown keys. Specialised schemas reduce opportunities for unwanted filters. The local SDK preserves optional fields at the inspected session boundary. Its approval logic can add and remove a read-only claim field. Downstream schema handling is provider-dependent.

Calls have no direct access to the visitor's form. Results are checked against canonical rows, with a current-turn preference for a compatible targeted lookup over an incidental broad lookup. Recovery references never supply matching cards. Common English constraints are checked conservatively. Failed or interrupted calls cannot trigger booking changes. Connection failures and stopped messages stay in the SDK UI. A catalogue verification link is available for inconclusive results. Assistant prose can still disagree with the tools.

Identical searches within a run share in-flight work and validated results keyed by the SDK AbortSignal. Changed filters and new signals remain independent. Repeated empty searches can receive one explicitly separate reference catalogue. This does not control model call counts. Development-only diagnostics log field presence and bounded metadata. The optional, nullable and split audit modes are diagnostic experiments.

## Reservation lifecycle

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Review: valid attendee and quantity
  Review --> Draft: edit
  Review --> Abandoned: decline or leave before submission
  Review --> Confirmed: explicit consent and committed transaction
  Confirmed --> Cancelled: explicit consent and committed transaction
  Cancelled --> [*]
  Abandoned --> [*]
```

Review creates an in-memory UUID. Only application controls can submit the reviewed intent. A provider assertion, link, SDK approval remembered for a tool kind, or URL parameter cannot establish current consent. The app does not register confirm, cancel or delete tools. Consent resets on edit and duplicate warnings.

The browser opens `entrypass-demo` version 1, store `reservations`, keyed by ID. IndexedDB serialises read-write transactions. A replay of a confirmed intent returns its existing record. Conflicting or cancelled intents cannot be replayed. Same attendee name and event require another explicit choice for a separate booking. The visible success state follows transaction completion. If interrupted after submission, check My Tickets before retrying. Cancellation retains the record and hides all codes. Tab notifications carry only an update signal.

Records contain the name, event ID, ticket quantity, unit and total NGN prices, demo flag, timestamps, status and opaque v4 identifiers. Email and phone stay in the form. The application validates values against the catalogue on read, isolates malformed rows and conflicting identifiers, and blocks new bookings when data integrity is uncertain. Print any valid tickets before explicitly clearing all local demo records. The clear action empties only the reservation store. If IndexedDB itself is disabled or unavailable, restore browser access first.

QR codes encode one random ticket UUID each. A printed copy cannot be revoked. The demo supplies no admission verifier, payment processing, identity checks, secure account isolation or synchronisation. Another user or script in the same profile and origin could read or alter this data. Never use real attendee details.

## Deployment boundaries

The configuration disables the framework signature and applies nosniff, no-referrer, framing restrictions and a limited CSP for forms, base URLs and objects. It leaves script and network sources unrestricted for Next.js and wallet compatibility. Recheck popup authentication, extension access and browser-to-device flows on the intended HTTPS origin before sharing it. Avoid adding cross-origin isolation or restrictive network policies without retesting the SDK. A new protocol, hostname or port has its own local storage. No data migration is performed.

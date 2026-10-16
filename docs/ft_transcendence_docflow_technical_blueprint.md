# DocFlow / ft_transcendence

### Full-Stack Technical Blueprint & Architecture Reference

**A visual, reviewed guide to the architecture, data flows, security model, AI pipeline, and engineering trade-offs.**

> **Scope:** This document explains both the **repository implementation** and the **intended finished system**. Features that are sound architectural targets are retained even when they have not yet been merged. Examples labeled **Target design** are illustrative, not drop-in copies of existing files.

**Legend:** 🟢 **Implemented / observed in repository** · 🟣 **Target design / planned integration** · 🟠 **Important limitation / trade-off** · 🔴 **Security boundary**

**Repository reviewed:** [`Marouanelaamiri/ft_transcendence`](https://github.com/Marouanelaamiri/ft_transcendence), `main` at `c84b1fb7` (October 15, 2026). Your local checkout may contain newer, unpushed fixes.

**Quick navigation:** [Overview](#1-system-overview) · [Infrastructure](#2-repository--infrastructure) · [Backend](#3-backend-architecture--modular-monolith) · [Frontend](#4-frontend--react-spa) · [Contracts](#5-shared-types--runtime-validation) · [Realtime](#6-realtime-document-collaboration) · [Database](#7-postgresql--prisma) · [AI](#8-gemini-ai--streaming) · [Moderation](#9-content-moderation--interceptor-pipeline) · [Auth](#10-authentication--authorization) · [Testing](#11-testing--evaluation) · [Systems analogies](#12-systems-engineering-connections) · [Memory sheet](#13-one-page-memory-sheet)

---

# 1. System overview

## The 30-second explanation

**DocFlow is a collaborative workspace application:** React renders the interface; NestJS receives HTTP requests and Socket.IO events; Prisma accesses PostgreSQL; Gemini powers AI writing assistance. Auth, chat, analytics, a reverse proxy, and moderation complete the target architecture as the team integrates them.

```mermaid
flowchart TB
  U["👤 User / Browser"] --> F["React + TypeScript SPA<br/>Vite"]
  F <-->|"REST / HTTP"| C["NestJS Controllers"]
  F <-->|"Socket.IO events"| G["NestJS Gateways"]
  C --> S["NestJS Services"]
  G --> S
  S --> P["Prisma Client"]
  P <--> DB[("PostgreSQL")]
  S <-->|"Gemini SDK / HTTPS"| AI["Gemini API"]
  PROXY["NGINX + HTTPS/WSS<br/>target ingress"] -.-> F
  PROXY -.-> C
  PROXY -.-> G

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px;
  classDef backend fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px;
  classDef database fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px;
  classDef ai fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px;
  classDef planned fill:#f5f3ff,stroke:#8b5cf6,color:#581c87,stroke-dasharray:5 4;
  class U,F client;
  class C,G,S backend;
  class P,DB database;
  class AI ai;
  class PROXY planned;
```

### The five responsibilities to remember

| Layer | Main question | Technology |
|---|---|---|
| **Frontend** | What should the user see and do? | React, TypeScript, React Router |
| **Transport** | How do the browser and server communicate? | REST/HTTP, Socket.IO |
| **Backend** | What actions are allowed, and how should they work? | NestJS controllers, gateways, services, guards |
| **Persistence** | What should survive a restart? | Prisma + PostgreSQL |
| **AI** | How is text generated or evaluated? | NestJS `AiService` + Gemini SDK |

> **Architectural category:** a **modular monolith**. The backend is one NestJS application, organized into feature modules. Docker Compose runs separate **frontend, backend, and database containers**; these are not three independent backend microservices.

---

# 2. Repository & infrastructure

## 2.1 Domain-oriented monorepo

A **monorepo** stores related applications and shared contracts in one repository. Feature folders group code by business capability instead of putting every controller or service into one global directory.

### 🟢 Representative repository structure

```text
ft_transcendence/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── prisma.module.ts
│   │   ├── prisma.service.ts
│   │   ├── seed.ts
│   │   └── migrations/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── ai/
│   │   │   ├── common/interceptors/
│   │   │   ├── documents/
│   │   │   ├── permissions/
│   │   │   └── workspace/
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── features/documents/
│   │   │   └── components/
│   │   │       ├── LiveEditor/components/
│   │   │       ├── ai/
│   │   │       ├── hooks/
│   │   │       ├── realtime/
│   │   │       └── workspace/pages/  # current merged placement
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── Dockerfile
├── shared/
│   └── types/shared-websocket-types.ts
├── docs/
├── docker-compose.yml
├── .env.example
└── README.md
```

### 🟣 Target feature organization

The intended complete system may additionally organize `auth/`, `users/`, `analytics/`, `chat/`, `friends/`, `notifications/` and a standalone `frontend/src/features/workspace/`. These are **feature ownership targets**, not a claim that every directory already exists. A reorganized tree is an architectural option, not a requirement to refactor immediately.

## 2.2 Team feature ownership

| Owner | Vertical feature | Responsibilities |
|---|---|---|
| **Person 1** | **Documents + realtime + AI** | Document editor, collaboration, Socket.IO, presence, cursors, AI streaming, moderation integration, document CRUD |
| **Person 2** | **Chat + social + notifications** | Chat messages, friends, notifications, chat UI and events; consumes moderation capability |
| **Person 3** | **Workspaces + permissions + Prisma** | Organizations, memberships, invitations, roles, RBAC, schema/migrations, workspace UI |
| **Person 4** | **Authentication + users + 2FA + analytics** | Login/signup, JWT identity, user profiles, 2FA and activity features |

**Integration rule:** feature ownership does not mean isolation. Person 1's gateway should *call* Person 3's `PermissionsService`; Person 2's chat may *call* Person 1's moderation API; Person 4 supplies verified identity. This prevents duplicate services.

## 2.3 Docker Compose — the observed development setup

```mermaid
flowchart LR
  B["Browser<br/>localhost:5173"] --> F["frontend container<br/>Vite :5173"]
  B --> N["backend container<br/>NestJS :3000"]
  F -. "API target from browser" .-> N
  N --> D[("database container<br/>PostgreSQL :5432")]
  N --> GEM["Gemini HTTPS API"]
  V[("Host directory / pgdata")] --- D
  ENV[".env / Compose config"] -.-> N
  ENV -.-> D
  ENV -.-> F

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef backend fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef db fill:#ede9fe,stroke:#7c3aed,color:#4c1d95;
  classDef ext fill:#fef3c7,stroke:#d97706,color:#78350f;
  class B,F client;
  class N backend;
  class D,V db;
  class GEM,ENV ext;
```

**Development facts:**

| Item | Meaning |
|---|---|
| `frontend:5173` | Vite serves the app during development; it is **not** the production static-serving strategy |
| `backend:3000` | NestJS receives REST and Socket.IO traffic |
| `database:5432` | PostgreSQL service; containers reach it by the hostname `database` |
| `./frontend:/app`, `./backend:/app` | Bind mounts make local source changes visible inside containers |
| `/app/node_modules` | Separate Docker-managed dependency volume; may need `npm install` after package updates |
| PostgreSQL bind mount / volume | Persists data across ordinary container restarts |
| `.env` | Local config/secrets; not committed. Browser-visible `VITE_*` values must **not** contain secrets |

> 🟠 The observed Compose file publishes PostgreSQL port `5432` to the host. That is convenient for local development but **not an isolated production database**. Restrict or remove host port publication in deployment.

### 🟣 Intended production ingress: NGINX

```mermaid
flowchart LR
  U["Browser<br/>HTTPS + WSS"] --> RP["NGINX<br/>TLS termination<br/>single public origin"]
  RP --> UI["Static React build"]
  RP --> API["NestJS REST routes"]
  RP --> WS["Socket.IO /socket.io"]
  API --> PG[("Private PostgreSQL")]
  WS --> PG

  classDef blue fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef target fill:#f5f3ff,stroke:#7c3aed,color:#581c87,stroke-dasharray:5 4;
  classDef green fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef purple fill:#ede9fe,stroke:#7c3aed,color:#4c1d95;
  class U,UI blue;
  class RP target;
  class API,WS green;
  class PG purple;
```

NGINX can serve the compiled React SPA and proxy `/api/` and `/socket.io/` through one origin, **reducing the need for cross-origin browser requests**. It does not automatically make all network/security concerns disappear: TLS, forwarded headers, allowed origins, WebSocket upgrades, cookie rules, firewalling, and authentication still require configuration.

**Infrastructure limitation:** Docker improves reproducibility, but development and production are only equivalent when their versions, config, builds, networking, and data dependencies actually match.

---

# 3. Backend architecture — modular monolith

## 3.1 Why a modular monolith?

The project needs strong domain organization but does not yet need the deployment and distributed-state complexity of microservices.

| Concern | Modular monolith | Separate microservices |
|---|---|---|
| Deployment | One main backend deployment | Several independently deployed services |
| Internal feature calls | Direct in-process method calls | Network calls / RPC / messaging |
| Data transactions | Simpler with one PostgreSQL database | Often distributed coordination required |
| Code boundaries | Enforced by module design and discipline | Also enforced by process/network boundaries |
| Trade-off | Shared deployment/scaling unit | More operational complexity |

Do not describe module boundaries as absolute isolation: NestJS modules organize DI and exports, but they **do not create separate processes** or guarantee domain purity.

## 3.2 NestJS building blocks

| Element | Primary job | Example |
|---|---|---|
| `@Module()` | Groups imports, controllers, and providers | `DocumentModule` |
| `@Controller()` | Receives HTTP routes | `WorkspaceController` |
| `@WebSocketGateway()` | Receives Socket.IO connections and events | `DocumentGateway` |
| `@Injectable()` | Makes provider available for dependency injection | `DocumentService`, `AiService` |
| **Guard** | Determines whether a call is allowed | `AdminGuard`, future JWT guard |
| **DTO + Pipe** | Validates/transforms incoming payloads | Workspace DTOs; planned socket DTOs |
| **Interceptor** | Wraps eligible handler execution for cross-cutting logic | Planned moderation interceptor |
| **Exception filter** | Formats/handles exceptions | Planned consistent WS `system:error` |
| **PrismaService** | Wraps/exports Prisma Client | Database access |

### Modules and dependency injection

```mermaid
flowchart TB
  A["AppModule"] --> DOC["DocumentModule"]
  A --> WORK["WorkspaceModule"]
  DOC --> AI["AiModule<br/>exports AiService"]
  DOC --> PERM["PermissionsModule<br/>exports PermissionsService"]
  DOC --> PRIS["PrismaModule<br/>exports PrismaService"]
  WORK --> PERM
  WORK --> PRIS
  CHAT["ChatModule<br/>target"] -. "imports moderation service" .-> AI
  AUTH["AuthModule<br/>target"] -. "verified identity" .-> DOC
  AUTH -.-> WORK

  classDef impl fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px;
  classDef plan fill:#f5f3ff,stroke:#7c3aed,color:#581c87,stroke-dasharray:5 4;
  class A,DOC,WORK,AI,PERM,PRIS impl;
  class CHAT,AUTH plan;
```

**Important:** A module can depend on another module through `imports`, without both necessarily appearing directly in `AppModule.imports`. This is a **dependency graph**, not an exact future `AppModule` source file.

### Dependency injection example

```ts
@Injectable()
export class DocumentService {
  constructor(private readonly prisma: PrismaService) {}
}
```

The constructor requests a `PrismaService` instance. Nest resolves it from providers exported by a module that `DocumentModule` imports. This keeps features from manually creating duplicate database clients.

## 3.3 REST vs Socket.IO handling

```mermaid
flowchart LR
  H["HTTP GET / POST / PATCH / DELETE"] --> CT["Controller"]
  W["Socket.IO doc:edit / doc:join"] --> GW["Gateway"]
  CT --> GU["Guards / validation"]
  GW --> WG["Socket identity / validation / RBAC"]
  GU --> SE["Service"]
  WG --> SE
  SE --> PR["Prisma / Gemini"]

  classDef blue fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef green fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef red fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  class H,W blue;
  class CT,GW,SE,PR green;
  class GU,WG red;
```

For an HTTP request, the Nest lifecycle includes guards, interceptors, pipes, handler execution and exception handling. A Socket.IO gateway has comparable extension points but a **different transport and error format**. Do not assume an HTTP `ValidationPipe` or HTTP exception automatically produces a suitable Socket.IO `system:error` event.

---

# 4. Frontend — React SPA

## 4.1 What the frontend owns

React is responsible for **UI composition**, temporary client state, browser events and displaying results. It does **not** enforce authorization or connect directly to PostgreSQL.

```mermaid
flowchart TB
  ROUTER["React Router<br/>/document/:documentId"] --> LE["LiveEditor"]
  LE --> SIDE["Sidebar"]
  LE --> CANVAS["EditorCanvas<br/>controlled textarea"]
  LE --> COP["AiAssistant"]
  LE --> SOCKET["useSocket()"]
  LE --> LIVE["useLiveEditorSocket()"]
  SOCKET --> NET["Socket.IO client"]
  LIVE --> NET
  LIVE --> STATE["documentText / activeUsers<br/>AI state / refs / listeners"]
  STATE --> CANVAS
  STATE --> COP

  classDef ui fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef logic fill:#dcfce7,stroke:#16a34a,color:#14532d;
  class ROUTER,LE,SIDE,CANVAS,COP ui;
  class SOCKET,LIVE,NET,STATE logic;
```

### UI composition: design intent

| Left | Center | Right |
|---|---|---|
| **Workspace/document navigation** | **Document editor** | **AI Copilot** |
| Select/open documents | Type, select, rename, view collaborators | Prompt, summarize, rewrite, translate |
| Workspace navigation grows as CRUD integrates | Remote cursors and typing feedback | Streaming response display |

The **three-panel layout is a product/UI concept**, not a guarantee that every design-system token in `DESIGN.md` is already used consistently. Design tokens can include navy `#0a1530`, purple `#5645d4`, and softer card tints as a **target style system**.

## 4.2 React concepts in your code

| Concept | What to remember | Typical DocFlow example |
|---|---|---|
| **Component / JSX** | UI described by functions returning markup | `LiveEditor`, `<EditorCanvas />` |
| **Props** | Parent supplies data and callbacks | `content`, `onChange` |
| **`useState`** | Value survives renders and triggers updates | document text, active users |
| **State snapshot** | Setter schedules next render; does not mutate current variable immediately | use the event's `newText` when emitting |
| **Events** | Functions respond to user actions | `onChange`, `onClick`, `onSelect` |
| **Controlled input** | Value rendered from state | `<textarea value={content} />` |
| **Render → commit** | React evaluates UI, then updates DOM | state change → new visible content |
| **`useEffect`** | Synchronize with external systems | register and remove socket listeners |
| **`useRef`** | Persist mutable data without rerender | textarea node, timeout ID, AI accumulator |
| **Custom hooks** | Package reusable React behavior | `useSocket`, `useLiveEditorSocket` |
| **Router** | URL selects a view and parameters | `useParams().documentId` |
| **Context (target)** | Share auth/current workspace across views | `AuthContext` |

> 🟠 The editor currently uses a **`textarea`**; it is not a rich-text `contenteditable` document model. This matters when explaining selection, cursor positions and concurrent edits.

## 4.3 User action → state → network

```mermaid
sequenceDiagram
  actor User
  participant UI as EditorCanvas
  participant Hook as useLiveEditorSocket
  participant React
  participant Socket as Socket.IO client
  User->>UI: Type text
  UI->>Hook: onChange(newText)
  Hook->>React: setDocumentText(newText)
  React-->>UI: Render updated textarea
  Hook->>Socket: emit("doc:edit", snapshot)
```

For the same reason, a **VIEWER** should receive a read-only UI state, while **NestJS must still reject write attempts**. Disabling a textarea is usability, not security.

### Effect subscription pattern

```tsx
useEffect(() => {
  socket.on('doc:sync', handleSync);
  return () => socket.off('doc:sync', handleSync);
}, [socket]);
```

Cleanup prevents stale/duplicate event listeners when a component unmounts or its dependencies change.

---

# 5. Shared types & runtime validation

## 5.1 Two kinds of safety — don't confuse them

```mermaid
flowchart TB
  TYPES["Shared TypeScript interfaces<br/>compile-time"] --> COMP["Compiler catches mismatches<br/>in checked TS source"]
  RAW["Untrusted JSON / Socket.IO payload"] --> DTO["Runtime DTO + ValidationPipe<br/>target for sockets"]
  DTO -->|"valid"| HANDLER["Gateway handler"]
  DTO -->|"invalid"| ERR["Reject + system:error"]
  COMP -. "does not validate runtime JSON" .-> RAW

  classDef blue fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef green fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef red fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  class TYPES,COMP blue;
  class DTO,HANDLER green;
  class RAW,ERR red;
```

🟢 The current shared contract file is:

```text
shared/types/shared-websocket-types.ts
```

It defines `JoinDocumentPayload`, `DocumentEditPayload`, `AIPromptPayload`, `CursorMovePayload`, sync/presence/error payloads, and typed `ClientToServerEvents` / `ServerToClientEvents` maps.

**Current document update shape (simplified):**

```ts
interface DocumentEditPayload {
  documentId: string;
  userId: string; // legacy client field; do NOT trust as identity
  changes: {
    from: { line: number; ch: number };
    to: { line: number; ch: number };
    text: string[]; // current implementation uses full document lines
  };
}
```

🟣 **Target:** runtime DTO classes with `class-validator` (`@IsString`, `@IsNotEmpty`, `@IsArray`, nested validation, length/range limits, etc.) plus an explicit **WebSocket validation pipeline** and consistent `system:error` handling. `class-transformer` is required for correctly validating nested DTOs, alongside appropriate decorator metadata.

> **Key correction:** Sharing TypeScript interfaces does **not** guarantee runtime payload compatibility, data integrity, or security. Types are erased when TypeScript compiles.

## 5.2 Actual Socket.IO protocol

| Direction | Event | Purpose |
|---|---|---|
| Client → server | `doc:join` | Join/authorize a document and request initial state |
| Client → server | `doc:leave` | Leave active document |
| Client → server | `doc:edit` | Send document text snapshot / edit payload |
| Client → server | `doc:rename` | Save document title |
| Client → server | `cursor:move` | Send caret position |
| Client → server | `doc:typing` | Notify other viewers that someone is typing |
| Client → server | `ai:prompt` | Request AI output |
| Server → client | `doc:sync` | Initial document state **and** remote updates |
| Server → client | `doc:rename` | Updated title notification |
| Server → client | `cursor:sync` | Remote collaborator cursor position |
| Server → client | `room:presence` | Active collaborators |
| Server → client | `doc:typing` | Typing indicator/temporary UI lock |
| Server → client | `ai:stream_chunk` | Incremental AI output and completion flag |
| Server → client | `system:error` | Structured errors (`UNAUTHORIZED`, `NOT_FOUND`, etc.) |

**Do not substitute** example names such as `doc:update`, `doc:updated`, or `doc:userJoined` when explaining the **current** code: those belong to a different, hypothetical protocol design.

---

# 6. Realtime document collaboration

## 6.1 What Socket.IO contributes

Socket.IO provides event-based bidirectional communication, reconnection behavior, and named **rooms**. It typically uses a WebSocket transport when available, but can initially use HTTP long-polling; it is not identical to the raw WebSocket API.

🟢 In the reviewed code, the gateway uses the **default Socket.IO namespace**, with the document ID as its room name. A dedicated `/documents` namespace and `doc:<id>` room prefix are **valid future design options**, but are not the current protocol.

## 6.2 Joining a room — read authorization

```mermaid
sequenceDiagram
  participant A as Client A
  participant GW as DocumentGateway
  participant DOC as DocumentService
  participant RBAC as PermissionsService
  participant DB as PostgreSQL

  A->>GW: doc:join(documentId, identity)
  GW->>DOC: getDocument(documentId)
  DOC->>DB: SELECT document
  DB-->>DOC: document / not found
  DOC-->>GW: document
  GW->>RBAC: canReadWorkspace(userId, doc.orgId)
  alt not authorized
    GW-->>A: system:error (UNAUTHORIZED)
  else allowed
    GW->>GW: join room, record socket session
    GW-->>A: doc:sync(title, content)
    GW-->>A: room:presence(activeUsers)
  end
```

🔴 **Current limitation:** the pre-auth implementation obtains its initial `userId` from the client payload (including development query parameters). Storing it server-side after `doc:join` prevents later *payload-level* spoofing but **does not authenticate the original identity**. The finished model must derive identity from a verified JWT/session.

## 6.3 Editing and the 2-second save debounce

```mermaid
sequenceDiagram
  actor A as User A
  participant UI as React A
  participant GW as Gateway
  participant RBAC as RBAC
  participant B as React B
  participant T as Pending save timer
  participant DB as PostgreSQL

  A->>UI: Type text
  UI->>UI: Update local state immediately
  UI->>GW: doc:edit(full text as lines)
  GW->>RBAC: canEditDocument(userId, documentId)
  alt viewer / denied
    GW-->>UI: system:error (UNAUTHORIZED)
  else admin / editor allowed
    GW-->>B: doc:sync(snapshot)
    GW->>T: reset debounce timer (2 seconds)
    Note over T: Further edits reset pending timeout
    T->>DB: update Document + create DocumentRevision
    DB-->>T: commit / error
  end
```

**Where the debounce lives:** 🟢 currently `pendingSaves: Map<string, NodeJS.Timeout>` is in `DocumentGateway`; the database write is handled by `DocumentService.updateDocumentText()`.

**What “2-second debounce” means:** wait until 2 seconds after the **last edit event** before writing. The client emits edits immediately; **there is no verified 500 ms client-side typing debounce** in the reviewed implementation.

## 6.4 Presence, cursors, and typing

```mermaid
flowchart LR
  S1["Socket A<br/>user-1"] --> CM["clientMap:<br/>socketId → {documentId,userId}"]
  S2["Socket B<br/>user-1"] --> CM
  S3["Socket C<br/>user-2"] --> CM
  CM --> PRES["roomPresences:<br/>documentId → users"]
  PRES --> EVT["room:presence"]
  EVT --> UI["Collaborator avatars"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef server fill:#dcfce7,stroke:#16a34a,color:#14532d;
  class S1,S2,S3,UI client;
  class CM,PRES,EVT server;
```

With multiple tabs, a user's presence should disappear only when the **last socket for that user in that room** leaves. Cursor sync broadcasts `(line, ch)` positions. `doc:typing` provides a **temporary advisory UI lock**, not an authoritative database or distributed mutex.

## 6.5 Concurrency: an explicit limitation

🟠 **Current design:** full-text snapshots and rapid room broadcasts. It does not currently implement CRDTs or Operational Transformation (OT).

**Collision example:**

```text
Initial: HELLO
User A sends: HELLO!
User B sends: HELL0

Without version-aware merge / CRDT / OT:
→ the later applied snapshot can overwrite the other edit
```

The `changes.from` and `changes.to` fields exist, but current outgoing edits often fill them with placeholder `0,0` values and send the **entire text** in `changes.text`. That is not equivalent to operational patch merging.

Caret restoration currently remembers selection offsets and reapplies them; it is **not guaranteed to preserve semantic cursor position** when concurrent text is inserted/deleted before the cursor.

**Future improvements:** version numbers or optimistic concurrency checks, server ordering/acknowledgments, conflict resolution, OT/CRDT, retry/persistence guarantees, and integration tests with simultaneous editors. No claim of automatic conflict-free collaboration should be made until those are implemented.

---

# 7. PostgreSQL & Prisma

## 7.1 Why a relational database?

Persistent entities have relationships: a `Document` belongs to a `User` and an `Organization`; a `Membership` connects a user to a workspace with a role; revisions belong to a document. PostgreSQL enforces constraints, relations, and atomic transactions.

## 7.2 Verified model relationships

```mermaid
erDiagram
    USER ||--o{ DOCUMENT : authors
    ORGANIZATION ||--o{ DOCUMENT : contains
    DOCUMENT ||--o{ DOCUMENT_REVISION : has
    USER ||--o{ MEMBERSHIP : receives
    ORGANIZATION ||--o{ MEMBERSHIP : includes
    ORGANIZATION ||--o{ INVITATION : issues
    USER ||--o{ MESSAGE : sends
    ORGANIZATION ||--o{ MESSAGE : contains

    USER {
      string id PK
      string email UK
      string passwordHash
      string avatarUrl
    }
    ORGANIZATION {
      string id PK
      string name
      datetime createdAt
      datetime updatedAt
    }
    DOCUMENT {
      string id PK
      string title
      string content
      string authorId FK
      string orgId FK
      datetime updatedAt
    }
    DOCUMENT_REVISION {
      string id PK
      string documentId FK
      string content
      datetime createdAt
    }
    MEMBERSHIP {
      string id PK
      string userId FK
      string orgId FK
      string role
    }
    INVITATION {
      string id PK
      string orgId FK
      string email
      string token UK
      string status
    }
    MESSAGE {
      string id PK
      string senderId FK
      string orgId FK
      string content
    }
```

🟢 Source: `backend/prisma/schema.prisma`. **`Organization` is the current workspace model.** The checked schema uses `Document.orgId`, `DocumentRevision.content`, `User.passwordHash`, and `Membership.role` enum. It does **not** currently define `Document.workspaceId`, `DocumentRevision.contentSnapshot`, `DocumentRevision.createdById`, or a `User.displayName` field as shown in the original draft.

The complete target product may add these fields or more models later; that would require a **Prisma schema change and migration**, not just a TypeScript interface update.

## 7.3 Prisma commands and responsibilities

| Command / concept | Purpose |
|---|---|
| `schema.prisma` | Declares models, fields, relations, and enums |
| `npx prisma generate` | Generates the client and its TypeScript types |
| `npx prisma migrate dev` | Develops and applies schema migrations locally |
| `npx prisma migrate deploy` | Applies existing migrations in deployment |
| `npx prisma db seed` | Populates sample data (development-only seed in this project) |
| `findUnique` / `findMany` | Read one / many records |
| `create` / `update` / `delete` | Mutate stored records |
| `$transaction` | Run multiple database operations atomically |

**Seed example (development):** `workspace-1`, `workspace-2`, test users `user-1`…`user-4`, and documents `document-1`, `document-2`. Do **not** run a test seed against production data: the current seed deliberately clears/recreates some test memberships and invitations.

## 7.4 Document persistence transaction

🟢 Current code performs two Prisma operations in an array transaction:

```ts
async updateDocumentText(documentId: string, content: string) {
  return this.prisma.$transaction([
    this.prisma.document.update({
      where: { id: documentId },
      data: { content },
    }),
    this.prisma.documentRevision.create({
      data: { documentId, content },
    }),
  ]);
}
```

**Guarantee:** if the transaction fails, neither the document update nor the revision insert is committed. **Non-guarantee:** this alone does not resolve concurrent-editor conflicts or prevent a later snapshot from overwriting newer text.

```mermaid
flowchart TD
  X["Debounce expires"] --> TX["BEGIN transaction"]
  TX --> UP["UPDATE Document.content"]
  UP --> REV["INSERT DocumentRevision"]
  REV --> CHECK{"Both operations succeed?"}
  CHECK -->|"Yes"| COMMIT["COMMIT"]
  CHECK -->|"No"| ROLLBACK["ROLLBACK"]
  COMMIT --> END["Latest snapshot stored"]
  ROLLBACK --> ERR["Log / report failure; recovery needed"]

  classDef green fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef red fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  classDef blue fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  class TX,UP,REV,X,CHECK,END blue;
  class COMMIT green;
  class ROLLBACK,ERR red;
```

## 7.5 What the in-memory save map **does not** guarantee

🟠 `pendingSaves` is a **debounce buffer**, not PostgreSQL's Write-Ahead Log (WAL), not durable storage, and not a distributed queue. If the server crashes during the 2-second window, pending unsaved text can be lost. Asynchronous writes can also race unless ordering is controlled. More robust persistence would add revision/version checks, flush/retry behavior, durable queues as appropriate, and proper save acknowledgments.

---

# 8. Gemini AI & streaming

## 8.1 AI responsibilities

Person 1's `AiModule` exports an `AiService` so other modules can use a **single integration point** rather than duplicating Gemini SDK initialization. The observed implementation imports `GoogleGenAI` from `@google/genai` and reads `GEMINI_API_KEY`/`GOOGLE_API_KEY` from server environment variables.

### 🟢 Current streaming shape

```ts
async streamAiResponse(
  prompt: string,
  onChunk: (text: string, isComplete: boolean) => void,
): Promise<void> {
  // validate API key and prompt
  const stream = await this.ai.models.generateContentStream({
    model: 'gemini-3.6-flash', // string currently configured in repository
    contents: prompt,
  });

  for await (const chunk of stream) {
    if (chunk.text) onChunk(chunk.text, false);
  }
  onChunk('', true);
}
```

This is a **simplified illustration** of the actual callback-based method; the real service also handles configuration and errors. The model ID is the configured string, **not a guarantee that the provider currently offers it**. Verify model availability against the Gemini API/account before claiming the integration works in deployment.

🟣 An RxJS `Observable` adapter could also be used, but it is **optional**. The original blueprint's RxJS implementation was a proposed alternative, not the checked repository implementation.

## 8.2 AI requests and two output targets

```mermaid
flowchart TD
  USER["User prompt / selected text"] --> UI["React: AI panel or context action"]
  UI --> EM["socket.emit('ai:prompt')"]
  EM --> GW["DocumentGateway"]
  GW --> AUTH["Check document access + rate limit"]
  AUTH --> SVC["AiService.generateContentStream"]
  SVC --> GEM["Gemini"]
  GEM --> CH["Stream chunks"]
  CH --> GW2["Gateway emits ai:stream_chunk"]
  GW2 --> TARGET{"Which UI target?"}
  TARGET -->|"Sidebar"| SIDE["Append text to AI response"]
  TARGET -->|"Inline"| INL["Accumulate replacement text"]
  INL --> EDIT["At completion, send doc:edit"]
  EDIT --> DB[("Normal edit / persistence flow")]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef server fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef ai fill:#fef3c7,stroke:#d97706,color:#78350f;
  classDef data fill:#ede9fe,stroke:#7c3aed,color:#4c1d95;
  classDef warn fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  class USER,UI,EM,TARGET,SIDE,INL client;
  class GW,AUTH,SVC,GW2,EDIT server;
  class GEM,CH ai;
  class DB data;
```

**Sidebar mode:** collect streamed text in AI response state; does not automatically replace document text.

**Inline mode:** combine the pre-selection text + streamed replacement + post-selection text, then send a final document edit after completion. This is **not a DOM Range-based rich-text replacement** in the current textarea editor.

**Potential issue:** if the document changes while Gemini is streaming, a replacement built from stale `pre/post` text can overwrite intervening edits. A production-grade solution should track source revision/selection and resolve changes before applying generated text.

## 8.3 Resilience and cost control

| Risk | Design response |
|---|---|
| Gemini key missing | Return a controlled error; never expose backend key in `VITE_*` vars |
| Provider outage / quota | Catch exceptions; inform requesting client via `system:error` |
| Excessive requests | 🟢 Current 5-second **per-socket** cooldown; 🟣 future per-user/shared limiter |
| One browser opens multiple sockets | Per-socket limit alone is easy to evade; identify authenticated users |
| Long requests | Consider timeout, cancellation, size/token limits, max concurrent streams |
| Usage charges | Verify quotas, billing, alerts, and provider limits from current account docs; don't hardcode unverified prices/tiers |

**Important distinction:** async streaming improves **perceived responsiveness**, but it does not guarantee lower model latency or zero blocking everywhere. Node's event loop still executes JavaScript callbacks, and external API latency remains.

---

# 9. Content moderation & interceptor pipeline

## 9.1 Target feature and current state

🟣 **Target Phase 4 capability:** evaluate content toxicity with a shared AI service, reject disallowed content **before broadcast or persistence**, and notify clients consistently.

🟢 **Observed repository state:** `backend/src/modules/common/interceptors/moderation.interceptor.ts` is a placeholder. The checked `AiService` implements streaming but **not** a completed toxicity-scoring method.

The target design is valid, but it should be integrated carefully: an interceptor is not a substitute for input validation, identity verification, workspace RBAC or explicit error mapping.

## 9.2 Recommended moderation path

```mermaid
flowchart TD
  IN["HTTP content request<br/>or Socket.IO event"] --> VALID["Validate payload + size"]
  VALID --> ID["Verify authenticated identity"]
  ID --> RBAC["Check workspace/document permissions"]
  RBAC --> SCOPE{"Content-bearing action?"}
  SCOPE -->|"No"| HANDLE["Execute allowed action"]
  SCOPE -->|"Yes"| MOD["Moderation service<br/>Gemini / policy"]
  MOD --> SCORE{"Toxicity score > 0.8?"}
  SCORE -->|"Yes"| DENY["REJECT<br/>do not write or broadcast"]
  SCORE -->|"No"| HANDLE
  MOD -->|"API failure / invalid score"| POLICY["Explicit failure policy"]
  POLICY --> DENY
  DENY --> ERR["HTTP error or WS system:error<br/>MODERATION_BLOCKED"]
  HANDLE --> OUT["Broadcast / persist / respond"]

  classDef normal fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef good fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef risk fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  classDef ai fill:#fef3c7,stroke:#d97706,color:#78350f;
  class IN,VALID,ID,RBAC,SCOPE,SCORE normal;
  class HANDLE,OUT good;
  class DENY,ERR,POLICY risk;
  class MOD ai;
```

**Threshold definition:** the team task says **“exceeds 0.8”**, so this document uses **`score > 0.8`**. If the product instead decides `>= 0.8`, document and test that exact boundary consistently. An AI-produced toxicity score is a heuristic, **not a calibrated probability or proof of safety**.

## 9.3 Implementation design notes

- **Inspect the actual payload:** the current document text is nested in `changes.text` (an array of lines). A generic interceptor checking only `body.content` or `wsData.content` misses `doc:edit`.
- **Scope moderation:** avoid running a Gemini request for unrelated routes like `GET /workspace` or every cursor/typing event. Apply it only to relevant content-bearing handlers (or opt-in metadata).
- **Validate first:** malformed JSON, missing fields, huge arrays and oversized prompts should be rejected before any expensive Gemini call.
- **Structured model response:** request a small schema (for example `{ score: number }`), parse and validate it, clamp/check the 0–1 range, and handle unknown/unparseable replies as errors—not silently as `0`.
- **Choose a failure policy:** for protected writes, a conservative target is to reject/defer the write if moderation fails rather than reporting a fake safe score; product requirements may choose differently.
- **Avoid logging user content:** record outcome/metadata/latency rather than printing raw potentially private/toxic text into logs.
- **Respond correctly by transport:** HTTP may return 4xx; Socket.IO should emit the project's `system:error` shape with `code: 'MODERATION_BLOCKED'`. A bare `WsException` does **not automatically guarantee** this exact event format; use tested error handling/filters.
- **Cost/latency trade-off:** moderating an **entire full-text snapshot on every keystroke** is likely too slow and expensive. The team must choose batching/commit-level moderation or another explicit protocol. If the requirement is to prevent even transient broadcast of toxic text, moderation must occur **before** any broadcast, affecting latency/UX.

### Shared ownership

```mermaid
flowchart LR
  CHAT["Person 2<br/>Chat messages"] -.-> MOD["Person 1<br/>Shared Moderation API"]
  DOC["Person 1<br/>Document writes"] -.-> MOD
  MOD --> GEM["Gemini / policy"]
  MOD --> RES["Allow / Reject + reason"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef api fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef ext fill:#fef3c7,stroke:#d97706,color:#78350f;
  class CHAT,DOC client;
  class MOD,RES api;
  class GEM ext;
```

---

# 10. Authentication & authorization

## 10.1 Identity vs permission

| Question | Owner / component | Meaning |
|---|---|---|
| **Who is making this request?** | Person 4 authentication / JWT | Establishes verified identity |
| **What can that user do in this workspace?** | Person 3 `PermissionsService` | Resolves membership and RBAC |
| **What operation is being requested?** | Person 1 `DocumentGateway` / controllers | Applies correct permission per action |

🔴 Until Person 4's authentication is integrated, a query parameter such as `?user=1` and a client-provided `userId` are **test identities, not secure authentication**.

## 10.2 Roles

| Document operation | ADMIN | EDITOR | VIEWER | Non-member |
|---|:---:|:---:|:---:|:---:|
| Join/read document | ✅ | ✅ | ✅ | ❌ |
| Edit document | ✅ | ✅ | ❌ | ❌ |
| Rename document | ✅ | ✅ | ❌ | ❌ |
| Create document | ✅ | ✅ | ❌ | ❌ |
| Delete document | ✅ | ❌ | ❌ | ❌ |
| Use read-only AI assistant | ✅ | ✅ | ✅* | ❌ |

`*` **Current checked policy:** AI requests use a read-access check, not write permission. Applying AI output back into a document must still pass edit authorization.

## 10.3 Target authenticated Socket.IO lifecycle

```mermaid
sequenceDiagram
  participant UI as React Socket.IO client
  participant AUTH as JWT verification
  participant GW as DocumentGateway
  participant PERM as PermissionsService
  participant DB as PostgreSQL

  UI->>GW: Connect (auth token / supported credential)
  GW->>AUTH: Verify JWT signature, expiry, claims
  alt invalid token
    GW-->>UI: Reject connection
  else authenticated
    AUTH-->>GW: authenticated userId
    GW->>GW: client.data.user = verified user
    UI->>GW: doc:join(documentId)
    GW->>PERM: canReadDocument(userId, documentId)
    PERM->>DB: lookup document + membership
    alt denied
      GW-->>UI: system:error (UNAUTHORIZED)
    else allowed
      GW-->>UI: doc:sync + room:presence
    end
  end
```

**Browser detail:** Socket.IO's client `auth` option is a common way to transmit handshake credentials. Browsers generally cannot set arbitrary headers on a native WebSocket upgrade; do **not** assume an `Authorization` header can always be added by frontend code. The final choice must match Person 4's authentication transport and CSRF/cookie policy.

**Security rule:** the server should use `client.data.user.id` populated **after JWT verification**, not `payload.userId`. Server-side room membership alone is **not** permission verification. Re-check permissions for writes and important actions, especially if roles can change during an active session.

---

# 11. Testing & evaluation

## 11.1 Current-vs-target checklist

| Capability | Repository observation / target |
|---|---|
| React + NestJS + PostgreSQL wired | 🟢 Implemented architecture |
| Prisma models + migrations + seed | 🟢 Present |
| Document join/edit/rename/presence/cursor events | 🟢 Implemented; test behavior |
| Permission-aware document gateway | 🟢 Present in reviewed code, but identity still simulated |
| Gemini streaming service | 🟢 Implemented in code; provider/model availability requires runtime check |
| Runtime Socket.IO DTO validation | 🟣 Phase 4 target |
| Shared toxicity scoring and moderation interceptor | 🟣 Phase 4 target |
| JWT login/signup and verified Socket.IO identity | 🟣 Person 4 integration target |
| Document CRUD REST controller/sidebar API | 🟣 Integration target |
| NGINX/TLS reverse proxy | 🟣 Deployment target |
| Conflict-free concurrent editing (CRDT/OT) | 🟠 Not demonstrated by current snapshot approach |
| Automated end-to-end suite | 🟣 Evaluation/integration target |

A clean TypeScript build only proves the code **compiles**. It does not prove that runtime dependencies, permissions, database state, external APIs, or browser behavior are correct.

## 11.2 Useful local commands

```bash
# Check running containers
docker compose ps

# Check backend application runtime
docker compose logs backend --tail=100

# Build/type-check both sides
docker compose exec backend npm run build
docker compose exec frontend npm run build

# Sync Prisma client, migrations and development fixtures
docker compose exec backend npx prisma generate
docker compose exec backend npx prisma migrate deploy
docker compose exec backend npx prisma db seed

# Test the Socket.IO polling handshake
curl -i 'http://localhost:3000/socket.io/?EIO=4&transport=polling'
```

**Important:** run `db seed` only in a development database that is safe to reset. A running Docker container can still contain a failing `nest --watch` process; inspect logs and test the actual endpoint.

## 11.3 Critical regression scenarios

| Test | Expected result |
|---|---|
| Admin opens a seeded document | Read, edit, rename allowed |
| Editor opens the same document | Read/edit/rename allowed |
| Viewer opens the document | Read allowed, textarea/title read-only, backend rejects writes |
| Non-member tries to join | Rejected; document content is not leaked |
| Two tabs use same account | Closing one doesn't remove remaining tab's presence |
| User refreshes after >2 s of no typing | Saved text returns from PostgreSQL |
| Concurrent users edit | Document limitations are visible/understood; no false claim of CRDT correctness |
| Invalid `doc:edit` payload | DTO rejects before handler or DB interaction |
| Unauthorized `doc:rename` | No DB write and no broadcast |
| Moderated content above threshold | Rejected **before** persistence/broadcast, error delivered |
| Gemini fails / quota reached | Controlled error, no backend crash |
| Unknown/untrusted JWT | Socket handshake denied |
| Workspace membership/role changes | Permissions reflect new role on subsequent operations |
| Clean build + smoke checks | Both TypeScript builds pass and app starts |

## 11.4 Evaluation explanation: the complete request lifecycle

```mermaid
flowchart TD
  CLICK["User interaction"] --> REACT["React state / event handler"]
  REACT --> TRANSPORT{"Transport?"}
  TRANSPORT -->|"REST"| CTRL["NestJS Controller"]
  TRANSPORT -->|"Realtime"| GATE["Socket.IO Gateway"]
  CTRL --> RULES["Identity + RBAC + validation"]
  GATE --> RULES
  RULES --> SERVICE["Domain Service"]
  SERVICE --> STORE["Prisma + PostgreSQL"]
  SERVICE --> MODEL["Gemini, if needed"]
  STORE --> RESULT["Result / event / error"]
  MODEL --> RESULT
  RESULT --> UI["React updates UI"]

  classDef client fill:#dbeafe,stroke:#2563eb,color:#1e40af;
  classDef service fill:#dcfce7,stroke:#16a34a,color:#14532d;
  classDef protect fill:#fee2e2,stroke:#dc2626,color:#7f1d1d;
  classDef db fill:#ede9fe,stroke:#7c3aed,color:#4c1d95;
  classDef ai fill:#fef3c7,stroke:#d97706,color:#78350f;
  class CLICK,REACT,TRANSPORT,UI client;
  class CTRL,GATE,SERVICE,RESULT service;
  class RULES protect;
  class STORE db;
  class MODEL ai;
```

---

# 12. Systems-engineering connections

The original text used C/C++ and operating-system analogies extensively. Some are useful to build intuition, but they are **analogies—not literal equivalences**. The table below keeps the accurate ideas and removes misleading ones.

| Web concept | Useful systems concept | Correct boundary of the analogy |
|---|---|---|
| Socket.IO/Node I/O | Event loop and OS I/O readiness (e.g. epoll) | Socket.IO is a high-level protocol/library; it does not map 1:1 to an `epoll` call |
| `useRef` | Persistent mutable reference | It may contain a DOM node **or any value**; it is not a raw `void*` and updating it doesn't trigger React renders |
| Docker containers | Linux namespaces, cgroups, layered images | `chroot` alone is not a security-equivalent model; layers are not shared `.so` libraries |
| NestJS modules | Modules/interfaces/dependency injection | Modules are **runtime JS/Nest constructs**, not C static archives or separately linked binaries |
| Prisma transaction | SQL ACID transaction | It is **not** a single CPU compare-and-swap instruction; isolation and concurrency behavior depend on DB semantics |
| Per-socket cooldown | Basic throttling | A timestamp-based cooldown is **not automatically** a token-bucket/leaky-bucket algorithm |
| Pending saves | In-memory debounce queue | It is **not** PostgreSQL WAL or durable disk write buffering |
| Shared TypeScript interfaces | Compile-time contracts | Interfaces do **not** define stable binary memory layout like a C ABI and do not validate arbitrary network JSON |
| Moderation interceptor | Middleware / cross-cutting processing | It runs inside the application, not at kernel packet-filter level; scope and execution ordering matter |
| HTTP vs WebSocket | Request/response vs persistent event channel | Socket.IO adds reconnection, rooms and optional polling transport on top |

### The three most important boundaries

```text
TypeScript types       ≠ runtime payload validation
Socket room membership ≠ verified identity or authorization
DB transaction         ≠ conflict-free collaborative editing
```

---

# 13. One-page memory sheet

## Frontend

> **What does the user see and interact with?**

`Components → JSX → props → state → events → render → DOM`

`useEffect → external subscriptions` · `useRef → persistent mutable values` · `Router → URL` · `Socket.IO/fetch → backend communication`

## Backend

> **What is the application allowed to do?**

`Module → Controller / Gateway → Guard + validation → Service → Prisma / Gemini`

`Controller = HTTP` · `Gateway = Socket.IO` · `Service = domain logic` · `PermissionsService = RBAC`

## Database

> **What must exist permanently, and how is it related?**

`Prisma schema → migration → PostgreSQL tables / constraints`

`User ↔ Membership ↔ Organization` · `Organization → Document → DocumentRevision`

## Realtime

> **How do edits reach other users?**

`textarea onChange → local state → doc:edit → gateway → RBAC → doc:sync → other clients`

`gateway pendingSaves → 2-second debounce → Prisma transaction → database`

## AI + safety

> **How does generation and screening work?**

`ai:prompt → gateway → AiService → Gemini stream → ai:stream_chunk → UI`

`Validated input → verified identity → RBAC → moderation → allow/reject → write/broadcast`

## Final end-to-end picture

```mermaid
flowchart LR
  R["React<br/>UI + state"] <-->|"HTTP / Socket.IO"| N["NestJS<br/>business rules"]
  N <-->|"Prisma"| D[("PostgreSQL")]
  N <-->|"Gemini SDK"| A["Gemini AI"]
  J["JWT auth<br/>target"] -.-> N
  M["Moderation<br/>target"] -.-> N

  classDef f fill:#dbeafe,stroke:#2563eb,color:#1e40af,stroke-width:2px;
  classDef b fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px;
  classDef d fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px;
  classDef a fill:#fef3c7,stroke:#d97706,color:#78350f,stroke-width:2px;
  classDef t fill:#f5f3ff,stroke:#7c3aed,color:#581c87,stroke-dasharray:5 4;
  class R f;
  class N b;
  class D d;
  class A a;
  class J,M t;
```

**Soutenance-ready summary:**

> **DocFlow is a React and TypeScript collaborative workspace backed by a NestJS modular monolith. REST handles conventional resource operations; Socket.IO handles realtime document editing, presence and AI streaming. Prisma persists workspaces, documents and revision snapshots in PostgreSQL. Workspace RBAC protects document operations; JWT authentication and content moderation complete the target security model.**

---

## Reference pointers

- [Project repository](https://github.com/Marouanelaamiri/ft_transcendence)
- [`DocumentGateway`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/backend/src/modules/documents/document.gateway.ts)
- [`DocumentService`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/backend/src/modules/documents/document.service.ts)
- [`AiService`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/backend/src/modules/ai/ai.service.ts)
- [`PermissionsService`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/backend/src/modules/permissions/permissions.service.ts)
- [`schema.prisma`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/backend/prisma/schema.prisma)
- [`shared-websocket-types.ts`](https://github.com/Marouanelaamiri/ft_transcendence/blob/main/shared/types/shared-websocket-types.ts)
- [NestJS documentation](https://docs.nestjs.com/)
- [React documentation](https://react.dev/)
- [Socket.IO documentation](https://socket.io/docs/v4/)
- [Prisma documentation](https://www.prisma.io/docs)

> **Rendering note:** The colored graphs use GitHub-compatible **Mermaid** code blocks (`classDef` styling). They render in GitHub Markdown preview and many Markdown editors with Mermaid support. In plain-text viewers, the diagram source remains readable but colors will not display.

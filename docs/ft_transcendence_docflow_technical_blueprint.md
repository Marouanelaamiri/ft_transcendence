# DocFlow — Full-Stack Technical Blueprint

Architecture, implementation boundaries and presentation reference · 25 October 2026

## 1. Scope and evidence

This reference describes `Marouanelaamiri/ft_transcendence`, branch `malaamir`,
at commit [`14cd50d3`](https://github.com/Marouanelaamiri/ft_transcendence/commit/14cd50d3c585a47b4c231076cb18cae9fa89a6e2),
plus the delivered `person1-reliability-fixes-compatible.patch`.

**The reliability behavior below assumes that patch has been applied.** The
remote branch was still at `14cd50d3` when checked for this update. Patch
application and operation on the user's machine have not been independently
confirmed. Earlier Step 6B protections are already present in that commit.

| Status                        | Meaning                                                         |
| ----------------------------- | --------------------------------------------------------------- |
| Repository                    | Observed in the reviewed pushed source                          |
| Reliability patch             | Implemented and locally tested in the delivered patch           |
| Live validation pending       | Requires the user's running containers, credentials or browsers |
| Team work outside this review | Its presence or schema does not certify completion              |

The two companion documents have different purposes: the **memory sheet** is
for quick revision; the **end-to-end flow guide** explains execution with examples.

## 2. What the project does

DocFlow is a collaborative workspace application. Users authenticate, open a
workspace, create or select a document, edit its text with collaborators and
request AI writing assistance. Workspace membership determines document access.

React displays and updates the interface. NestJS checks requests and coordinates
the work. Prisma accesses PostgreSQL. A separate local classifier screens AI
prompts, and Gemini generates the allowed responses.

```mermaid
flowchart TD
  Browser["React browser application"] --> Proxy["NGINX development proxy"]
  Proxy --> Vite["Vite frontend server"]
  Proxy --> Nest["NestJS HTTP and Socket.IO"]
  Nest --> Prisma["Prisma Client"]
  Prisma --> DB["PostgreSQL"]
  Nest --> Mod["Local moderation service"]
  Nest --> Gemini["Gemini API"]
```

The main backend is a **modular monolith**: one NestJS application organized
into modules. Moderation is a separate process/container. A NestJS module is
not an independently deployed microservice.

## 3. Layer and team boundaries

| Layer            | Responsibility                                                          | Does not establish                              |
| ---------------- | ----------------------------------------------------------------------- | ----------------------------------------------- |
| React            | UI, temporary state, browser events and displaying results              | Server permission to read or write              |
| HTTP / Socket.IO | Carry requests and events                                               | Trust in client-provided identity               |
| NestJS           | Authentication integration, authorization, validation and orchestration | Permanent storage for in-memory maps            |
| Prisma           | Queries and database transactions                                       | Conflict-free collaborative text merging        |
| PostgreSQL       | Committed data, relations and constraints                               | Delivery of edits to browsers                   |
| Local moderation | Toxicity classification of AI prompts                                   | Guaranteed safety or complete output moderation |
| Gemini           | Generated text delivered in chunks                                      | Permission to modify a document                 |

| Owner    | Main responsibility                                                       | Integration used by Person 1                                     |
| -------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Person 1 | Documents, realtime collaboration, AI, streaming, limiting and moderation | Gateway, document services, editor UI                            |
| Person 2 | Chat, social features and notifications                                   | Separate scope; no claim that chat consumes this moderation path |
| Person 3 | Workspaces, memberships, permissions and shared database design           | `PermissionsService`, roles and membership removal               |
| Person 4 | Authentication, accounts and related user features                        | Existing `JwtStrategy`, login result and `AuthContext`           |

The reliability patch adds a narrow integration in the workspace module/service
to notify the document gateway after a successful membership removal. It also
enables shutdown hooks and postpones Prisma disconnection. It does not replace
the teammate's JWT strategy or add a database migration.

## 4. Runtime and infrastructure

| Address or service             | Current development role                           |
| ------------------------------ | -------------------------------------------------- |
| `http://localhost:8080`        | NGINX entry point                                  |
| `/` through NGINX              | Proxies to the Vite frontend on `frontend:5173`    |
| `/api/documents` through NGINX | Proxies to backend `/documents`                    |
| `/api/workspace` through NGINX | Proxies to backend `/workspace`                    |
| `/socket.io/`                  | Proxies the Socket.IO connection to `backend:3000` |
| `database:5432`                | PostgreSQL address inside the Compose network      |
| `moderation:3001/check`        | Internal moderation HTTP endpoint                  |

The current NGINX configuration serves development traffic over HTTP and proxies
Vite; it is not a verified production TLS/static-build deployment. A `VITE_*`
variable becomes browser-visible configuration. Gemini keys, JWT signing secrets
and database credentials belong on the backend, never in browser code.

Backend configuration includes `DATABASE_URL`, `JWT_SECRET` and
`GEMINI_API_KEY` or `GOOGLE_API_KEY`. `MODERATION_URL` can override the internal
moderation address. `VITE_BACKEND_URL` can override the socket destination;
otherwise the socket uses the browser origin. The document HTTP helper uses
`/api/documents`, so direct Vite access does not automatically provide the same
API proxy as port 8080.

## 5. Frontend file map and state

Paths in this table start at `frontend/src/`.

| File or directory                                                      | Role                                                                                              |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `App.tsx`                                                              | Routes `/login`, `/register`, workspace pages and `/document/:documentId`; `/` redirects to login |
| `context/AuthContext.tsx`                                              | `useReducer` and Context store the signed-in user and access token in memory                      |
| `pages/ProtectedRoute.tsx`                                             | Controls frontend access to protected views                                                       |
| `features/documents/components/realtime/index.tsx`                     | Composes the three-panel editor and its hooks                                                     |
| `features/documents/components/hooks/useSocket.ts`                     | Owns a socket for the active login session                                                        |
| `features/documents/components/hooks/useLiveEditorSocket.ts`           | Joins rooms, handles document events, AI lifecycle and save status                                |
| `features/documents/components/LiveEditor/components/Sidebar.tsx`      | Lists, creates, renames and deletes documents through HTTP                                        |
| `features/documents/components/LiveEditor/components/EditorCanvas.tsx` | Textarea, title, collaborators, cursors, context actions and save status                          |
| `features/documents/components/LiveEditor/components/AiAssistant.tsx`  | AI panel composition                                                                              |
| `features/documents/components/ai/PromptBox.tsx`                       | Prompt input and submit state                                                                     |
| `features/documents/components/ai/StreamView.tsx`                      | Progressive AI response display                                                                   |
| `features/documents/components/api/documents.api.ts`                   | Document requests with bearer authentication                                                      |
| `features/documents/components/utils/`                                 | Caret coordinates, user colors and shared editor theme                                            |

The editor is a controlled **plain-text textarea**, not a rich-text editor.
`useState` drives visible values. `useRef` keeps mutable request IDs, timers,
selection context and accumulators without requiring a render for each assignment.
Effects install socket listeners and remove the same listeners during cleanup.

The document and AI sidebars share the editor theme. Header controls hide or
reopen them. Hidden panels remain mounted, preserving search and prompt drafts.
This is different from conditionally unmounting the component.

Auth is intentionally **memory-only**. Reloading the application loses that
React auth state and requires signing in again; opening a separate tab does not
automatically inherit it. The code does not use `?user=1`, `sessionStorage` or
`localStorage` as the document identity source. `useSocket` retires the previous
socket on account/token changes and disconnects on cleanup.

## 6. Backend file map and module wiring

Paths start at `backend/`.

| File                                                | Role                                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `src/main.ts`                                       | Creates NestJS, configures HTTP validation/CORS and, with the patch, shutdown hooks |
| `src/modules/documents/document.module.ts`          | Registers the document controller, gateway, service and socket guard                |
| `src/modules/documents/guards/ws-jwt-auth.guard.ts` | Reuses Passport JWT validation, loads the user and checks socket expiry             |
| `src/modules/documents/document.gateway.ts`         | Socket handshake middleware, rooms, edits, buffers, saves and AI orchestration      |
| `src/modules/documents/document.service.ts`         | Document CRUD, text/revision persistence and in-memory presence/session tracking    |
| `src/modules/documents/document.controller.ts`      | Authenticated document REST endpoints                                               |
| `src/modules/documents/dto/`                        | Runtime rules for HTTP and socket payloads                                          |
| `src/modules/permissions/permissions.service.ts`    | Looks up membership and role permissions                                            |
| `src/modules/ai/ai.service.ts`                      | Gemini SDK initialization and cancellable streaming adapter                         |
| `src/modules/ai/moderation.service.ts`              | Calls the moderation container and validates its result                             |
| `prisma/prisma.service.ts`                          | Shared database client and connection lifecycle                                     |
| `prisma/schema.prisma`                              | Persistent models, relations and constraints                                        |

`DocumentModule` imports Prisma, AI, permissions and auth modules. With the
reliability patch it exports its gateway; `WorkspaceModule` imports that module
so `WorkspaceService` can revoke existing document access. Nest resolves the
provider dependency; the workspace service does not construct a second gateway.

## 7. Authentication and authorization

Registration hashes the password with Argon2id. Login verifies the hash and
returns `access_token` plus user details. The current JWT configuration sets a
15-minute expiry. `AuthContext` receives the login result.

HTTP requests carry `Authorization: Bearer <token>`. The browser socket sends
`auth: { token: accessToken }`. The socket guard also accepts a valid bearer
handshake header from clients able to send one. Conflicting credentials are
rejected; query-string identities are not trusted.

The gateway's `afterInit()` installs `server.use(...)` middleware and calls
`WsJwtAuthGuard.authenticate()` **before accepting the Socket.IO connection**.
The guard delegates verification to the existing Passport `jwt` strategy,
checks a valid expiry and loads the user from PostgreSQL. Only then is
`client.data.user = { id, name, expiresAt }` stored.

`@UseGuards(WsJwtAuthGuard)` protects later gateway handlers. It is not a
replacement for handshake middleware. An expiry timer disconnects an idle
expired socket as well. Identity verification and document authorization remain
separate decisions.

| Document operation     | ADMIN | EDITOR | VIEWER | Non-member |
| ---------------------- | :---: | :----: | :----: | :--------: |
| Read / join            |  Yes  |  Yes   |  Yes   |     No     |
| Create / edit / rename |  Yes  |  Yes   |   No   |     No     |
| Delete                 |  Yes  |   No   |   No   |     No     |
| Sidebar AI question    |  Yes  |  Yes   |  Yes   |     No     |
| Inline AI replacement  |  Yes  |  Yes   |   No   |     No     |

The UI's read-only state helps the user; backend checks enforce permission.
Legacy payload `userId` fields are retained for compatibility but do not prove
identity. The gateway derives the acting user from the authenticated socket and
its server-side document session.

## 8. Contracts and validation

`shared/types/shared-websocket-types.ts` supplies interfaces and typed event
maps to both applications. Interfaces are erased by compilation. Runtime input
is checked by DTO classes, `class-validator`, nested transformation and the
gateway's `ValidationPipe`.

The pipe uses `whitelist`, `forbidNonWhitelisted` and `transform`. Invalid socket
payloads raise `WsException('Invalid WebSocket payload')`, normally delivered
through Socket.IO's Nest exception path. Do not claim that every validation
failure is a custom `system:error`; the gateway explicitly emits that event for
its own operation errors.

| Direction       | Event                       | Purpose                                            |
| --------------- | --------------------------- | -------------------------------------------------- |
| Client → server | `doc:join`                  | Request authorized access and initial state        |
| Client → server | `doc:leave`                 | Leave the server-tracked document                  |
| Client → server | `doc:edit`                  | Submit a complete document as `changes.text` lines |
| Client → server | `doc:rename`                | Save the title                                     |
| Client → server | `cursor:move`               | Submit line/character caret coordinates            |
| Client → server | `doc:typing`                | Advisory typing notification                       |
| Client → server | `ai:prompt`                 | Submit prompt, mode and request ID                 |
| Server → client | `doc:sync`                  | Initial state or another socket's document update  |
| Server → client | `room:presence`             | Deduplicated active account list                   |
| Server → client | `cursor:sync`, `doc:typing` | Collaborator feedback                              |
| Server → client | `doc:rename`                | Persisted title notification                       |
| Server → client | `ai:stream_chunk`           | Request-tagged text chunk or completion            |
| Server → client | `system:error`              | Operation, AI, expiry or access-removal error      |
| Server → client | `doc:save_status`           | Patch: `pending`, `saving`, `saved` or `error`     |

Room names are document IDs in the default namespace. No `/documents` namespace
or `doc:<id>` prefix is required by the current implementation.

## 9. Joining, presence and access removal

`handleJoin()` loads the document, checks workspace read permission and document
edit permission, then joins the room and records the server session. It
broadcasts presence and sends initial `doc:sync`, including `title` and `canEdit`.

`pendingContents` supplies newer accepted text that has not reached PostgreSQL.
`joiningDocuments` retains a current snapshot through asynchronous join checks.
`joinAttempts` ensures that an old lookup cannot finish a join after a leave,
disconnect or newer join. Authentication is checked again after the awaits.

`DocumentService.clientMap` associates socket IDs with a document/user session.
`roomPresences` deduplicates accounts. Closing one of two tabs does not remove
the account's presence while its other tab remains in that room.

The reliability patch's `revokeWorkspaceAccess()` runs after
`WorkspaceService.removeMember()` successfully deletes the membership. It
invalidates that user's pending joins, removes affected document sessions and
room subscriptions, cancels AI, emits `ACCESS_REVOKED` and refreshes presence.
The frontend clears document/AI state and disables editing. The transport
connection can remain open for access to other permitted documents.

This immediate notification covers that application membership-removal path.
Direct SQL deletion, every possible role-change path and multiple backend
replicas are not automatically covered by that hook. Write permissions are
still queried per action; a role change is not a guarantee that an already-open
UI immediately refreshes its `canEdit` display.

## 10. Editing, ordering and database saves

The client updates local text and emits `doc:edit` immediately. There is no
verified client-side typing debounce. The gateway checks its document session,
queries edit permission and, with the reliability patch, rechecks the exact
session object, room, connection and JWT after that await.

It then stores the accepted full text in `pendingContents`, broadcasts
`doc:sync` through `client.to(documentId)` and resets the two-second save timer.
The sender already has its local text; its other tabs still receive the event.
Save-status events target the room, including the sender.

| Gateway state                          | Purpose                                                  |
| -------------------------------------- | -------------------------------------------------------- |
| `pendingSaves`                         | Per-document debounce/retry timers                       |
| `pendingContents`                      | Latest accepted text and current write/failure state     |
| `saveQueues`                           | Serialize database writes per document                   |
| `joiningDocuments`                     | Keep joining clients' initial text current during awaits |
| `joinAttempts`                         | Invalidate obsolete room joins                           |
| `expiryTimers`                         | Disconnect idle sockets when JWTs expire                 |
| `aiRateLimitMap`                       | Per-user AI cooldown timestamps                          |
| `activeAiRequests`, `socketAiRequests` | Active request ownership and cancellation                |

`DocumentService.updateDocumentText()` uses one Prisma transaction to update
`Document.content` and insert `DocumentRevision.content`. Both commit or neither
commits. A revision is a stored content snapshot, not a network conflict counter
and not necessarily one record per keystroke.

### Accepted concurrency policy

The **last full snapshot accepted by the gateway replaces the previous one**.
This is last-write-wins. It is not a guarantee that the fastest connection wins;
asynchronous authorization affects when a snapshot is accepted.

Example: both users start with `Hello`. A submits `Hello!`; B submits `Hello team`.
If B's snapshot is accepted last, the resulting content is `Hello team`; the
exclamation mark is not merged. `changes.from` and `changes.to` are not applied
as operational text patches. The implementation does not promise OT/CRDT merging.

The save queue prevents a slow older database write from finishing after and
overwriting a newer queued write. It preserves save ordering; it does not merge
concurrent text. Typing indicators and textarea `readOnly` are advisory UI
behavior, not server-side pessimistic locks.

### Reliability behavior

After a failed save, the patch schedules up to **three retries** at **1, 2 and
4 seconds** after failures. Database query time is additional. The editor shows
a persistent unsaved message. Exhaustion retains text in memory and asks the
user to keep a copy and edit again to retry. A new edit starts an attempt for
the latest content; a successful current save clears the warning.

Graceful shutdown stops new work, cancels AI, clears timers and attempts to
flush pending documents with an **8-second total deadline**. Prisma disconnects
in `onApplicationShutdown()`, after module destroy hooks finish. The patch
enables NestJS shutdown hooks so supported termination signals can invoke this.

These buffers are not a durable queue or PostgreSQL WAL. A crash, SIGKILL,
undelivered termination signal or unavailable database can still lose content
that was never committed. Room-level save status is not a per-edit durable receipt.

## 11. Persistent data model

| Model              | Important fields and relationships                                            |
| ------------------ | ----------------------------------------------------------------------------- |
| `User`             | `id`, `name`, unique `email`, `passwordHash`, optional avatar and 2FA fields  |
| `Organization`     | Workspace model: `id`, `name`, `icon`, timestamps                             |
| `Membership`       | User/workspace join row, `role`; unique `(userId, workspaceId)`               |
| `Document`         | `id`, `title`, `content`, `updatedAt`, `authorId`, `workspaceId`              |
| `DocumentRevision` | Document ID, content snapshot, creation time; cascades with document deletion |
| `Invitation`       | Workspace, email, role, unique token, expiry and invitation status            |
| `Message`          | Schema for workspace messages; not proof that Person 2's chat is integrated   |

```mermaid
erDiagram
  User ||--o{ Membership : holds
  Organization ||--o{ Membership : includes
  Organization ||--o{ Document : contains
  User ||--o{ Document : authors
  Document ||--o{ DocumentRevision : records
  Organization ||--o{ Invitation : issues
```

`workspaceId` is the stored workspace foreign key; `workspaceId` is used by some API
parameters. Prisma's schema, generated client and migration history have
different jobs. Generating the client does not apply a migration. Seeding inserts
development fixtures; it does not make a mock browser identity authenticated.
Do not assume all schema relations use cascading deletion.

## 12. REST resource operations

The following are backend routes; NGINX exposes them under `/api`.

| Method and path                  | Operation                       | Required document/workspace permission |
| -------------------------------- | ------------------------------- | -------------------------------------- |
| `GET /documents?workspaceId=...` | List document summaries         | Read workspace                         |
| `GET /documents/:id`             | Load document including content | Read workspace                         |
| `POST /documents`                | Create an empty document        | ADMIN or EDITOR                        |
| `PATCH /documents/:id`           | Rename title                    | ADMIN or EDITOR                        |
| `DELETE /documents/:id`          | Delete document                 | ADMIN                                  |

The PATCH endpoint updates the title; it is not a general REST text-save endpoint.
Editor text saves use the socket path. HTTP and socket title changes notify open
editors only after successful persistence. The document's `authorId` comes from
the authenticated HTTP request when it is created.

## 13. AI moderation and streaming

The browser assigns a `requestId` using `crypto.randomUUID()`. The DTO validates
that ID, document ID, legacy user field, prompt and mode. Prompts have a
20,000-character application limit; this is not a provider token count.

The gateway checks its server session, reserves an active request **per user**
before awaiting permissions, checks read permission and requires edit permission
for inline mode. It applies a **five-second per-user cooldown** across tabs and
reconnects. Another account has its own slot and cooldown. The maps are local
to this backend process, not a distributed/global account quota system.

All accepted AI modes go through `ModerationService.check()` before Gemini.
The service calls the local `/check` endpoint, combines request cancellation
with a five-second timeout and validates the returned object and finite score.

The moderation container uses `@huggingface/transformers`,
`Xenova/toxic-bert`, `device: 'cpu'` and `dtype: 'q8'`. CPU selects the execution
device; q8 requests quantized weights. The service returns the highest-scoring
toxicity category. A score **strictly greater than 0.8** blocks the request.
This is a model score, not proof of safety or measured classifier accuracy.

| Moderation outcome                               | Gateway behavior                                  |
| ------------------------------------------------ | ------------------------------------------------- |
| Allowed                                          | Call Gemini                                       |
| Blocked                                          | Emit `MODERATION_BLOCKED`; do not call Gemini     |
| Timeout, unavailable service or invalid response | Fail closed; emit an error and do not call Gemini |

Moderation screens **AI prompts**, including inline instructions/selected text.
It does not screen every `doc:edit`, every document title, generated output or
Person 2's chat. The placeholder `ModerationInterceptor` is not the active path.
No implemented global Gemini moderation interceptor should be claimed.

`AiService.streamAiResponse(prompt, onChunk, signal)` uses `GoogleGenAI` from
`@google/genai`. It forwards chunks through the callback; the gateway emits them
only while the job still belongs to the current user/socket/document session.
The configured model string is `gemini-3.6-flash`; availability for the actual
account remains a live check, not a verified provider promise.

Each chunk/error is tagged with document/request IDs so the frontend ignores
stale results. The request has a **60-second overall deadline**. Leave, rejoin,
disconnect, expiry, access removal and shutdown cancel the associated work.
Abort signals stop local requests/forwarding; they do not guarantee that the
provider stops server-side computation or billing.

## 14. Sidebar output and inline preview

Sidebar chunks append to `aiResponse`; they do not automatically save a document.
Inline actions capture text before/after a selection and accumulate replacement
text. In the reliability patch, chunks update `inlinePreview`, while underlying
`documentText` continues tracking ordinary accepted/collaborator state.

On successful completion, the preview becomes document state and one full
`doc:edit` is emitted. On failure, the preview is discarded, exposing the latest
underlying text. This avoids saving a half-generated replacement and avoids
restoring an obsolete snapshot over a collaborator's received edit.

A completed inline replacement still follows last-write-wins: its captured
selection context can replace intervening edits. Local `readOnly` behavior
does not create a document-wide AI lock on the server.

## 15. Verification and remaining work

The delivered source passed local backend/frontend builds and regression tests
with simulated database/provider dependencies, including real NestJS/Socket.IO
integration cases. Two older unit fixtures were adjusted to model real socket
data and stable server session objects. The reliability patch adds dedicated
tests and instructions in `docs/PERSON1_RELIABILITY_PATCH.md`.

| Check                     | Required evidence                                                                    |
| ------------------------- | ------------------------------------------------------------------------------------ |
| Handshake and permissions | Missing/invalid/expired credentials rejected; roles enforced                         |
| Collaboration             | Two accounts, multiple tabs, cursor/presence and accepted last-write-wins            |
| Live persistence          | Saved text survives reload/restart; outage warning/recovery checked                  |
| Revocation                | Removed member's open tabs receive no later document edits                           |
| Inline failure            | Preview discarded without saving incomplete text                                     |
| Delayed permissions       | Leave/disconnect/rejoin/expiry prevents stale writes                                 |
| Gemini                    | Real credentials/model produce chunks and completion                                 |
| Moderation                | Real container works; representative examples assessed for false positives/negatives |

Local builds and mocks do not certify live PostgreSQL, Gemini availability,
moderation accuracy, visual browser behavior or the whole team's evaluation.
The completion label is **implementation complete, final validation pending**
until the user's checks pass.

## 16. Presentation wording and source index

> DocFlow uses React for the interface, NestJS for authenticated HTTP and
> Socket.IO operations, and Prisma with PostgreSQL for committed data. Person 1
> implements document collaboration, presence, cursors and AI writing assistance.
> Documents use an explicit last-write-wins snapshot policy. AI prompts are
> checked by a local toxicity classifier before Gemini is called. Request IDs,
> cancellation and per-user limiting keep streamed responses tied to their
> originating request. The reliability patch adds access revocation, save retries,
> shutdown flushing and safe handling of failed inline previews.

Source paths in this document are relative to the repository root unless a
section states otherwise. Start code study with these references:

- [Reviewed repository snapshot](https://github.com/Marouanelaamiri/ft_transcendence/tree/14cd50d3c585a47b4c231076cb18cae9fa89a6e2)
- [Gateway at the reviewed commit](https://github.com/Marouanelaamiri/ft_transcendence/blob/14cd50d3c585a47b4c231076cb18cae9fa89a6e2/backend/src/modules/documents/document.gateway.ts)
- [Document service](https://github.com/Marouanelaamiri/ft_transcendence/blob/14cd50d3c585a47b4c231076cb18cae9fa89a6e2/backend/src/modules/documents/document.service.ts)
- [Schema](https://github.com/Marouanelaamiri/ft_transcendence/blob/14cd50d3c585a47b4c231076cb18cae9fa89a6e2/backend/prisma/schema.prisma)
- Delivered reliability patch and its instructions for behavior newer than that commit.

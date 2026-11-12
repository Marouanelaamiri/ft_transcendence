# DocFlow — Full-Stack Memory Sheet

Quick revision for Person 1 · 25 October 2026

**Reference:** `malaamir` at `14cd50d3`, plus the delivered
`person1-reliability-fixes-compatible.patch`. Reliability entries assume that
patch is applied. Local builds/regression tests passed; live validation on the
user's environment is still pending. This sheet does not certify teammates'
unfinished features.

## 1. The layers

| Layer       | Question it answers                              | Project examples                           |
| ----------- | ------------------------------------------------ | ------------------------------------------ |
| Frontend    | What does the user see and do?                   | React components, textarea, panels, alerts |
| Transport   | How does data travel?                            | `fetch`, Socket.IO events, NGINX proxy     |
| Backend     | Who is allowed to perform which action?          | JWT guard, DTOs, gateway, permissions      |
| Data access | How do services query stored data?               | Prisma Client                              |
| Database    | What survives a successful commit and restart?   | PostgreSQL tables and transactions         |
| Moderation  | Should this AI prompt be rejected by the policy? | Local toxic-bert service                   |
| Generation  | What text does the AI return?                    | Gemini streaming                           |

The browser does not connect directly to PostgreSQL or receive the Gemini key.
Hiding a button does not enforce server permission.

## 2. React terms you use

| Term             | Meaning in this project                                          |
| ---------------- | ---------------------------------------------------------------- |
| Component        | Function describing UI: `EditorCanvas`, `Sidebar`, `AiAssistant` |
| JSX / TSX        | Markup-like syntax inside JavaScript/TypeScript                  |
| Props            | Data and callbacks passed from parent to child                   |
| Controlled input | The textarea value comes from React state                        |
| `useState`       | Visible state; its setter schedules an update                    |
| `useReducer`     | Applies actions to auth state in `AuthContext`                   |
| Context          | Makes that auth state available to descendant components         |
| `useRef`         | Mutable value that survives renders without triggering one       |
| `useEffect`      | Connects React to sockets/listeners/timers and cleans them up    |
| Custom hook      | Reusable logic: `useSocket`, `useLiveEditorSocket`               |
| Router           | Maps URLs to pages; reads `documentId` from the URL              |

`setDocumentText(newText)` does not change the current render's variable in
place. Send the event's `newText` when emitting an immediate edit.

The auth token and user live in React memory. Reloading loses them. They are
not restored from browser storage in this design. Each separately opened tab
needs its own signed-in application state.

## 3. Frontend files to remember

Paths start at `frontend/src/`.

| File                                                                   | Job                                                           |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| `context/AuthContext.tsx`                                              | In-memory user/token and login/logout actions                 |
| `App.tsx`                                                              | Login/register, workspaces and `/document/:documentId` routes |
| `pages/ProtectedRoute.tsx`                                             | Frontend route gate; backend still checks access              |
| `features/documents/components/realtime/index.tsx`                     | Composes the editor page                                      |
| `features/documents/components/hooks/useSocket.ts`                     | Owns connection for the current login session                 |
| `features/documents/components/hooks/useLiveEditorSocket.ts`           | Room, document, AI and save-status state                      |
| `features/documents/components/LiveEditor/components/EditorCanvas.tsx` | Textarea, title, cursors, actions and save label              |
| `features/documents/components/LiveEditor/components/Sidebar.tsx`      | Document navigation and HTTP CRUD                             |
| `features/documents/components/ai/PromptBox.tsx`                       | AI prompt form                                                |
| `features/documents/components/ai/StreamView.tsx`                      | AI response text                                              |
| `features/documents/components/api/documents.api.ts`                   | Authenticated HTTP document helpers                           |
| `features/documents/components/utils/editorTheme.ts`                   | Shared editor/panel styling                                   |

Panels are hidden while mounted, preserving drafts. The editor is plain text,
not a rich-text document model. Presence is deduplicated by authenticated account,
not by a mock URL user or `sessionStorage` identity.

## 4. NestJS terms you use

| Term                 | Job                                       | Example                                   |
| -------------------- | ----------------------------------------- | ----------------------------------------- |
| Module               | Organizes provider dependencies           | `DocumentModule`                          |
| Controller           | HTTP route handler                        | `DocumentController`                      |
| Gateway              | Socket.IO event handler                   | `DocumentGateway`                         |
| Service              | Reusable application operations           | `DocumentService`, `PermissionsService`   |
| Dependency injection | Nest supplies constructor dependencies    | Shared `PrismaService`                    |
| Guard                | Checks whether execution is allowed       | `WsJwtAuthGuard`                          |
| DTO + pipe           | Runtime payload validation/transformation | `AiPromptDto`, `ValidationPipe`           |
| Decorator            | Adds metadata Nest uses for registration  | `@SubscribeMessage('doc:edit')`           |
| `async` / `await`    | Waits for asynchronous completion         | Permissions, database and provider I/O    |
| Interceptor          | Wraps handler execution when registered   | The old moderation skeleton is not active |

An `await` lets other work run. A socket may leave or expire before the awaited
permission lookup returns. Recheck its session before accepting the write.

## 5. Authentication versus permission

| Check            | Question                                                |
| ---------------- | ------------------------------------------------------- |
| JWT verification | Was this token accepted by the configured JWT strategy? |
| User lookup      | Does the referenced account exist?                      |
| Membership       | Does that account belong to this workspace?             |
| Role             | Can it perform this operation?                          |
| Room/session     | Is this socket currently registered for this document?  |
| Expiry recheck   | Is the authenticated session still valid now?           |

Login uses the teammate's auth service and Argon2id password verification.
The configured JWT lifetime is 15 minutes. HTTP sends a bearer header; browser
Socket.IO sends `auth.token`.

The gateway installs connection middleware that calls
`WsJwtAuthGuard.authenticate()`. The guard reuses Passport's existing JWT strategy,
loads the database user and records `{ id, name, expiresAt }` in
`client.data.user`. The class guard checks subsequent events. An expiry timer
also removes an idle expired connection.

**A class-level gateway guard alone does not authenticate the initial handshake.**

| Action                 | ADMIN | EDITOR | VIEWER |
| ---------------------- | :---: | :----: | :----: |
| Read / join            |  Yes  |  Yes   |  Yes   |
| Create / edit / rename |  Yes  |  Yes   |   No   |
| Delete                 |  Yes  |   No   |   No   |
| Sidebar AI             |  Yes  |  Yes   |  Yes   |
| Inline AI              |  Yes  |  Yes   |   No   |

Non-members are denied. Client `userId`, `username` and `mode` are not proof of
identity or permission. The server decides which authenticated account acts.

## 6. Event and broadcast reference

| Event                         | Direction        | Meaning                                          |
| ----------------------------- | ---------------- | ------------------------------------------------ |
| `doc:join`                    | Browser → server | Request initial state and authorized room access |
| `doc:leave`                   | Browser → server | Clean up the current server-tracked room         |
| `doc:edit`                    | Browser → server | Full document lines                              |
| `doc:sync`                    | Server → browser | Initial state or another socket's edit           |
| `doc:rename`                  | Both             | Title request / persisted title notification     |
| `room:presence`               | Server → browser | Active accounts                                  |
| `cursor:move` / `cursor:sync` | Out / back       | Line/character caret data                        |
| `doc:typing`                  | Both             | Advisory typing feedback                         |
| `ai:prompt`                   | Browser → server | Prompt, mode, request ID and document            |
| `ai:stream_chunk`             | Server → browser | Request-tagged text and completion flag          |
| `system:error`                | Server → browser | Operation errors, expiry or removed access       |
| `doc:save_status`             | Server → browser | Patch: pending/saving/saved/error                |

| Call                              | Recipients                 |
| --------------------------------- | -------------------------- |
| `client.emit(...)`                | That socket only           |
| `client.to(documentId).emit(...)` | Other sockets in that room |
| `server.to(documentId).emit(...)` | All sockets in that room   |

A Socket.IO room is a subscription group. It is not a database table or a security
policy by itself. The room name is the document ID in the default namespace.

## 7. Joining and editing

Joining loads the document and checks read/edit permissions before room admission.
`pendingContents` and join snapshots prevent an initial sync from restoring old
database text while a newer accepted edit is waiting to save. `joinAttempts`
invalidates obsolete asynchronous joins.

Typing updates local state and sends a full snapshot immediately. The gateway
validates the event, checks the session and permissions, rechecks after the await,
stores accepted text, broadcasts and resets a two-second save timer.

**Policy: the last full snapshot accepted by the gateway wins.** It may overwrite
another user's change. Save queues preserve database write order; they do not
merge text. `changes.from`/`to` are not applied as text operations. There is no
server-side pessimistic document lock, OT or CRDT.

The typing/read-only UI is advisory. It cannot stop a custom client from sending
events; server checks remain necessary.

## 8. PostgreSQL and Prisma

| Concept           | Project example                                                |
| ----------------- | -------------------------------------------------------------- |
| Table / model     | `User`, `Organization`, `Document`                             |
| Row               | One document                                                   |
| Column            | `title`, `content`, `workspaceId`                              |
| Primary key       | `id`                                                           |
| Foreign key       | `Document.authorId`, `Document.workspaceId`                    |
| Join table        | `Membership`: user, workspace, role                            |
| Unique constraint | One membership per `(userId, workspaceId)`                     |
| Enum              | `ADMIN`, `EDITOR`, `VIEWER`                                    |
| Transaction       | Document text update + revision insert together                |
| Migration         | Versioned database schema change                               |
| Generate          | Rebuild Prisma Client and its types                            |
| Seed              | Insert development fixtures; separate from real login identity |

The workspace model is named `Organization`. `DocumentRevision.content` stores
a snapshot. The schema also includes invitations, messages and account 2FA fields;
their presence does not prove every related UI/feature is implemented.

### Saves after the reliability patch

| Mechanism                 | Setting / behavior                                   |
| ------------------------- | ---------------------------------------------------- |
| Initial save              | Two seconds after the last accepted edit             |
| Retry delays              | 1 s, 2 s, 4 s after failed attempts                  |
| Attempt limit             | Initial attempt plus three automatic retries         |
| UI status                 | Pending, saving, saved or persistent unsaved warning |
| Recovery after exhaustion | Keep a copy; edit again to retry latest content      |
| Graceful shutdown         | Attempt to flush pending documents within 8 s        |
| Prisma disconnect         | Later `onApplicationShutdown` phase                  |

An in-memory buffer is not a durable queue or database WAL. A forced kill or
database outage can still lose uncommitted text. A broadcast is not a save receipt.

## 9. Moderation and Gemini

| Item                    | Current behavior                                            |
| ----------------------- | ----------------------------------------------------------- |
| SDK                     | `GoogleGenAI` from `@google/genai`                          |
| Prompt limit            | 20,000 characters; not a token count                        |
| Active request limit    | One per authenticated user in this backend process          |
| Cooldown                | Five seconds per user, shared across tabs/reconnects        |
| Request deadline        | 60 seconds for the overall request                          |
| Moderation timeout      | Five seconds                                                |
| Classifier              | `Xenova/toxic-bert` via Transformers.js                     |
| Execution               | CPU, q8 quantized weights                                   |
| Blocking                | Highest category score strictly `> 0.8`                     |
| Failure policy          | Fail closed: no Gemini request when moderation fails        |
| Configured Gemini model | `gemini-3.6-flash`; live availability remains to be checked |

Both sidebar and inline prompts are moderated. Normal document edits, generated
output and Person 2's chat are not automatically moderated by this path.
`ModerationInterceptor` is an unused skeleton, not the implemented mechanism.

`requestId` matches chunks/errors to the active request. It does not authenticate
the user. Leaving, disconnecting, expiry, access removal and shutdown cancel
the request. Provider-side computation/billing cancellation is not guaranteed.

Sidebar chunks update `aiResponse`. Inline chunks update a temporary preview;
completion commits it through one normal `doc:edit`. Failure discards the preview
and reveals the latest underlying document. Completed replacements still follow
last-write-wins and can overwrite intervening edits.

## 10. Removed access and useful errors

With the patch, successful `WorkspaceService.removeMember()` notifies the gateway.
All affected tabs leave document rooms, active AI is cancelled, pending joins are
invalidated and the UI receives `ACCESS_REVOKED`. This hook does not automatically
cover direct SQL changes or a distributed deployment.

| Signal                               | First thing to inspect                                       |
| ------------------------------------ | ------------------------------------------------------------ |
| `connect_error` with `AUTH_REQUIRED` | Token, expiry, configured secret and account existence       |
| `AUTH_EXPIRED`                       | Sign in again; expired sockets are disconnected              |
| `UNAUTHORIZED`                       | Membership, role and current document session                |
| `ACCESS_REVOKED`                     | Workspace membership was removed through the integrated path |
| `AI_REQUEST_IN_PROGRESS`             | Another tab/request owns the account's active slot           |
| `RATE_LIMIT_EXCEEDED`                | Five-second user cooldown                                    |
| `MODERATION_BLOCKED`                 | Prompt classifier exceeded the threshold                     |
| `AI_STREAM_ERROR`                    | Provider or request deadline failure                         |
| Save-status `error`                  | Database write failed; text may exist only in memory         |

Nest socket DTO failures use its WebSocket exception path; not every failure is
automatically converted to the custom `system:error` shape.

## 11. Safe daily checks

```bash
docker compose ps
docker compose logs --tail=80 backend
docker compose exec backend npm run build
docker compose exec frontend npm run build
```

Generating a Prisma Client, applying migrations and seeding are different tasks.
Do not use resets or seeds as a routine fix for authentication or permission bugs.

For final validation: two accounts/tabs, invalid/expired JWTs, viewer restrictions,
member removal, reconnects, live persistence/outage recovery, real Gemini and
representative moderation examples. Passing builds and mocked tests is evidence
for code behavior, not proof that all live dependencies work.

## 12. Questions to answer without reading code

1. Where does the server get the document user's identity?
2. Why are handshake middleware and event guards both present?
3. Why must permissions/session state be checked after an `await`?
4. Which event updates collaborators, and which operation commits PostgreSQL?
5. What is lost under last-write-wins when two full snapshots collide?
6. What happens if moderation is unavailable?
7. Why do AI chunks contain a request ID?
8. What happens to a failed inline preview?
9. Which state disappears when a process or browser reloads?
10. What does the eight-second shutdown deadline fail to guarantee?

Read the blueprint for the architecture reference and the end-to-end guide for
the worked execution paths. Their reference version is the same as this sheet.

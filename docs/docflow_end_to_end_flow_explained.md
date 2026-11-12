# DocFlow — Follow One Connection, One Edit and One AI Request

A code-oriented walkthrough for Person 1 · 25 October 2026

This guide explains the implementation at `malaamir` commit `14cd50d3` plus the
delivered reliability patch. The remote commit contains Step 6B. Save retries,
immediate membership revocation and inline-preview recovery require the newer
patch. They were tested locally; live operation on the user's setup is still
pending validation.

Read this guide with the files open. It follows execution rather than the folder
tree. The [blueprint](ft_transcendence_docflow_technical_blueprint.md) maps the
architecture; the [memory sheet](ft_transcendence_fullstack_memory_sheet.md)
provides quick definitions.

## 1. Four different kinds of state

Before following the events, separate these lifetimes:

| Location              | Example                                            | Lifetime                                              |
| --------------------- | -------------------------------------------------- | ----------------------------------------------------- |
| React memory          | Signed-in user, token, editor text, AI preview     | Current browser application instance                  |
| Socket connection     | Socket ID, joined rooms, authenticated socket data | Connection/session lifecycle                          |
| NestJS process memory | Pending saves, presence, request slots, cooldowns  | Current backend process                               |
| PostgreSQL            | Users, memberships, documents and revisions        | Committed data survives ordinary application restarts |

Seeing text in a textarea proves it reached React state. Seeing it in another
browser proves a broadcast arrived. Neither proves PostgreSQL committed it.
The save-status event is how this editor reports the server's current save state.

The following examples use Alice as an ADMIN and Bob as an EDITOR in the same
workspace. Names are illustrative; real account IDs come from the database.

## 2. Alice signs in

Open `backend/src/modules/auth/auth.service.ts` and
`frontend/src/context/AuthContext.tsx`.

Alice submits her email/password through the login UI. `AuthService.login()`
loads the account and verifies the stored password hash with Argon2. If that
succeeds, `JwtService` signs a token containing `sub: user.id` and email. The
current configuration gives it a 15-minute lifetime.

The response contains `access_token` and user details. The frontend stores them
through `AuthContext`'s reducer. React can now display Alice's name and render
protected pages.

**This state does not persist across a page reload.** This project deliberately
uses in-memory auth. Alice can sign in again afterward; a separate tab needs its
own signed-in application state. There is no mock URL parameter establishing who
Alice is.

The login response does not grant access to every workspace. It supplies a
credential the backend can verify when each operation is requested.

## 3. The socket handshake establishes identity

Open `components/hooks/useSocket.ts` and the backend's
`documents/guards/ws-jwt-auth.guard.ts`.

The hook creates a Socket.IO client for the active token/account. It registers
listeners before connecting and sends `auth: { token: accessToken }`. On logout,
account change or token replacement, cleanup disconnects the old socket.

The gateway installs `server.use(...)` middleware in `afterInit()`. That
middleware calls `authenticate()` before accepting the application connection.

```mermaid
sequenceDiagram
  participant Browser
  participant Gateway
  participant Guard as WsJwtAuthGuard
  participant DB as PostgreSQL
  Browser->>Gateway: Socket.IO connect with auth.token
  Gateway->>Guard: authenticate(socket)
  Guard->>Guard: Reuse registered Passport JWT strategy
  Guard->>Guard: Require a valid expiry
  Guard->>DB: Load the verified account ID
  DB-->>Guard: User ID and name
  alt Valid account and credential
    Guard-->>Gateway: Store id, name and expiresAt
    Gateway-->>Browser: Accept connection
  else Invalid, expired or missing credential
    Gateway-->>Browser: connect_error with AUTH_REQUIRED
  end
```

The existing Passport strategy verifies the token using the backend's configured
secret. The socket guard then reads the expiry from the **already verified**
token and loads the account. Merely decoding a token would not verify it.

The resulting identity is stored in `client.data.user`. Client payload fields
cannot replace that identity. The browser uses `auth.token` because browser
WebSocket APIs do not provide a general arbitrary-header interface; a bearer
handshake header is also supported for clients able to send one.

### Why there are two authentication mechanisms in the gateway

Connection middleware decides whether the socket may connect. The
`@UseGuards(WsJwtAuthGuard)` class annotation checks later gateway events.
An expiry timer additionally disconnects a socket even if it sends no events.

Do not describe the class annotation alone as securing the initial handshake.
Also, a successful low-level Engine.IO polling response is not proof that JWT
authentication at the Socket.IO application connection has passed.

## 4. Opening a document establishes permission

Open `components/realtime/index.tsx`, `useLiveEditorSocket.ts` and
`DocumentGateway.handleJoin()`.

The router supplies `documentId` from `/document/:documentId`. The hook installs
its listeners and emits `doc:join` with that ID. It does not choose a user from
the URL.

The gateway now needs to answer a different question: Alice is authenticated,
but may she read this particular document?

1. Get Alice's verified socket identity.
2. Load the document to find its `workspaceId`.
3. Ask `canReadWorkspace(Alice.id, workspaceId)`.
4. Ask `canEditDocument(Alice.id, documentId)` to determine editing capability.
5. Recheck that this is still the current join attempt and the JWT is valid.
6. Leave the old document, join the new room and record the server session.
7. Broadcast presence and send initial `doc:sync`.

The room's name is the document ID. A room is a group of subscriptions, not a
database row or an authorization policy. The checks must happen before access.

Initial sync includes the title, content and `canEdit`. A VIEWER gets readable
content with editing disabled. A non-member gets an error instead of content.

### Why initial content may come from memory

Suppose Bob has just submitted an edit. The server accepted and broadcast it,
but the two-second database timer has not fired. PostgreSQL still contains the
older text.

Alice must receive Bob's accepted text. `pendingContents` keeps that version
available, and join snapshots keep it current while asynchronous queries run.
An old query finishing late must not reset the editor to an obsolete database
snapshot.

`joinAttempts` addresses another race: Alice starts joining A, then switches to
B before A's lookup finishes. A's old result cannot register her back into A.

## 5. One edit has two destinations

Open `handleEditorChange()`, `DocumentGateway.handleEdit()` and
`DocumentService.updateDocumentText()`.

Alice types `Hello team`. React updates her local textarea immediately. The
hook emits `doc:typing` and `doc:edit`. The edit contains the entire document as
an array of lines.

The gateway's event guard checks authentication and its pipe validates the DTO.
Inside the handler, the gateway checks its server-side document session and room,
then awaits `canEditDocument()`.

After that await, the reliability patch checks again: same session object,
connected socket, same room and valid JWT. Alice could have left, rejoined,
disconnected or expired while the query was running.

Once accepted, the edit goes down two paths:

```mermaid
flowchart TD
  Accepted["Authorized full snapshot accepted"] --> Buffer["Remember latest text in memory"]
  Buffer --> Broadcast["Broadcast doc:sync to other room sockets"]
  Buffer --> Timer["Reset two-second save timer"]
  Broadcast --> Bob["Bob updates React state"]
  Timer --> Queue["Serialize this document's database writes"]
  Queue --> Transaction["Update document and insert revision"]
  Transaction --> Result{"Commit succeeded?"}
  Result -->|Yes| Saved["Report saved for current content"]
  Result -->|No| Retry["Report unsaved and schedule bounded retries"]
```

The frontend does not wait two seconds before sending an edit. **The database
save is debounced; the collaboration broadcast is immediate after acceptance.**

### Exactly who receives a broadcast?

`client.to(documentId).emit('doc:sync', ...)` sends to other sockets in that
room. Alice's sending tab already has her local text. If Alice has another tab
in the same room, that tab is still another socket and receives the update.

`server.to(documentId).emit(...)` includes every socket in the room. Save-status
and presence events use room-wide notifications. `client.emit(...)` targets
only the requesting connection, such as an AI response or direct error.

## 6. Last-write-wins is the chosen editing rule

Alice and Bob both start with `Hello`.

| Step                             | Submitted full text |
| -------------------------------- | ------------------- |
| Alice's snapshot is accepted     | `Hello!`            |
| Bob's snapshot is accepted later | `Hello team`        |
| Resulting accepted content       | `Hello team`        |

The gateway does not merge the exclamation mark into Bob's snapshot. The latest
accepted full document replaces the earlier one. Asynchronous permission checks
affect acceptance order; connection speed alone does not define the winner.

The `from` and `to` fields in the edit contract do not make these operational
patches. The implementation joins `changes.text` into a complete string.
Typing/read-only UI behavior does not turn this into a pessimistic server lock.

`saveQueues` solves a narrower problem. If an older database write takes longer
than expected, newer writes queue behind it. They cannot commit in reversed
order merely because the older operation was slower. That does not provide
conflict-free editing or OT/CRDT merging.

## 7. The save transaction and its failure path

When the timer expires, the gateway flushes the current pending content through
the service. Prisma performs a transaction containing:

| Operation                 | Stored result         |
| ------------------------- | --------------------- |
| Update `Document`         | Current full text     |
| Create `DocumentRevision` | Snapshot of that text |

If either operation fails, the transaction does not partially commit those two
operations. Successful debounced saves produce revision snapshots; every typed
character does not necessarily create one.

With the reliability patch, the current document's status becomes `pending`,
then `saving`, then `saved` or `error`. The editor displays that status. An older
save finishing cannot clear a newer pending snapshot from the buffer.

On failure, the server retains text and schedules three retries at 1, 2 and
4 seconds after the failures. The database may also take time to report each
failure. After exhaustion, the UI retains an unsaved warning. A new edit starts
a fresh attempt using the latest text.

An in-memory buffer is not a disk journal. If the process disappears while the
database is unavailable, its uncommitted buffer disappears too. Keep a copy
when the UI says the text is not saved.

### What graceful shutdown changes

The patch enables NestJS shutdown hooks. The gateway stops accepting new work,
cancels AI, clears timers and attempts to drain pending documents within eight
seconds. Prisma's disconnect is moved to `onApplicationShutdown()`, after
document module destroy hooks run.

This ordering matters: flushing through an already-disconnected client would
defeat the intended lifecycle. It remains best effort. SIGKILL cannot execute
these JavaScript hooks, a signal must reach the Nest process, and the database
must be available for a commit to succeed.

## 8. Removing Bob's membership updates existing subscriptions

JWT authentication alone would still identify Bob after a workspace membership
is removed. His token need not expire at the same moment his authorization ends.

The reliability patch connects `WorkspaceService.removeMember()` to
`DocumentGateway.revokeWorkspaceAccess()`. After the database removal succeeds,
the gateway finds Bob's sockets, invalidates pending joins and removes affected
document sessions/rooms. It cancels the associated AI work and emits
`ACCESS_REVOKED`. The remaining collaborators receive refreshed presence.

Bob's frontend clears its document/AI state and disables editing. Subsequent
document broadcasts no longer target his removed subscriptions. His transport
socket may remain connected for other authorized documents.

The immediate hook is specific to the integrated membership-removal path.
Direct SQL changes and multiple backend replicas need their own coordination.
A role downgrade is still checked by later write authorization; this patch does
not claim every role change immediately refreshes an already-open UI.

## 9. One AI request passes through several gates

Open `sendAiPrompt()` or `sendContextAction()`, then
`DocumentGateway.handleAiPrompt()`.

The hook makes a unique `requestId` and stores it in a ref synchronously. That
prevents two immediate submissions from slipping through before React rerenders.
The payload contains document, prompt, mode and request ID. The client rejects
prompts above 20,000 characters; the backend DTO checks the limit too.

The gateway reserves the account's active slot before awaiting permission checks.
This prevents two tabs from starting concurrent requests for the same account.
It then checks read permission, and edit permission for inline mode, and applies
the five-second user cooldown. Both modes must pass moderation.

| Gate                                   | Why it exists                                     |
| -------------------------------------- | ------------------------------------------------- |
| Authenticated current document session | No AI access from an unrelated socket/room        |
| Read permission                        | User may access this document                     |
| Inline edit permission                 | User may apply a document replacement             |
| One active request per user            | No overlapping streams across that account's tabs |
| Five-second user cooldown              | Limits repeated requests across reconnects/tabs   |
| DTO and character limit                | Reject malformed or oversized input               |
| Moderation                             | Screen prompts before calling Gemini              |
| Sixty-second deadline                  | Bound the overall request lifetime                |

`mode: 'sidebar'` is not a way to bypass moderation. A VIEWER can ask a sidebar
question but cannot use inline replacement, and any later `doc:edit` still
requires edit permission independently.

## 10. Moderation is a separate model call

```mermaid
sequenceDiagram
  participant UI as Browser
  participant GW as DocumentGateway
  participant Mod as Local moderation
  participant AI as AiService
  participant Gemini
  UI->>GW: ai:prompt with documentId and requestId
  GW->>GW: Session, permissions, active slot and cooldown
  GW->>Mod: Check prompt
  alt Blocked or moderation unavailable
    GW-->>UI: Tagged error; no Gemini call
  else Allowed
    GW->>AI: streamAiResponse with abort signal
    AI->>Gemini: generateContentStream
    loop Each text chunk
      Gemini-->>AI: Text
      AI-->>GW: onChunk(text, false)
      GW-->>UI: ai:stream_chunk with requestId
    end
    AI-->>GW: onChunk(empty text, true)
    GW-->>UI: Matching completion event
  end
```

`ModerationService` makes an internal HTTP call to the moderation container.
It combines the request's abort signal with a five-second timeout and validates
the result before using it.

The container runs `Xenova/toxic-bert` through Transformers.js on CPU with q8
quantized weights. It finds the highest toxicity-category score and blocks when
that score is strictly greater than 0.8. A value of exactly 0.8 does not cross
that threshold. Accuracy and false-positive/negative rates require real tests.

If the classifier endpoint is unavailable, times out or returns invalid data,
the gateway fails closed: it sends an error without submitting unchecked text
to Gemini.

This screening covers AI prompts in both modes. It does not screen normal text
edits, all generated output, titles or chat messages automatically. The active
design is an explicit gateway/service path, not the unused global interceptor
skeleton described in earlier drafts.

## 11. Gemini chunks return to the correct request

`AiService` owns the `GoogleGenAI` adapter and its server-side key. It calls
`generateContentStream()` and iterates the asynchronous result. Each text chunk
invokes the supplied callback. Normal completion invokes it once with
`isComplete: true`.

The configured model string is `gemini-3.6-flash`. That is what the source says;
the provider/account must still accept it in a live test.

Before forwarding a chunk, the gateway checks that the request is still active:
same account slot, connected socket, valid expiry, same document session/room
and a non-aborted controller. The event includes document ID and request ID.
The frontend accepts only the currently active pair.

Suppose request A finishes late after request B starts in the same document.
Matching only the document ID would allow A's text or error to affect B.
Matching `requestId` prevents that. The ID correlates work; it is not a secret or
an authorization credential.

Leave, rejoin, disconnect, JWT expiry, removed access, timeout and shutdown can
cancel a request. The abort signal reaches moderation/Gemini adapters, and late
callbacks are ignored. Cleanup checks the request object's identity so an old
request's `finally` block cannot delete a newer account slot.

Cancellation stops local work/forwarding where supported. It is not a promise
that Google stops processing or charging for an already-submitted request.

## 12. Sidebar text and inline previews are different state

For a sidebar question, chunks append to `aiResponse` and `StreamView` renders
them. The document is unchanged unless the user performs a separate edit.

For an inline rewrite, the hook captures text before and after the selection.
It combines that context with generated chunks to form a temporary preview.

| State                     | During generation                 | On failure               | On completion                 |
| ------------------------- | --------------------------------- | ------------------------ | ----------------------------- |
| Underlying `documentText` | Keeps ordinary/collaborator state | Remains available        | Receives final replacement    |
| `inlinePreview`           | Shows progressive replacement     | Cleared                  | Cleared after commit to state |
| Network document save     | No partial AI edit                | None from failed preview | One complete `doc:edit`       |

Example: the underlying text is `Hello world`. Gemini produces `Ear` while
rewriting `world`. The UI may show `Hello Ear`, but that text is only a preview.
If generation fails, the preview is removed and the underlying text appears.
If a collaborator sent a newer document while streaming, that newer underlying
text appears instead of blindly restoring the old `Hello world` snapshot.

Successful completion still applies the captured replacement as a full snapshot.
Under the accepted last-write-wins policy, it can overwrite intervening edits.
This failure-recovery design does not add conflict-free merging.

## 13. Connections to C/C++ and event-driven systems

These comparisons explain lifetimes and control flow, not identical internals.

| Web code                    | Useful connection                                 | Limit of the comparison                                           |
| --------------------------- | ------------------------------------------------- | ----------------------------------------------------------------- |
| React ref                   | Mutable object retained across calls/renders      | Not raw-pointer arithmetic or unmanaged memory                    |
| Event listener cleanup      | Unregistering callbacks when their owner ends     | React controls effect lifecycle; it is not C++ destruction syntax |
| Server document session     | Connection-associated application state           | Different from the OS socket descriptor itself                    |
| Captured session object     | Generation/identity check against stale work      | It does not lock the whole application                            |
| `await`                     | Suspend this operation while other events can run | Does not mean a new thread was created for each call              |
| Per-document save queue     | Ordered asynchronous operations                   | Not a disk-backed queue                                           |
| SQL transaction             | Atomic commit/rollback of related writes          | Not a CPU compare-and-swap and not a text merge                   |
| Shared TypeScript interface | Compile-time agreement                            | Not a binary wire ABI or runtime parser                           |

## 14. Read the source in execution order

For authentication, read `AuthContext` → `useSocket` → gateway `afterInit` →
`WsJwtAuthGuard.authenticate` → `handleConnection`.

For collaboration, read `useLiveEditorSocket` listener setup → `handleJoin` →
`PermissionsService` → `DocumentService` session/presence methods →
`handleEditorChange` → `handleEdit` → `flushPendingSave` → `updateDocumentText`.

For AI, read `sendAiPrompt` / `sendContextAction` → `handleAiPrompt` →
`ModerationService.check` → `moderation/server.js` → `AiService.streamAiResponse`
→ stream callback → frontend `handleAiStream` / `handleSystemError`.

At each `await`, ask what could change before control returns. At each `emit`,
identify the recipients. At each successful UI update, ask whether it is only
local, server-accepted, or committed to PostgreSQL.

## 15. Validation to perform on the running project

| Scenario                            | What to observe                                                     |
| ----------------------------------- | ------------------------------------------------------------------- |
| Missing/invalid/expired JWT         | Connection rejected or expired socket removed                       |
| VIEWER attempts a write             | Backend denies the operation                                        |
| Two accounts edit together          | Broadcasts and the accepted overwrite policy                        |
| Close one of an account's two tabs  | Presence remains for its other tab                                  |
| Remove a member during AI           | Tabs evicted, AI stops, no subsequent document updates              |
| Database outage and recovery        | Persistent warning, bounded retries, latest-content recovery        |
| Restart immediately after an edit   | Graceful flush when the signal reaches Nest and DB is available     |
| Provider failure after a chunk      | Preview discarded; no partial AI save                               |
| Leave while permission lookup waits | No stale edit or rename acceptance                                  |
| Real Gemini and classifier          | Actual responses and moderation outcomes with representative inputs |

The delivered patch includes dedicated reliability tests and setup instructions.
Those tests simulate Prisma and external AI dependencies. Use live checks to
establish environment behavior; use code study to explain why the checks exist.

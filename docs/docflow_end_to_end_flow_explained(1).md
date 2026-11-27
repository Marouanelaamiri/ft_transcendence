# DocFlow — Follow One Connection, One Edit and One AI Request

Person 1 walkthrough · 20 November 2026 · [Reviewed `main` at 63e8ecdd](https://github.com/Marouanelaamiri/ft_transcendence/commit/63e8ecdd5c629af920354462aad54d0c75fcaece)

Alice is an ADMIN. Bob is an EDITOR in the same workspace. Follow them from login to one saved sentence, then to one AI translation. At each step, ask **who sees the change** and **whether it has reached PostgreSQL**.

## 1. Login gives Alice an identity; joining gives her document access

1. **Login.** Alice submits her email and password. Nest verifies the password hash and, if 2FA is enabled, the code. It signs a 7-day JWT with her ID in `sub`. `AuthContext` saves the user and access token under `localStorage["auth"]`. Reloading the same browser rechecks `/api/auth/me`; Alice does not need to log in on every refresh.
2. **Open.** The workspace opens `/workspace/document/:documentId`. The editor reads `documentId` from the router. `useSocket` installs its listeners, then connects with `auth: { token: accessToken }`. There is no mock `?user=1` in this flow.
3. **Authenticate.** The gateway’s connection middleware asks `WsJwtAuthGuard` to verify the token using Passport, load the user from PostgreSQL, and place `{ id, name, expiresAt }` on `socket.data.user`. Invalid credentials produce `connect_error` with `AUTH_REQUIRED`. Once connected, an expiry timer and the guard on later events enforce expiration.
4. **Authorize and join.** `doc:join` loads the document’s `workspaceId`, checks membership and edit rights, and rechecks that the socket is still connected, unexpired and making the same join attempt. The gateway joins the document room, broadcasts `room:presence`, and sends Alice initial `doc:sync` (title, text, `canEdit`) and `doc:save_status`. If Bob has an accepted edit waiting to save, Alice gets that text rather than an older database copy.

Alice’s two tabs have separate socket IDs. Presence shows her once per document; closing a tab does not make her disappear while another tab remains in the room.

[Login and reload](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/context/AuthContext.tsx) · [Socket connection](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/features/documents/components/hooks/useSocket.ts) · [Guard](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/guards/ws-jwt-auth.guard.ts) · [Gateway](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.gateway.ts)

## 2. Bob types: the screen updates before the database

| Moment | What happens |
| --- | --- |
| Bob types `Hello` | The React hook updates his textarea immediately and emits `doc:typing` and `doc:edit`. `changes.text` contains all the document’s lines. |
| The gateway accepts the edit | After awaiting edit permission it rechecks the connection, exact session, room and JWT. It uses Bob’s server-side identity, keeps the newest text in memory, sets `pending` and emits `doc:sync` to **other sockets** in this room. Alice can already see `Hello`. |
| No further edit arrives for 2 s | `flushPendingSave` queues the write for this document and emits `saving`. One Prisma transaction updates `Document.content`, inserts a `DocumentRevision`, and adds a `DOCUMENT_EDITED` activity for Bob. |
| The transaction commits | If this is still the newest snapshot, the room receives `saved`. The activity contains the revision ID and content length. `/api/activity/me` returns it for Bob because he is the actor. |

**Which edit wins?** Start with `Hello`. Alice sends `Hello!` while Bob sends `Hello team`. If the gateway accepts Bob’s snapshot last, the result is `Hello team`, not `Hello team!`. The save queue keeps older writes from finishing over newer ones; it does not combine two texts. A typing indicator makes the local textarea briefly read-only but is not a database or server lock.

**If saving fails:** normal retries wait 1, 2 and 4 seconds and reuse the snapshot’s activity ID. If PostgreSQL already committed but its reply was lost, that ID prevents a duplicate revision/activity on retry. If all retries fail, the UI keeps an unsaved warning; keep a copy and edit again to retry. A deleted document is handled separately and is not retried. Graceful shutdown tries to drain pending writes for up to 8 seconds; a crash loses in-memory state.

[Editor hook](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/features/documents/components/hooks/useLiveEditorSocket.ts) · [Database transaction](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.service.ts) · [Personal activity lookup](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/activity/activity.service.ts)

## 3. Alice removes Bob while his document is open

`MembershipService.removeMember()` commits the membership removal and its activity record, then calls `revokeWorkspaceAccess(workspaceId, userId)`. The gateway invalidates Bob’s pending joins, cancels active AI on affected sockets, removes his document sessions and sends `ACCESS_REVOKED` to those tabs. It refreshes presence for the remaining members. Bob no longer receives later room edits on those sockets. This notification is triggered by the application service; editing a membership directly in SQL does not call it.

[Membership service](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/workspace/services/membership.service.ts)

## 4. Alice selects “Hello” and asks for French

The frontend records the text before and after her selection. It creates a `requestId` and sends `ai:prompt` with the document ID, mode `inline`, and a prompt containing the instruction and selected text. A sidebar question instead sends mode `sidebar` with the question as entered.

```mermaid
flowchart TD
    A["AI prompt in joined room"] --> B{"Allowed role, slot and cooldown?"}
    B -->|No| X["Error to requester"]
    B -->|Yes| C{"Local classifier result"}
    C -->|Blocked or unavailable| X
    C -->|Allowed| D["Gemini streams to requester"]
    D --> E{"Request mode"}
    E -->|Sidebar| F["Display reply"]
    E -->|Inline| G["Preview until complete, then send one edit"]
```

- **Admission.** One active job per authenticated account across tabs on this server. The sidebar needs read access; inline also needs edit access. A 5-second cooldown begins after authorization; the overall job has a 60-second deadline.
- **Moderation.** The gateway sends the full prompt to `moderation:3001/check`, with a 5-second timeout. The local model returns the highest category and its score. A score of `0.001` labelled `toxic` is allowed; only `score > 0.8` blocks. A blocked prompt yields `MODERATION_BLOCKED`; a failed classifier yields `SYSTEM_ERROR`. Neither goes to Gemini.
- **Generation.** `AiService` calls `gemini-3.5-flash-lite`. The gateway sends `ai:stream_chunk` only to Alice, tagged with `documentId` and `requestId`. Leaving, losing access or disconnecting cancels her server job. The client ignores late chunks from another request.
- **Completion or failure.** If `Bon` arrives and generation fails, only the preview disappears; Alice sees the latest underlying text, including any remote change received during generation. If `Bonjour` completes, the hook replaces the selection and emits **one** full `doc:edit`, which takes the save path above. A successful replacement can overwrite edits made in the meantime under last-write-wins. Sidebar output never sends that automatic edit.

[Moderation client](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/ai/moderation.service.ts) · [Classifier and threshold](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/moderation/server.js) · [Gemini and timing](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/ai/ai.service.ts)

## 5. Show the difference during a demo

Use two browser profiles for two accounts; normal tabs share login storage. First show that Bob sees Alice’s change before `saved`, then reload after `saved` to show persistence. Set one account to VIEWER and compare a sidebar question with an inline edit. To investigate a slow AI response, compare `[AI timing] Moderation` with `[AI timing] Gemini first text` in the backend logs. The second number ends at the first nonempty text chunk, not the end of the response.

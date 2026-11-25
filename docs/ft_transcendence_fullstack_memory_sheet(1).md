# DocFlow — Full-Stack Memory Sheet

Person 1 · Defense revision · 20 November 2026 · [Reviewed `main` at 63e8ecdd](https://github.com/Marouanelaamiri/ft_transcendence/commit/63e8ecdd5c629af920354462aad54d0c75fcaece)

**What I built:** “People in the same workspace can edit a document together. My part checks who may join, sends accepted changes to collaborators, saves the text and its history, and lets users ask Gemini for help without saving partial answers.”

## Follow the code

| When I need to explain… | Start here | What to remember |
| --- | --- | --- |
| Opening the editor | [App.tsx](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/App.tsx) | `/workspace/document/:documentId` opens the editor inside the workspace layout. The document sidebar also uses this absolute URL. |
| Login and reload | [AuthContext.tsx](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/context/AuthContext.tsx) | React keeps the current session; `localStorage["auth"]` stores the user and token. Reload checks `/api/auth/me`; logout clears storage. The access JWT lasts **7 days**. |
| Connecting | [useSocket.ts](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/features/documents/components/hooks/useSocket.ts) · [WsJwtAuthGuard](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/guards/ws-jwt-auth.guard.ts) | The browser sends `auth.token`; Passport verifies it. The guard loads the real user and stores `{ id, name, expiresAt }` on the socket. |
| Editing | [useLiveEditorSocket.ts](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/features/documents/components/hooks/useLiveEditorSocket.ts) · [DocumentGateway](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.gateway.ts) | React holds the textarea text. The gateway checks membership and broadcasts the full accepted text to the other sockets in this document. |
| Saving | [DocumentService](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.service.ts) · [Prisma schema](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/prisma/schema.prisma) | One committed text save updates `Document`, adds `DocumentRevision`, and records `DOCUMENT_EDITED` in `Activity`. A retry reuses the same activity ID. |
| AI | [ModerationService](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/ai/moderation.service.ts) · [AiService](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/ai/ai.service.ts) | The local classifier checks the prompt. Gemini generates the answer. Only the requesting socket receives its chunks. |

**React terms in my editor:** state drives the textarea and visible save label; a ref retains the active AI request ID between renders; an effect installs and removes socket listeners when the document or connection changes. On the server, a guard checks identity, a DTO checks the message shape, and a service reads or writes data.

## Who can do what?

| Action | VIEWER | EDITOR | ADMIN |
| --- | :---: | :---: | :---: |
| Read, join, ask the sidebar AI | Yes | Yes | Yes |
| Create, edit, rename, apply inline AI | No | Yes | Yes |
| Delete a document | No | No | Yes |

The role comes from `Membership(userId, workspaceId)` in PostgreSQL. A JWT identifies the account; it does not grant a workspace role. When `MembershipService.removeMember()` succeeds, the gateway evicts that account’s affected tabs from document rooms and cancels their AI work.

## What travels where?

| Event | Recipient and result |
| --- | --- |
| `doc:join` / `doc:leave` | The gateway adds or removes the socket’s document session. Initial `doc:sync` supplies title, text and `canEdit`. |
| `doc:edit` → `doc:sync` | The other sockets in this document get the full text. The sender already shows its own change. |
| `doc:typing` / `cursor:sync` | Other sockets see a typing hint or cursor coordinates. `room:presence` gives everyone the list of distinct accounts. |
| `doc:save_status` / `doc:rename` | The whole room sees save status or the persisted title, including the sender. |
| `ai:prompt` → `ai:stream_chunk` | `documentId` and `requestId` tie each piece to the right editor and request. Sidebar text stays private to that request; a completed inline replacement sends one `doc:edit`. |

## Numbers and behaviors worth remembering

| Setting | Value in this commit |
| --- | --- |
| Database save delay | **2 s** after the last accepted edit; ordinary edits broadcast immediately. |
| Save retries / graceful shutdown | **3 retries**, after **1, 2, 4 s**; shutdown tries to flush for up to **8 s**. An `error` status means save is unconfirmed: keep a copy. |
| AI limit | **1** active request per user in this backend process, **5 s** cooldown across tabs, **60 s** overall deadline. |
| Moderation | Sidebar **and** inline prompts; **20,000 characters** maximum; **5 s** classifier timeout. Highest score **> 0.8** blocks; an unavailable classifier also prevents generation. |
| Gemini | `gemini-3.5-flash-lite`, temperature `0.3`, `maxOutputTokens: 8192` (an output cap, not the size of every reply). |

**Two questions examiners may ask.** Can simultaneous edits overwrite each other? Yes: the last full snapshot **accepted by the gateway** wins. Neither the typing indicator nor the database queue merges words. Does everyone seeing an edit mean it is saved? No: a room broadcast can happen before the database transaction commits. Look for `saved`, not just text on the second screen.

**Quick demo:** open the same document with an editor and a viewer in separate browser profiles. Type as the editor, watch the viewer receive the edit, wait for `saved`, then reload. Try a sidebar question as the viewer; inline editing should be unavailable. For a clean-clone login `502`, check `docker compose logs --tail=80 backend nginx` and whether Nest has started before changing Prisma.

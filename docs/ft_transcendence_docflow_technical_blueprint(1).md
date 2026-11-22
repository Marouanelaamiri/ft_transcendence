# DocFlow — Full-Stack Technical Blueprint

Architecture and team handoffs · 20 November 2026 · [Reviewed `main` at 63e8ecdd](https://github.com/Marouanelaamiri/ft_transcendence/commit/63e8ecdd5c629af920354462aad54d0c75fcaece)

**Problem:** a team can share a file yet still edit different copies, lose track of who changed it, or give the wrong person write access. DocFlow brings workspace roles, live plain-text editing, revision history and AI writing help into one browser application. It intentionally accepts last-write-wins editing; it does not merge competing text snapshots.

## 1. Four owners, one application

| Owner | Responsibility | Where the parts meet on `main` |
| --- | --- | --- |
| Person 1 — documents and AI | Editor, Socket.IO rooms, presence, cursors, saves, Gemini streaming and prompt moderation | Uses the auth strategy and workspace role service; writes document activities the profile can display. |
| Person 2 — social and notifications | Friends, chat and notifications are the team assignment | `FriendsModule` and `NotificationsModule` are registered. A `Message` table exists; no chat gateway is registered in this snapshot. |
| Person 3 — workspaces and permissions | Workspace lifecycle, invitations, membership, role checks and Prisma integration | `PermissionsService` decides document access; `MembershipService.removeMember()` notifies the document gateway after the database change. |
| Person 4 — accounts and activity | Login, 2FA, profile, password recovery, activity and analytics scope | Document sockets reuse Passport JWT. `GET /api/activity/me` returns the signed-in actor’s events. `AnalyticsModule` is not registered in `AppModule`. |

This is one NestJS backend with feature modules. The local moderation server runs in a separate container. [Registered modules](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/app.module.ts) · [Document module wiring](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.module.ts)

## 2. Runtime and frontend

| Browser or internal address | Destination | Purpose |
| --- | --- | --- |
| `localhost:8080/` | Nginx → `frontend:5173` | Serves the React/Vite app. `/` redirects to `/login`. |
| `/api/…` | Nginx → `backend:3000/…` | HTTP login, workspaces, document CRUD and personal activity. Nginx strips `/api/`. |
| `/socket.io/` | Nginx → `backend:3000` | Document events and streamed AI responses. |
| `database:5432` | PostgreSQL 15 | Prisma reads and writes shared data. |
| `moderation:3001/check` | Local classifier | Nest posts the prompt here before contacting Gemini. |

The protected editor URL is **`/workspace/document/:documentId`**. `DashboardLayout` owns the original workspace sidebar and top bar. Its outlet renders `LiveEditor`, which adds its document sidebar, textarea and Gemini panel. Both the workspace list and the in-editor sidebar navigate to the same absolute document URL. The workspace sidebar shows the profile image; the editor’s presence bubbles use initials from the user’s name.

`AuthContext` keeps the signed-in user and access token in React and `localStorage` under `auth`; on reload it checks `/auth/me` through the API, and clears the saved session on a 401. The JWT is configured for **7 days**; the password-reset link for **15 minutes**. Password-reset email now goes through configurable SMTP (the Resend integration), replacing the Mailpit service. Avatar image files are stored in `avatars_data`, mounted at `/app/uploads/avatars`; `User.avatarUrl` stores the filename.

[Compose](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/docker-compose.yml) · [Nginx](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/nginx/nginx.conf) · [Router](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/App.tsx) · [Session](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/frontend/src/context/AuthContext.tsx) · [JWT settings](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/auth/auth.module.ts) · [Mail](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/mail/mail.service.ts) · [Avatar storage](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/users/users.service.ts)

**On a fresh 42 workstation:** the [backend startup command](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/Dockerfile) runs `prisma migrate deploy` before starting Nest. The Compose file binds PostgreSQL data to a specific user's `goinfre/pgdata` folder; use a writable data location for your workstation. A proxy `502` while Nest is starting does not by itself identify a failed migration.

## 3. Backend: HTTP and Socket.IO

| Operation | Entry point | Server decision |
| --- | --- | --- |
| List / read | `GET /api/documents?workspaceId=…` or `GET /api/documents/:id` | Authenticated member of that workspace. |
| Create / rename | `POST /api/documents`, `PATCH /api/documents/:id` or socket `doc:rename` | ADMIN or EDITOR. Both rename paths broadcast the saved title. |
| Delete | `DELETE /api/documents/:id` | ADMIN only. |
| Join / edit | `doc:join`, `doc:edit` | Join requires read access. Edits require a current room session and current edit permission. |
| Ask AI | `ai:prompt` | Sidebar requires read permission; inline replacement also requires edit permission. |

The Socket.IO connection middleware calls `WsJwtAuthGuard.authenticate()` before admission. It verifies `auth.token` or a bearer header with the existing Passport strategy, loads `User` and records `{ id, name, expiresAt }`. The event guard and expiry timer enforce the session afterward. A shared TypeScript event map catches mistakes at build time; DTOs and `ValidationPipe` validate the actual incoming payload. Neither a client-sent user ID nor a hidden UI button grants permission.

Presence, room sessions, pending text and AI jobs live in one backend process. A room broadcast reaches that document’s sockets only. Removing a workspace membership through the service evicts affected sockets and stops their AI work. A role change is a separate path: future writes check the new role.

[HTTP controller](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.controller.ts) · [Socket guard](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/guards/ws-jwt-auth.guard.ts) · [Role checks](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/permissions/permissions.service.ts) · [Membership removal](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/workspace/services/membership.service.ts) · [Shared event contract](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/shared/types/shared-websocket-types.ts)

## 4. Database: what survives a restart?

| Model | What it records |
| --- | --- |
| `Workspace`, `Membership` | A workspace and each user’s role. `(userId, workspaceId)` is unique. |
| `Document` | Current title and full text, `workspaceId`, `authorId` and update time. |
| `DocumentRevision` | A committed full-text snapshot, linked to the document. Its rows cascade on document deletion. |
| `Activity` | Who acted, what happened and when. Document/workspace links are nullable on deletion, so the activity can remain. |

Creating a document and its `DOCUMENT_CREATED` event is one transaction. A rename locks the document row: if the trimmed title changed, it records `DOCUMENT_RENAMED` with the previous and new titles. Each committed text save updates `Document.content`, inserts a revision, and records `DOCUMENT_EDITED` with the revision ID and content length. A stable activity ID lets a retry recognize an edit that already committed. Activity is recorded per committed snapshot, not per keystroke.

The gateway broadcasts before saving. After **2 s** of inactivity it writes the newest snapshot through a per-document queue. A failed save can retry after **1, 2 and 4 s**; the UI receives `pending`, `saving`, `saved` or `error`. On graceful shutdown Nest gives the gateway up to **8 s** to flush before Prisma disconnects. A hard stop can lose changes that exist only in memory.

The current model is `Workspace`. One migration renamed `Organization`; a later migration conditionally repairs legacy `orgId` columns in `Membership`, `Document`, `Invitation`, `Activity` and `Message`. Keep both migrations for databases with different histories. The latest avatar migration drops the old `UserAvatar` table; it does not copy its old image bytes into the volume.

[Schema](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/prisma/schema.prisma) · [Transactions](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.service.ts) · [Workspace column repair](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/prisma/migrations/20261118100000_fix_existing_workspace_columns/migration.sql) · [Avatar migration](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/prisma/migrations/20261119184122_remove_user_avatar/migration.sql)

## 5. AI and evidence

Both sidebar and inline prompts go to local `Xenova/toxic-bert` on CPU (q8 weights). The highest category score must be **greater than 0.8** to block. If the classifier fails or times out, the gateway does not call Gemini. This path checks prompts, not ordinary document edits or generated output.

Allowed prompts go to `gemini-3.5-flash-lite` via `generateContentStream`. Sidebar chunks build a reply on the requester’s screen. Inline chunks build a preview; only successful completion submits a normal document edit. The backend logs moderation time and time to Gemini’s first text separately. These are measurements per request, not a response-time guarantee.

[Gateway](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/documents/document.gateway.ts) · [Classifier](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/moderation/server.js) · [Gemini adapter](https://github.com/Marouanelaamiri/ft_transcendence/blob/63e8ecdd5c629af920354462aad54d0c75fcaece/backend/src/modules/ai/ai.service.ts). This is a source review. To demonstrate the system live, show two accounts in one room, reload after `saved`, remove a member while connected, and run one real Gemini request.

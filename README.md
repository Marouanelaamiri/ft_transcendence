*This project has been created as part of the 42 curriculum by malaamir, mozinedd, iaskour, aykassim.*

# DocFlow — ft_transcendence

## Description

DocFlow is a collaborative writing platform. Teams organize documents into workspaces, assign access roles, and write together through a live editor. An AI assistant can generate, summarize, rewrite, or translate text with streamed responses and content moderation.

<<<<<<< HEAD
<<<<<<<<< Temporary merge branch 1
The application includes workspace invitations and member roles, live document editing and presence, autosave and revision storage, and account settings with email verification and optional two-factor authentication. The repository also contains chat and friends features. The status of features that are still being integrated or tested is listed below.
=========
=======
<<<<<<< HEAD
<<<<<<< HEAD
The application also includes account verification, optional authenticator-based two-factor authentication, profiles and avatars, friends, private chat, presence, notifications, and administration tools.

This README describes the integrated submission branch. Module points are planned claims, not a statement that evaluation or security validation is complete. See **Evaluation readiness and known limitations** before the defense.
=======
The application includes workspace invitations and member roles, live document editing and presence, autosave and revision storage, and account settings with email verification and optional two-factor authentication. The repository also contains chat and friends features. The status of features that are still being integrated or tested is listed below.
>>>>>>> 1535d263c0e5e42be754386d062569e3f5ccdfbc
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
The application also includes account verification, optional authenticator-based two-factor authentication, profiles and avatars, friends, private chat, presence, notifications, and administration tools.

This README describes the integrated submission branch. Module points are planned claims, not a statement that evaluation or security validation is complete. See **Evaluation readiness and known limitations** before the defense.
>>>>>>> origin/aykassim

## Instructions

### Prerequisites

- Git, Docker Engine or Docker Desktop, and Docker Compose v2.
- Available host ports **8080** and **8443**.
- Network access to download container images, npm dependencies, and the moderation model during the first build.
- SMTP credentials and a verified sender for account verification, invitations, and password reset.
- An OpenRouter API key for AI generation. Other application features do not require this key.

The containers provide Node.js 20 and PostgreSQL 15; neither needs to be installed on the host.

### 1. Clone and configure

```bash
git clone https://github.com/Marouanelaamiri/ft_transcendence.git
cd ft_transcendence
cp .env.example .env
```

Edit the local `.env`:

| Variable | Purpose |
|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL initialization credentials |
| `DATABASE_URL` | Prisma connection URL using `database:5432` inside Compose |
| `JWT_SECRET` | Private, randomly generated signing secret |
| `VITE_BACKEND_URL` | `https://localhost:8443` |
| `FRONTEND_URL` | `https://localhost:8443`; used in emailed links |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE` | Mail server and transport settings |
| `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | Mail credentials and verified sender |
| `AI_API_KEY` | OpenRouter key |
| `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | Used when explicitly running the administrator seed |

Example database URL; replace the credentials and database name:

```dotenv
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_URL_ENCODED_PASSWORD@database:5432/YOUR_DB_NAME?schema=public
```

URL-encode reserved characters in the password used in `DATABASE_URL`. For SMTP, use your provider's supported settings; for example, Brevo commonly uses port 587 with `SMTP_SECURE=false` for STARTTLS. Replace the sample sender and login in `.env.example` with your own.

Generate a signing secret with:

```bash
openssl rand -hex 32
```

Keep real secrets in the ignored `.env`. Never put them into the README or commit them.

The AI service defaults to `openrouter/free`. To override it, configure `OPENROUTER_MODEL` and explicitly forward it in the backend's Compose environment.

### 2. Prepare database storage

The current Compose file binds PostgreSQL data to a developer-specific `goinfre/pgdata` directory under the host user's home. Confirm that this directory is suitable and writable on the evaluation machine.

Alternatively, change the database volume entry to:

```yaml
volumes:
  - pgdata:/var/lib/postgresql/data
```

Then add `pgdata:` to the top-level `volumes:` mapping alongside `avatars_data:` and `nginx_certs:`.

Use a fresh database for the agreed evaluation setup. Preserve existing data when changing storage paths.

### 3. Start the application

After configuration, start all services with one command:

```bash
docker compose up --build
```

Wait for PostgreSQL, the moderation model, and the backend to finish starting. Check startup if needed:

```bash
docker compose ps
docker compose logs --tail=80 backend nginx moderation
```

Open **[https://localhost:8443](https://localhost:8443)**.

- Port **8080** redirects HTTP requests to HTTPS on **8443**.
- Nginx generates a self-signed certificate for localhost/127.0.0.1 and persists it in `nginx_certs`. A fresh browser may show a certificate warning; trust the certificate for this local test environment.
- Browser-to-backend traffic uses the same HTTPS entry point, and Socket.IO upgrades use WSS.
- The WebSocket origin allowlist currently permits `https://localhost:8443`. Using an IP address, LAN hostname, or another domain requires consistent changes to origins, certificate configuration, and frontend URLs. Do not assume `127.0.0.1` or remote evaluation access works without configuring it.
- PostgreSQL, backend, frontend, and moderation service ports are not directly published by the current Compose file.

Register with an inbox you control, verify the account through its email link, and sign in.

After changing frontend/backend environment values, recreate the services so they receive the new values:

```bash
docker compose up -d --force-recreate frontend backend
```

### Database initialization strategy

The schema source of truth is [backend/prisma/schema.prisma](backend/prisma/schema.prisma). No SQL migrations are tracked in the current branch.

Backend startup runs:

```bash
npx prisma db push --skip-generate
npm run start:dev
```

Prisma Client is generated during the image build and by the development startup script. `db push` creates the schema directly from `schema.prisma` for the clean evaluation database; it does not replay a migration history.

On an existing database, a schema change can require destructive operations. Review that change and back up the data instead of automatically adding `--accept-data-loss` or resetting the database.

### Create the platform administrator

Administrator creation is an explicit seed step; ordinary registration does not grant a platform administrator role.

Fill the three `SUPER_ADMIN_*` values in `.env`. Once the database and schema are ready, Compose versions supporting `--env-from-file` can run:

```bash
docker compose run --rm --no-deps --env-from-file .env backend npx prisma db seed
```

The extra environment-file flag matters because the default backend Compose environment does not forward the `SUPER_ADMIN_*` variables. If your Compose version lacks this flag, explicitly pass those three variables through Compose before running `npx prisma db seed`.

The seed hashes the password, creates a verified `SUPER_ADMIN`, and skips creation when a platform administrator already exists.

### Build checks

These commands check compilation without running the normal backend startup command or applying schema changes:

```bash
docker compose run --rm --no-deps --build backend sh -c "npx prisma generate && npm run build"
docker compose run --rm --no-deps --build frontend npm run build
```

Compilation passing does not replace runtime, authorization, multi-user, or browser testing.

### Persistence and stopping

```bash
docker compose down
```

PostgreSQL data lives in the configured host bind directory or replacement database volume. Uploaded avatars live in `avatars_data`; TLS certificates live in `nginx_certs`. Database references and uploaded files must be retained together. If an avatar filename no longer exists, the fallback image can display, but the original upload must be restored or uploaded again.

## Technical Stack

| Layer | Choice and reason |
|---|---|
| Frontend | React, TypeScript, Vite, React Router, Tailwind CSS. Component-based UI, typed client code, routing, and shared styling. |
| Backend | NestJS on Node.js, with controllers, guards, DTO validation, dependency injection, and Socket.IO gateways. |
| Database | PostgreSQL with Prisma ORM. Relational constraints and transactions support membership, permissions, documents, and account data. |
| Deployment | Docker Compose and Nginx provide service isolation and a shared HTTPS entry point for the UI, API, and sockets. |
| AI | OpenRouter for streamed generation; Transformers.js with Xenova/toxic-bert for local input moderation. |
| Mail | Nodemailer with configurable SMTP for verification, recovery, and workspace invitations. |

The current Compose stack runs Vite's development server and the NestJS watch process. It is a development/evaluation setup, not a hardened production deployment.

## Request Flow

| Action | Flow |
|---|---|
| Load the UI | Browser → HTTPS Nginx → frontend Vite server |
| HTTP API | Browser → `/api/` → Nginx removes the prefix → NestJS → permissions/services → PostgreSQL |
| Open a document | Socket handshake verifies the cookie/JWT and session; `doc:join` verifies workspace/document access |
| Edit and save | Versioned full-text snapshots are accepted or rejected; accepted state is broadcast and buffered before a transactional save |
| Save feedback | `doc:save_status` distinguishes pending, saving, saved, and failed writes |
| AI request | Server checks access and request limits, moderates input, and streams generation only to the requester |
| Chat | Authenticated user/conversation checks precede sending; friendship is required to send, while previous conversation history remains accessible to its participants |
| Banned/deleted HTTP session | Backend returns a structured error; requests using `apiFetch` redirect banned users to `/banned` and invalid/deleted sessions to login |

HTTP redirects are request-driven. They do not by themselves terminate an already-established WebSocket.

## Database Schema

See [schema.prisma](backend/prisma/schema.prisma) for the complete schema.

| Models | Relationships and purpose |
|---|---|
| `User`, `AuthSession` | Accounts, password hashes, profile/2FA state, and expiring/revocable login sessions |
| `EmailVerificationToken`, `PasswordResetToken` | Hashed, expiring account-action tokens |
| `Workspace`, `Membership`, `Invitation` | Workspace lifecycle; unique user/workspace membership and ADMIN/EDITOR/VIEWER roles; recipient-bound invitations |
| `Document`, `DocumentRevision` | Workspace documents, authors, content versions, and saved snapshots |
| `Activity`, `AdminAuditLog` | User activity and platform administration records |
| `FriendRequest`, `Friendship` | Social requests and friend relationships |
| `Conversation`, `Message`, `Notification` | Private conversation history, read state, and notifications |

IDs are generally UUID-generated Prisma strings; timestamps use `DateTime`, and roles/statuses use enums. The unused `DeletedUser` tracking model has been removed. Conversation participants may become null after deletion, so the UI must handle a deleted participant without losing the remaining participant's history.

## Features List

| Feature | Current behavior | Contributors |
|---|---|---|
| Workspaces | Create, rename, delete, invite members, and manage roles | `iaskour` |
| Document management | Create/open/rename/delete and export according to permissions | `malaamir`, `iaskour` |
| Collaborative editor | Live document synchronization, version checks, stale-edit conflict handling, autosave/retries, revisions, and recoverable drafts | `malaamir` |
| Title editing and navigation | Local title draft committed on blur/Enter; workspace/document breadcrumbs and recent-document shortcuts | `malaamir` |
| AI assistant | Streamed sidebar prompts and inline actions, cancellation, access checks, rate limiting, and error feedback | `malaamir` |
| Moderation | Local toxicity classification before AI prompts and chat messages; unavailable moderation stops unchecked requests | `malaamir`, `mozinedd` |
| Accounts | Signup, email verification, password recovery, profile settings, avatars, and optional authenticator 2FA | `aykassim` |
| Session handling | HTTP session validation, banned-page responses, explicit logout revocation, and tracked session sockets; see the remaining revocation issue below | `aykassim`, `malaamir` |
| Social features | Friends, presence, private chat, conversation search, unread state, and deleted-participant history | `mozinedd` |
| Administration | Platform user/workspace views, bans, workspace suspension, deletion, and audit records | `iaskour`, `aykassim` |
| Activity | Recorded account/workspace/document events and a client activity chart; incomplete metrics are noted below | `aykassim`, `iaskour`, `malaamir` |

The editor uses versioned snapshots rather than CRDT or operational transformation. Stale edits are rejected and the client preserves a recovery draft; users may need to reconcile simultaneous changes manually. Wait for **Saved** before closing a document.

## Team Information

| 42 login | Role | Responsibilities |
<<<<<<< HEAD
<<<<<<<<< Temporary merge branch 1
=======
<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> origin/aykassim
|---|---|---|
| `malaamir` | Technical Lead / Developer | Editor, document sockets, AI streaming/moderation |
| `mozinedd` | Product Owner / Developer | Chat, friends, presence, and notifications |
| `iaskour` | Project Manager / Developer | Schema, workspaces, membership, invitations, permissions, administration, and export integration |
| `aykassim` | Developer | Frontend/backend setup, authentication, profile/avatar flows, mail, 2FA, sessions, and activity UI |
<<<<<<< HEAD
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
| --- | --- | --- |
| `malaamir` | Technical Lead / Developer | Nginx configuration and GitHub integration, including branches, pull requests, and merges. Document editor, realtime gateway, AI streaming, and moderation. |
| `mozinedd` | Product Owner / Developer | Chat, friends, and social presence. |
| `iaskour` | Project Manager / Developer | Prisma setup, schema, and migrations. Workspaces, invitations, roles, permissions, and export integration. |
| `aykassim` | Developer | NestJS and React/Vite configuration. Authentication, profiles, avatars, email verification, password reset, 2FA, and the activity view. |
<<<<<<< HEAD
=========
|---|---|---|
| `malaamir` | Technical Lead / Developer | Editor, document sockets, AI streaming/moderation |
| `mozinedd` | Product Owner / Developer | Chat, friends, presence, and notifications |
| `iaskour` | Project Manager / Developer | Schema, workspaces, membership, invitations, permissions, administration, and export integration |
| `aykassim` | Developer | Frontend/backend setup, authentication, profile/avatar flows, mail, 2FA, sessions, and activity UI |
>>>>>>>>> Temporary merge branch 2
=======
>>>>>>> 1535d263c0e5e42be754386d062569e3f5ccdfbc
=======
>>>>>>> origin/aykassim
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c

## Project Management

The team develops features on individual Git branches and integrates them through reviewed merges and pull requests. GitHub tracks code and integration history; Discord is used for coordination and blockers.

<<<<<<< HEAD
<<<<<<<<< Temporary merge branch 1
=======
<<<<<<< HEAD
<<<<<<< HEAD
Integration work combines peer fixes with existing authentication, editor, and permission behavior. Conflicts require reviewing the resulting behavior, not accepting one whole file version. Build checks and multi-account runtime checks are performed before promoting integrated work to `main`.
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
## Technical Stack

| Layer | Choice and purpose |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, and Tailwind CSS. React manages UI state; Vite runs the development server and builds the frontend. |
| Backend | Node.js and NestJS with TypeScript. Controllers handle HTTP requests, services implement application logic, and Socket.IO gateways handle live events. |
| Data | PostgreSQL and Prisma ORM. PostgreSQL provides relational constraints and transactions for users, workspaces, and documents. Prisma provides typed queries and schema migration tooling. |
| Infrastructure | Docker Compose manages the services. Nginx gives the browser one entry point for the app, `/api/`, and `/socket.io/`. |
| AI and mail | OpenRouter streams model output. A separate local Transformers.js service classifies prompts before generation. Nodemailer sends account verification and password-reset emails through Brevo SMTP. |

## Request flow

| Action | Request and response |
| --- | --- |
| Load the page | Browser → Nginx `/` → Vite. Vite returns the frontend assets and React runs in the browser. |
| Read documents | React → Nginx `/api/` → NestJS. Nginx strips `/api/`. After permission checks, Prisma queries PostgreSQL and JSON returns through Nginx. |
| Open a live editor | `useSocket` connects through `/socket.io/` with the HTTP-only `access_token` cookie. NestJS checks the JWT and `AuthSession`. `doc:join` checks document access. React receives `doc:sync` with text, title, version, and edit permission. |
| Edit and save | `doc:edit` sends a snapshot. Peers receive the accepted text. After roughly two seconds, Prisma writes text, version, revision, and activity in one transaction. `doc:save_status` reports the result. |
| Ask AI | The gateway checks access and rate limits, then calls local `Xenova/toxic-bert` moderation. OpenRouter streams allowed requests back to NestJS. `ai:stream_chunk` goes only to the requester. Inline output uses `doc:apply_inline_ai` with a base-version check before saving. |

## Database Schema

The source of truth is [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma). IDs are Prisma `String` fields, typically generated as UUIDs. Timestamps are `DateTime`; permissions and event types use enums.

| Models | Key fields and relationships |
| --- | --- |
| `User`, `AuthSession`, `EmailVerificationToken`, `PasswordResetToken` | `User` has a unique email, password hash, and verification and 2FA state. Sessions record expiry and revocation state. Verification and reset tokens store a hash and expiry. |
| `Workspace`, `Membership`, `Invitation` | A workspace has members and invitations. Membership joins a user and a workspace with an `ADMIN`, `EDITOR`, or `VIEWER` role; the pair is unique. |
| `Document`, `DocumentRevision` | A document belongs to a workspace and has an author, a title, text content, and a persisted version. A revision belongs to one document and stores a text snapshot and timestamp. |
| `Activity` | A typed event with an actor, timestamp, optional workspace and document references, and optional JSON metadata. |
| `FriendRequest`, `Friendship`, `Conversation`, `Message` | Friend records link users. A conversation links two users and has messages with a sender, timestamps, and read state. |

## Features List

| Feature | What it does | Contributors |
| --- | --- | --- |
| Document management | Lists, creates, opens, renames, and deletes documents according to workspace permissions; supports document export. | `malaamir`, `iaskour` (export and workspace integration) |
| Live editing and autosave | Uses authenticated Socket.IO rooms for edits, presence, typing, and cursors. The latest accepted full-text edit wins. Saves are buffered, failures can retry, and the UI shows save status. Document revisions and activity are recorded in PostgreSQL. | `malaamir` |
| AI writing assistant | Streams responses through OpenRouter. Supports sidebar prompts and inline text actions. Failed inline previews are discarded, and sidebar requests allow continued editing. | `malaamir` |
| Prompt moderation | A local classifier checks prompts before they reach OpenRouter. Blocked prompts or an unavailable moderation service stop generation. | `malaamir` |
| Recent documents | Added in the editor/sidebar update. Lists up to five successfully opened documents, per account and browser. Reopening moves a document to the top; a confirmed rename updates the open document's entry. This feature requires the three sidebar/storage files and the editor socket hook update. | `malaamir` |
| Workspaces and access | Creates and manages workspaces, invites members, assigns roles, and applies workspace permissions to documents. | `iaskour`, `malaamir` (editor permission integration) |
| Accounts and security | Signup, login, email verification and resend, password reset, profile settings, and authenticator-app 2FA. Local verification requires the mail configuration above. | `aykassim` |
| Activity | Records workspace and document events and displays account activity in settings. | `aykassim`, `iaskour`, `malaamir` |
| Chat and social interactions | Chat conversations and messages, friend requests, presence, and unread state. Verify the complete UI on the submission branch before claiming these flows. | `mozinedd` |
<<<<<<< HEAD
=========
=======
>>>>>>> 1535d263c0e5e42be754386d062569e3f5ccdfbc
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
Integration work combines peer fixes with existing authentication, editor, and permission behavior. Conflicts require reviewing the resulting behavior, not accepting one whole file version. Build checks and multi-account runtime checks are performed before promoting integrated work to `main`.
>>>>>>> origin/aykassim

## Modules

The team currently identifies **20 planned points: seven major modules × 2 points, plus six minor modules × 1 point**. Subject v21.2 requires at least 14 validated points. These are planned claims, not awarded points; the evaluator decides whether each implementation satisfies the subject.

<<<<<<< HEAD
<<<<<<<<< Temporary merge branch 1
=======
<<<<<<< HEAD
<<<<<<< HEAD
The two real-time entries below describe different parts of the implementation. **Real-time features** covers the Socket.IO infrastructure and event lifecycle. **Real-time collaborative editing** covers how the document editor synchronizes and protects shared document content. This distinction avoids presenting the same capability twice.
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
| Module | Points | Presentation owner | Evidence to demonstrate |
| --- | ---: | --- | --- |
| Frontend and backend frameworks | Major, 2 | `aykassim` | React/Vite and NestJS configuration |
| Real-time features | Major, 2 | `malaamir` | Authenticated document rooms, broadcasts, presence, and connection cleanup |
| LLM system interface | Major, 2 | `malaamir` | Text generation, streaming, per-user rate limiting, and error feedback |
| User interaction | Major, 2 | `mozinedd` and `aykassim` | Chat, friends, and profile viewing |
| Advanced permissions | Major, 2 | `iaskour` | Server-side roles, workspace controls, and required user-management actions |
| Organization system | Major, 2 | `iaskour` | Workspace lifecycle, membership, and authorized workspace actions |
| Standard user management | Major, 2 | `aykassim` and `mozinedd` | Accounts, profiles, avatars, and friends with online status |
| Content moderation AI | Minor, 1 | `malaamir` | Local toxicity classification and the app’s block and failure feedback |
| Database ORM | Minor, 1 | `iaskour` | Prisma setup, schema, typed queries, and migration workflow |
| Two-factor authentication | Minor, 1 | `aykassim` | Authenticator enrollment and verified login |
| User activity analytics and insights | Minor, 1 | `aykassim` and `iaskour` | Activity view, filters, and insights |
<<<<<<< HEAD
=========
=======
>>>>>>> 1535d263c0e5e42be754386d062569e3f5ccdfbc
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
The two real-time entries below describe different parts of the implementation. **Real-time features** covers the Socket.IO infrastructure and event lifecycle. **Real-time collaborative editing** covers how the document editor synchronizes and protects shared document content. This distinction avoids presenting the same capability twice.
>>>>>>> origin/aykassim

| Module | Planned points | Presentation owner | Evidence / remaining verification |
|---|---:|---|---|
| Frontend and backend frameworks | Major, 2 | `aykassim` | React and NestJS architecture |
| Real-time features | Major, 2 | `malaamir` | Authenticated Socket.IO connections, document/chat rooms, presence, event broadcasting, and connection/session lifecycle |
| LLM system interface | Major, 2 | `malaamir` | Generation, streaming, cancellation, errors, and limits with a working provider |
| User interaction | Major, 2 | `mozinedd`, `aykassim` | Profiles, friends, and chat between accounts |
| Advanced permissions | Major, 2 | `iaskour` | Server-enforced platform/workspace roles and user-management actions |
| Organization system | Major, 2 | `iaskour` | Workspace create/read/update/delete and authorized membership actions |
| Standard user management | Major, 2 | `aykassim`, `mozinedd` | Profiles, avatar/default avatar, friends, and presence |
| Real-time collaborative editing | Minor, 1 | `malaamir` | Shared document synchronization, version checks, stale-edit conflict handling, autosave/retry, revisions, and recoverable drafts |
| Content moderation AI | Minor, 1 | `malaamir` | Classification, blocking, and failure handling |
| Notification system | Minor, 1 | `mozinedd` | Chat/friend notifications exist; complete lifecycle coverage needs verification/work |
| Database ORM | Minor, 1 | `iaskour` | Prisma schema, relations, queries, and transactions; clean evaluation uses `db push` |
| Two-factor authentication | Minor, 1 | `aykassim` | Enrollment, verification, login challenge, disable, and session handling |
| Activity analytics and insights | Minor, 1 | `aykassim`, `iaskour` | Activity chart exists; broken active-time request and incomplete metrics need work |

`malaamir`'s planned presentation allocation is **six points**: real-time features (2), LLM system interface (2), real-time collaborative editing (1), and content moderation AI (1). Infrastructure and integration are supporting contributions.

## Individual Contributions

<<<<<<< HEAD
<<<<<<<<< Temporary merge branch 1
=======
<<<<<<< HEAD
<<<<<<< HEAD
=======
>>>>>>> origin/aykassim
- **malaamir:** Built the real-time collaborative document editor, authenticated document rooms, shared-document synchronization, version checks and conflict recovery, autosave/retry and revision flow, AI streaming/cancellation and moderation integration, breadcrumbs, recent documents, and title editing. Worked on HTTPS and integration. Challenges included stale document versions, interrupted saves, and combining peer session changes without losing existing editor protections.
- **mozinedd:** Built friends, chat, notifications, presence, unread/read state, and the redesigned conversation UI. Integration includes preserving conversation history while preventing sends to deleted users or former friends.
- **iaskour:** Built workspace lifecycle, invitations, membership/role checks, administration and schema work, with export integration. Challenges include retaining active workspace administrators and handling concurrent membership/invitation actions.
- **aykassim:** Built authentication, verification/recovery mail, profiles and uploads, 2FA, session responses, and activity UI. Integration fixes preserve authentication state during profile updates and distinguish banned/deleted accounts.
<<<<<<< HEAD
=======
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c
- **`malaamir`** configured Nginx and coordinated GitHub branch, pull request, and merge integration. Built the document editor and authenticated rooms, autosave and retries, AI streaming, and moderation. The editor tracks accepted live text, committed text, and temporary AI previews.
- **`mozinedd`** built chat and friends, including presence, message delivery, and read state.
- **`iaskour`** owns Prisma configuration, the schema, and migrations. Built workspace pages, invitations, membership roles, permission checks, and document export integration.
- **`aykassim`** owns NestJS and React/Vite configuration. Built account and profile flows, password reset, email verification, 2FA, and the activity view.
<<<<<<< HEAD
=========
- **malaamir:** Built the real-time collaborative document editor, authenticated document rooms, shared-document synchronization, version checks and conflict recovery, autosave/retry and revision flow, AI streaming/cancellation and moderation integration, breadcrumbs, recent documents, and title editing. Worked on HTTPS and integration. Challenges included stale document versions, interrupted saves, and combining peer session changes without losing existing editor protections.
- **mozinedd:** Built friends, chat, notifications, presence, unread/read state, and the redesigned conversation UI. Integration includes preserving conversation history while preventing sends to deleted users or former friends.
- **iaskour:** Built workspace lifecycle, invitations, membership/role checks, administration and schema work, with export integration. Challenges include retaining active workspace administrators and handling concurrent membership/invitation actions.
- **aykassim:** Built authentication, verification/recovery mail, profiles and uploads, 2FA, session responses, and activity UI. Integration fixes preserve authentication state during profile updates and distinguish banned/deleted accounts.
>>>>>>>>> Temporary merge branch 2
=======
>>>>>>> 1535d263c0e5e42be754386d062569e3f5ccdfbc
=======
>>>>>>> origin/aykassim
>>>>>>> 54366b44df0e26f147687db60ff714a4e79eb17c


### Evaluation demonstration

1. Start from a fresh, correctly configured evaluation database with one Compose command; confirm HTTPS and WSS on the intended hostname.
2. Open the legal pages while signed out and check meaningful content and visible navigation.
3. Register two users in separate browser profiles, verify their emails, and demonstrate login/profile/avatar/default-avatar behavior.
4. Invite a user to a workspace. Demonstrate ADMIN/EDITOR/VIEWER permissions by attempting operations directly as well as through the UI.
5. Open the same document in both profiles. Demonstrate presence, edits, version conflicts, recovery drafts, autosave, rename, refresh persistence, and removal of access.
6. Demonstrate chat, friend acceptance/removal, unread state, retained deleted-participant history, and blocked unauthorized sends.
7. Demonstrate 2FA and recovery; verify that logout, password changes/resets, bans, and deletion invalidate the appropriate HTTP and established socket sessions.
8. Demonstrate AI generation and streaming with a real provider key, blocked prompts, provider/moderation failures, cancellation, and request limits.
9. Check every presented page in the latest stable Chrome with DevTools open. The subject requires no JavaScript warnings/errors in the browser console.
10. Present module evidence and each team member's contribution; keep claims aligned with the implemented submission revision.

## Resources

- [React](https://react.dev/learn), [TypeScript](https://www.typescriptlang.org/docs/), [Vite](https://vite.dev/guide/), [Tailwind CSS](https://tailwindcss.com/docs)
- [NestJS](https://docs.nestjs.com/), [Socket.IO](https://socket.io/docs/v4/), [Nginx WebSocket proxying](https://nginx.org/en/docs/http/websocket.html)
- [Prisma ORM](https://www.prisma.io/docs/orm), [Prisma db push](https://www.prisma.io/docs/orm/reference/prisma-cli-reference#db-push), [PostgreSQL](https://www.postgresql.org/docs/)
- [Docker Compose](https://docs.docker.com/compose/), [OpenRouter](https://openrouter.ai/docs), [Transformers.js](https://huggingface.co/docs/transformers.js), [Xenova/toxic-bert](https://huggingface.co/Xenova/toxic-bert)
- [Brevo SMTP setup](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)
- 42 `ft_transcendence` subject v21.2 supplied for the team's evaluation; consult the official subject for full requirements.

### AI Usage

AI tools helped explain NestJS, Socket.IO, React, Prisma, and Docker concepts; review and combine code changes; debug editor, authentication, avatar, and deployment issues; draft documentation and evaluation checks; and perform a source-level security review with isolated probes.
*This project has been created as part of the 42 curriculum by malaamir, mozinedd, iaskour, aykassim.*

# DocFlow: ft_transcendence

## Description

DocFlow is a collaborative writing platform. Teams create workspaces, invite members, assign roles, and edit shared documents live. The writing assistant streams answers in a sidebar or proposes replacements for selected text. DocFlow also includes private chat, friends, account security, and workspace administration.

## Instructions

### Prerequisites

- Git, Docker Engine or Docker Desktop, and Docker Compose v2.
- Host ports **8080** and **8443** available. The backend, database, frontend, and moderation services are reached through the stack, not directly from the host.
- Network access for container images, npm dependencies, and the moderation model on first startup.
- SMTP credentials and a verified sender for email verification, password recovery, and workspace invitations.
- An OpenRouter key to demonstrate AI generation. It is not required for ordinary account or document features.

The Dockerfiles use Node.js 20, and Compose uses PostgreSQL 15. Neither needs to be installed directly on the host.

### 1. Clone and configure

```bash
git clone https://github.com/Marouanelaamiri/ft_transcendence.git
cd ft_transcendence
cp .env.example .env
```

For evaluation, use the official submission checkout if your campus provided a separate repository. Only copy `.env.example` over to `.env` on a fresh checkout.

| Setting | What to configure |
|---|---|
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | PostgreSQL initialization credentials and database name |
| `DATABASE_URL` | Prisma URL pointing at `database:5432`; the database name should match `DB_NAME` on a fresh install |
| `JWT_SECRET` | A private random signing secret, for example from `openssl rand -hex 32` |
| `FRONTEND_URL`, `VITE_BACKEND_URL` | Set both to `https://localhost:8443` for the default evaluation setup |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | SMTP server, account credentials, and verified sender |
| `AI_API_KEY` | OpenRouter API key for the writing assistant |
| `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | **Required at backend startup.** Use a unique email and a strong password for the seeded administrator |

Example URL with placeholders:

```dotenv
DATABASE_URL=postgresql://YOUR_DB_USER:YOUR_URL_ENCODED_PASSWORD@database:5432/YOUR_DB_NAME?schema=public
```

URL-encode reserved characters in the URL password, but use the original password for `DB_PASSWORD`. Override the example SMTP login and sender with your own. Keep real values in the Git-ignored `.env`; do not include them in documentation or commit them. OpenRouter defaults to `openrouter/free`; a different `OPENROUTER_MODEL` has to be forwarded to the backend container explicitly.

### 2. Prepare PostgreSQL storage

The default Compose configuration mounts `${HOME}/goinfre/pgdata` into PostgreSQL. Make sure this directory is writable. For a clean evaluation, use unused storage and a fresh database. If you need portable storage, replace the database bind mount with `pgdata:/var/lib/postgresql/data` and declare `pgdata:` in the top-level Compose `volumes` section.

Do not reset or delete an existing database to prepare the demo. If Prisma reports `P3005`, it found an existing non-empty schema without migration history. Point the evaluation at a separate empty database; baseline an existing database only after checking that its schema matches the initial migration.

### 3. Start DocFlow

```bash
make up
```

Open **[https://localhost:8443](https://localhost:8443)**. HTTP on port 8080 redirects to HTTPS on 8443. The generated localhost certificate is self-signed; a fresh browser can warn until it is trusted locally. The default Nginx, document gateway, and chat gateway configuration uses the exact browser origin `https://localhost:8443`. A LAN address or domain requires matching certificate, origin allowlist, and environment settings.

The backend container runs the following steps in order:

1. `npx prisma migrate deploy` applies the checked-in [initial PostgreSQL migration](backend/prisma/migrations/20261207143538_init/migration.sql). It enables `citext` before creating the tables.
2. `npx prisma db seed` creates a verified `SUPER_ADMIN` with an Argon2-hashed password, or skips creation when an admin already exists. Compose passes all three `SUPER_ADMIN_*` variables; they must be non-empty even on subsequent starts. The seed does not promote an ordinary user or reset an existing admin’s password.
3. `npm run start:dev` generates Prisma Client and starts NestJS. Despite its name, the current script starts without watch mode.

Look for the migration result, the seed result, and **NestJS Backend is running on port 3000**. Check the running services and logs if startup fails:

```bash
docker compose ps -a
docker compose logs --tail=80 backend nginx moderation
```

Use the seeded credentials to open **Administration**. For ordinary users, register with an inbox you control and follow the verification link. The public **Privacy Policy** and **Terms of Service** are linked in the sign-in and registration footer. The updated authentication layout shows its left artwork on wider screens.

After changing `.env`, recreate the affected containers so they receive the new values. For example:

```bash
docker compose up -d --force-recreate backend frontend nginx
```

### Makefile Commands

The project provides a Makefile to simplify Docker Compose operations.

| Command | Description |
|---|---|
| `make` | Build and start all services |
| `make up` | Build and start all services |
| `make down` | Stop and remove containers |
| `make stop` | Stop running containers |
| `make clean` | Remove containers and orphan containers |
| `make re` | Stop, rebuild, and restart the project |

All these commands preserve persistent database data and named volumes.

## Technical Stack

| Layer | Technology and role |
|---|---|
| Frontend | React, TypeScript, React Router, Vite, and Tailwind CSS for the UI |
| Backend | NestJS on Node.js, using controllers, DTO validation, guards, services, and Socket.IO gateways |
| Storage | PostgreSQL and Prisma for relational data, migrations, queries, and transactions |
| Deployment | Docker Compose and Nginx for a shared HTTPS/WSS entry point |
| AI | OpenRouter streams generation; a separate Transformers.js service runs `Xenova/toxic-bert` locally for moderation |
| Mail | Nodemailer and configurable SMTP for account and workspace emails |

## Request Flow

| Action | What happens |
|---|---|
| Load the app or call the API | Nginx serves the frontend through Vite and forwards `/api/` to NestJS after removing the prefix |
| Join a document | Socket.IO authenticates the connection; the gateway checks document access and returns the current text, version, and edit permission |
| Edit and save | The gateway accepts a full-text snapshot only if its base version is current. It broadcasts the accepted version immediately and schedules a PostgreSQL save. A stale edit is rejected, and the browser keeps an unsaved draft available to copy |
| Ask sidebar AI | The gateway checks access and request limits, moderates the prompt locally, and streams the result back to the requester. It does not rewrite the document |
| Apply inline AI | The requester previews the result first. On Apply, the server validates permissions, selection range, and base version before replacing only that range |
| Chat | The server checks the conversation and sending permissions, moderates the message, and delivers it to the participants |

The editor does not automatically merge simultaneous full-text edits. Wait for **Saved** before closing a document.

## Database Schema

See [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma) for the complete schema.

| Models | Purpose |
|---|---|
| `User`, `AuthSession`, `EmailVerificationToken`, `PasswordResetToken` | Profiles, password hashes, verification, 2FA, and revocable login sessions |
| `Workspace`, `Membership`, `Invitation` | Workspace lifecycle, invitations, and ADMIN/EDITOR/VIEWER membership |
| `Document`, `DocumentRevision` | Document content, persisted versions, and saved snapshots |
| `FriendRequest`, `Friendship`, `Conversation`, `Message` | Social connections, private chat history, and message read state |
| `Activity`, `AdminAuditLog` | User activity and administrative audit records |

## Features

- **Workspaces and documents:** Workspace creation, invitations, role changes, document management and export, and recent-document shortcuts.
- **Collaborative editor:** Live text, presence, typing and cursors, version checks, save feedback, and recovery of rejected drafts.
- **AI writing tools:** Streamed sidebar answers, inline previews and Apply, cancellation, and local content moderation.
- **Accounts and administration:** Sign-up, email verification, sign-in, password recovery, profile and avatar settings, authenticator 2FA, and platform/workspace administration.
- **Friends and chat:** Friend requests, private conversations, presence.
- **Activity:** Recent activity, a seven-day document-actions chart, and a messages-sent count. Document actions include creation, renaming, and edits.

## Team Information and Individual Contributions

| 42 login | Role | Contributions |
|---|---|---|
| `malaamir` | Technical Lead / Developer | Live editor, document gateway and rooms, version checks, autosave and recovery, AI streaming and moderation |
| `mozinedd` | Product Owner / Developer | Friends, social presence, private chat, message delivery, conversation UI |
| `iaskour` | Project Manager / Developer | PostgreSQL/Prisma integration, workspace management, invitations, roles and permissions, platform administration, export integration |
| `aykassim` | Developer , authentication, redesigned sign-in and registration, email verification and password recovery, profiles and avatars, 2FA, Activity UI, legal pages, HTTPS |

## Project Management

The team developed on individual branches, reviewed and integrated changes through GitHub pull requests, and coordinated tasks and blockers through Discord. Shared interfaces include the authenticated user, workspace membership rules, and WebSocket event types. The submission revision should be tested from a fresh checkout so a developer’s existing database cannot hide setup failures.

## Modules

The team plans to present **19 points: seven majors worth 2 points each and five minors worth 1 point each**. The subject requires at least **14 validated points** and mandatory project compliance. The table lists planned claims, not awarded points. Shared modules are counted once.

| Module | Points | Presentation owner | Evidence to demonstrate |
|---|---:|---|---|
| Frontend and backend frameworks | Major, 2 | `aykassim` | React and NestJS architecture |
| Real-time features | Major, 2 | `malaamir` | Authenticated Socket.IO connections, rooms, event broadcast, and presence |
| LLM system interface | Major, 2 | `malaamir` | Working provider, live streaming, cancellation, and error handling |
| User interaction | Major, 2 | `mozinedd`, `aykassim` | Profiles, friends, and private chat between accounts |
| Advanced permissions | Major, 2 | `iaskour` | Platform and workspace roles and available administration actions; confirm complete subject coverage |
| Organization system | Major, 2 | `iaskour` | Workspace lifecycle, invitations, and authorized membership actions |
| Standard user management | Major, 2 | `aykassim`, `mozinedd` | Profiles, avatars, friends, and presence |
| Real-time collaborative editing | Minor, 1 | `malaamir` | Two users editing the same document, version conflicts, draft recovery, and autosave |
| Content moderation AI | Minor, 1 | `malaamir` | Local classification and feedback for blocked content or unavailable moderation |
| Database ORM | Minor, 1 | `iaskour` | Prisma schema, relations, migrations, and transactions |
| Two-factor authentication | Minor, 1 | `aykassim` | Enrollment, sign-in challenge, disable, and session handling |
| Activity analytics and insights | Minor, 1 | `aykassim` | Seven-day document actions, messages sent, and recent activity |


## Evaluation Checklist

1. Use a clean checkout and empty database. Run the single Compose startup command and confirm the migration, seed, HTTPS, and WSS.
2. Open the landing page and both legal pages signed out. Test the links from sign-in and registration as well as direct refresh.
3. Sign in as the seeded administrator and open Administration. Register and verify two ordinary users in separate browser profiles; check profile and avatar behavior.
4. Invite a collaborator, demonstrate EDITOR and VIEWER behavior, then show live edits, save status, and persistence after reload.
5. Show friends, private chat, and the Activity dashboard. Verify 2FA enrollment, sign-in, disable, and the expected session behavior.
6. Run live AI generation with the intended provider key, show a moderated request, and demonstrate the distinction between sidebar answers and inline Apply.
7. Rehearse on the latest stable Chrome on the evaluation machine. Check the console and verify that the final submitted revision matches the one rehearsed.

## Resources

- [React](https://react.dev/learn), [Vite](https://vite.dev/guide/), [TypeScript](https://www.typescriptlang.org/docs/), [Tailwind CSS](https://tailwindcss.com/docs)
- [NestJS](https://docs.nestjs.com/), [Socket.IO](https://socket.io/docs/v4/), [Nginx WebSocket proxying](https://nginx.org/en/docs/http/websocket.html)
- [Prisma documentation](https://www.prisma.io/docs/orm), [PostgreSQL](https://www.postgresql.org/docs/), [Docker Compose](https://docs.docker.com/compose/)
- [OpenRouter](https://openrouter.ai/docs), [Transformers.js](https://huggingface.co/docs/transformers.js), [Xenova/toxic-bert](https://huggingface.co/Xenova/toxic-bert)
- The official 42 `ft_transcendence` subject v21.2 for mandatory requirements and module criteria.

### AI Usage

AI tools helped explain React, NestJS, Socket.IO, Prisma, and Docker; review code; debug editor, authentication, avatar, and deployment issues; suggest tests; and draft documentation. The team reviewed the suggestions and remains responsible for the code and its validation. OpenRouter and the local moderation classifier are separate features of the finished app.

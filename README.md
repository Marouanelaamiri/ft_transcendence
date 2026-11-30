*This project has been created as part of the 42 curriculum by malaamir, mozinedd, iaskour, aykassim.*

# DocFlow — ft_transcendence

## Description

DocFlow is a collaborative writing workspace. It gives a team one place to organize documents, control access, and see edits from other people as they happen. An AI assistant can draft, summarize, translate, or rewrite text inside the editor or answer a prompt in the side panel.

The application includes workspace invitations and member roles, live document editing and presence, autosave and revision storage, and account settings with email verification and optional two-factor authentication. The repository also contains chat, friends, and notification backend features. The status of features that are still being integrated or tested is listed below.

## Instructions

### Prerequisites

- Git, Docker Engine or Docker Desktop, and Docker Compose v2 (`docker compose`).
- The containers supply Node.js 20 for the backend and PostgreSQL 15. You do not need to install either on the host.
- An OpenRouter key is needed for AI generation only. The moderation service also needs network access when downloading its model.
- Use Mailpit for the local verification and password reset flows, or configure an SMTP provider.

### Run locally

1. Clone the repository and create the local environment file:

   ```bash
   git clone https://github.com/Marouanelaamiri/ft_transcendence.git
   cd ft_transcendence
   cp .env.example .env
   ```

2. Set `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. Update `DATABASE_URL` to match, using `database:5432` as its host and port and `?schema=public` at the end. Set a private `JWT_SECRET`; `openssl rand -hex 32` generates one if OpenSSL is installed on your host. For AI, set `AI_API_KEY` to your OpenRouter key. The default model selector is `openrouter/free`; to override it, set `OPENROUTER_MODEL` and forward that variable under `backend.environment` in Compose. Keep `.env` and real secrets out of Git.

3. In `docker-compose.yml`, replace the developer-specific PostgreSQL bind path with a writable path on your machine, or use a named volume. For a named volume, use `- pgdata:/var/lib/postgresql/data` under `database.volumes` and add `pgdata:` under the top-level `volumes:` alongside `avatars_data:`. A new volume starts with an empty database.

4. For local email, add these settings to `.env`:

   ```dotenv
   FRONTEND_URL=http://localhost:8080
   SMTP_HOST=mailpit
   SMTP_PORT=1025
   SMTP_SECURE=false
   SMTP_USER=
   SMTP_PASSWORD=
   MAIL_FROM="DocFlow <no-reply@docflow.test>"
   ```

   On the checked version of `main`, add `- FRONTEND_URL=${FRONTEND_URL}` under `backend.environment`. If Compose has no Mailpit service, add this block under `services:`, alongside `backend`:

   ```yaml
     mailpit:
       image: axllent/mailpit:latest
       ports:
         - "127.0.0.1:8025:8025"
   ```

   If Prisma reports `P1012` for the missing opposite side of `EmailVerificationToken.user`, confirm that `model User` in `backend/prisma/schema.prisma` contains `emailVerificationTokens EmailVerificationToken[]`. This is the Prisma relation back to the tokens; it does not add a database column.

5. Build and start the stack from the repo root:

   ```bash
   docker compose up --build
   ```

   The backend runs `prisma migrate deploy` at startup. Wait for it to report that NestJS is listening, then open [DocFlow](http://localhost:8080). Register, open the message in [Mailpit](http://localhost:8025), follow the verification link, and log in. Mailpit captures development email locally. After changing environment variables on a running stack, run `docker compose up -d --force-recreate backend` and request a new message; old links keep their original URLs.

   To check the frontend and backend builds, run `docker compose exec frontend npm run build` and `docker compose exec backend npm run build`. Use `docker compose logs --tail=80 backend` for startup or mail errors.

**Evaluation setup:** The checked Nginx configuration serves HTTP on port 8080 for local development. The 42 subject requires HTTPS for connections to the backend from outside the stack. Configure TLS and verify HTTPS and secure WebSockets on the evaluation machine. The application must also expose accessible Privacy Policy and Terms of Service pages with meaningful content. These are mandatory checks, separate from module points.

### Demo

1. Register two accounts in separate browser profiles. Verify both through Mailpit.
2. Create a workspace, invite the second account, and open the same document in both browsers. Show live edits and presence, then refresh after the editor reports **Saved**.
3. Change a member's role and demonstrate that the server enforces the new permissions. Show the difference between viewing and editing.
4. Ask the AI panel for a short draft, then select text in the editor and try an inline action. Show streamed output and how a blocked prompt or provider error is displayed.
5. If the Recent documents change is included in your checkout, open two documents, reopen the older one from the left sidebar, then rename it. Check that its title updates when the server confirms the rename.

## Resources

- [React](https://react.dev/learn), [Vite](https://vite.dev/guide/), and [Tailwind CSS v3](https://v3.tailwindcss.com/docs/installation)
- [NestJS](https://docs.nestjs.com/), [Socket.IO](https://socket.io/docs/v4/), and [Nginx WebSocket proxying](https://nginx.org/en/docs/http/websocket.html)
- [Prisma ORM](https://www.prisma.io/docs/orm) and [PostgreSQL](https://www.postgresql.org/docs/)
- [OpenRouter](https://openrouter.ai/docs), [Transformers.js](https://huggingface.co/docs/transformers.js), and [Mailpit](https://mailpit.axllent.org/)

**AI usage in development:** AI tools helped explain WebSocket and Prisma concepts, review code paths, debug Docker and frontend issues, draft and revise code for the editor and Recent documents, and prepare documentation and demo checks. AI-generated suggestions were inputs to development; the team remains responsible for reviewing, testing, and explaining the submitted code. The product's AI assistant is a separate feature.

## Team Information

| 42 login | Role | Responsibilities |
| --- | --- | --- |
| `malaamir` | Technical Lead / Developer | Initial project configuration, document editor and realtime gateway, AI streaming and moderation. |
| `mozinedd` | Product Owner / Developer | User interaction flows: chat, friends, presence, and notifications. |
| `iaskour` | Project Manager / Developer | Workspace screens, invitations, roles and permissions, and workspace schema and migration work. |
| `aykassim` | Developer | Authentication, account and profile settings, email verification, password reset, 2FA, and the user activity view. |

## Project Management

We split the project by feature: each developer worked on the frontend and backend for their area. We used branches, commits, and pull requests on GitHub to integrate changes into `main`, and Discord to coordinate work and discuss blockers. The shared interfaces mattered most at integration: account identity comes from authentication, document access comes from workspace permissions, and the editor and dashboard use the same document and workspace IDs. See [the team work split](FT_Transcendence_TEAM_WORK%20.md) for the planned responsibilities; implementation credits are below.

## Technical Stack

| Layer | Choice and purpose |
| --- | --- |
| Frontend | React, TypeScript, Vite, React Router, and Tailwind CSS. React manages UI state; Vite runs the development server and builds the frontend. |
| Backend | Node.js and NestJS with TypeScript. Controllers handle HTTP requests, services implement application logic, and Socket.IO gateways handle live events. |
| Data | PostgreSQL and Prisma ORM. PostgreSQL provides relational constraints and transactions for users, workspaces, and documents. Prisma provides typed queries and migration history. |
| Infrastructure | Docker Compose manages the services. Nginx gives the browser one entry point for the app, `/api/`, and `/socket.io/`. |
| AI and mail | OpenRouter streams model output. A separate local Transformers.js service classifies prompts before generation. Nodemailer sends account messages over SMTP, with Mailpit for local testing. |

## Database Schema

The source of truth is [`backend/prisma/schema.prisma`](backend/prisma/schema.prisma). IDs are Prisma `String` fields, typically generated as UUIDs. Timestamps are `DateTime`; permissions and event types use enums.

| Models | Key fields and relationships |
| --- | --- |
| `User`, `EmailVerificationToken`, `PasswordResetToken` | `User` has a unique email, password hash, and verification and 2FA state. Tokens reference a user and store a token hash and expiration. |
| `Workspace`, `Membership`, `Invitation` | A workspace has members and invitations. Membership joins a user and a workspace with an `ADMIN`, `EDITOR`, or `VIEWER` role; the pair is unique. |
| `Document`, `DocumentRevision` | A document belongs to a workspace and has an author, a title, and text content. A revision belongs to one document and stores a text snapshot and timestamp. |
| `Activity` | A typed event with an actor, timestamp, optional workspace and document references, and optional JSON metadata. |
| `FriendRequest`, `Friendship`, `Notification`, `Conversation`, `Message` | Friend records link users. Notifications have recipients and optional read state. A conversation links two users and has messages with a sender and timestamps. |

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
| Chat and social interactions | Backend chat conversations and messages, friend requests, presence, unread state, and notifications. Verify the complete UI on the submission branch before claiming these flows. | `mozinedd` |

## Modules

The team's original selection totals **19 planned points**: **7 Majors × 2 + 5 Minors × 1**. This is a plan, not an evaluation result. A module earns points only when the full subject requirements are demonstrated.

| Chosen module | Points | Why we chose it and how it is implemented | Contributors |
| --- | ---: | --- | --- |
| Frontend and backend frameworks | Major · 2 | React and NestJS structure the UI and API. | `malaamir` (initial setup), whole team |
| Real-time features | Major · 2 | Socket.IO rooms deliver document updates and presence to connected editors. | `malaamir` |
| LLM system interface | Major · 2 | Users request writing help; the backend streams output, limits prompt frequency, and reports provider errors. | `malaamir` |
| User interaction | Major · 2 | Chat, profiles, and friends help collaborators communicate. Confirm the full UI for all three flows on the submitted commit. | `mozinedd`, `aykassim` (profiles) |
| Advanced permissions | Major · 2 | Workspace roles restrict actions. The subject also requires user view, edit, and deletion; workspace member controls alone do not complete this module. | `iaskour` |
| Organization system | Major · 2 | Workspaces group documents and members; permissions control actions inside each workspace. | `iaskour`, `malaamir` (documents) |
| Standard user management and authentication | Major · 2 | Accounts, profiles, avatar handling, and secure login. Verify signup through login from a clean clone, and demonstrate profile, friend, and online-status requirements. | `aykassim`, `mozinedd` (friends and presence) |
| Content moderation AI | Minor · 1 | The local classifier rejects blocked AI prompts before generation. | `malaamir` |
| Notification system | Minor · 1 | Stores and delivers social notifications. Confirm the subject's wider creation, update, and deletion event coverage before claiming this module. | `mozinedd` |
| Database ORM | Minor · 1 | Prisma models, typed client queries, and migrations connect NestJS to PostgreSQL. | `malaamir` (initial setup), `iaskour` (workspace models), whole team |
| Two-factor authentication | Minor · 1 | Users enroll an authenticator using a QR code and enter a time-based code at login. | `aykassim` |
| User activity analytics and insights | Minor · 1 | Activity records power the account activity view. Demonstrate the available insights and filters at evaluation. | `aykassim`, `iaskour`, `malaamir` |

Email verification supports account management. Recent documents supports navigation. Neither is counted as a separate module.

## Individual Contributions

- **`malaamir`:** Set up the initial NestJS, React/Vite, Prisma, Docker, and Nginx integration. Built the document editor, authenticated rooms, save buffering and retries, AI streaming, and prompt moderation. A key challenge was keeping sent edits, saved edits, and temporary AI previews separate when requests fail or overlap.
- **`mozinedd`:** Built the friends, chat, and notifications backend, including conversation/message handling and presence and read state. Keeping unread counts and live messages consistent required coordinating database writes with socket events.
- **`iaskour`:** Built workspace pages, member and invitation management, role checks, workspace migrations, document export, and the workspace Tailwind work. Keeping the same access rules across invitation flows, documents, and UI controls was a major integration task.
- **`aykassim`:** Built account and profile flows, password reset, email verification, 2FA, and the activity view. Verification introduced a second state after registration: the account exists, but login must wait until the link succeeds. Local SMTP and the frontend URL must work together for that flow.

## Known Limitations

- Editing uses full-text snapshots and last-write-wins. Concurrent snapshots can overwrite earlier edits to the same document; the editor does not merge individual text operations.
- An edit may be visible to collaborators before it reaches PostgreSQL. Wait for **Saved** before closing the application during the demo.
- Recent documents is browser-local. It does not sync across devices or monitor titles for documents that are not open.
- OpenRouter availability, model selection, and provider limits can affect generation. Mailpit captures local test mail and does not demonstrate delivery to a real inbox.

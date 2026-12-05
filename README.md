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
- Brevo SMTP credentials and a configured Brevo sender for verification and password reset emails.

### Run locally

1. Clone the repository and create the local environment file:

   ```bash
   git clone https://github.com/Marouanelaamiri/ft_transcendence.git
   cd ft_transcendence
   cp .env.example .env
   ```

2. Set `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. Update `DATABASE_URL` to match, using `database:5432` as its host and port and `?schema=public` at the end. Set a private `JWT_SECRET`; `openssl rand -hex 32` generates one if OpenSSL is installed on your host. For AI, set `AI_API_KEY` to your OpenRouter key. The default model selector is `openrouter/free`; to override it, set `OPENROUTER_MODEL` and forward that variable under `backend.environment` in Compose. Keep `.env` and real secrets out of Git.

3. In `docker-compose.yml`, replace the developer-specific PostgreSQL bind path with a writable path on your machine, or use a named volume. For a named volume, use `- pgdata:/var/lib/postgresql/data` under `database.volumes` and add `pgdata:` under the top-level `volumes:` alongside `avatars_data:`. A new volume starts with an empty database.

4. Set the Brevo SMTP values in your local `.env`.

   ```dotenv
   FRONTEND_URL=http://localhost:8080
   SMTP_HOST=smtp-relay.brevo.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=your-brevo-smtp-login
   SMTP_PASSWORD=your-brevo-smtp-key
   MAIL_FROM="DocFlow <verified-sender@example.com>"
   ```

   Use the SMTP login and SMTP key from your Brevo account. Replace the example `MAIL_FROM` address with a sender you configured in Brevo. Set `FRONTEND_URL` to the address recipients use to open DocFlow so that verification and reset links point to the right host. Keep the SMTP key in `.env`. [Brevo SMTP setup](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP)

5. Build and start the stack from the repo root:

   ```bash
   docker compose up --build
   ```

   The backend runs `prisma migrate deploy` at startup. See **Known Limitations** for the fresh database requirement. Wait for it to report that NestJS is listening, then open [DocFlow](http://localhost:8080). Register with an inbox you can access, open the verification email delivered through Brevo, follow the link, and log in. After changing environment variables on a running stack, run `docker compose up -d --force-recreate backend` and request a fresh email.

   To check the frontend and backend builds, run `docker compose exec frontend npm run build` and `docker compose exec backend npm run build`. Use `docker compose logs --tail=80 backend` for startup or mail errors.

**Evaluation setup:** The checked Nginx configuration serves HTTP on port 8080 for local development. The 42 subject requires HTTPS for connections to the backend from outside the stack. Configure TLS and verify HTTPS and secure WebSockets on the evaluation machine. The application must also expose accessible Privacy Policy and Terms of Service pages with meaningful content. These are mandatory checks, separate from module points.

### Demo

1. Register two accounts in separate browser profiles. Open the Brevo verification email in each recipient inbox and follow its link.
2. Create a workspace, invite the second account, and open the same document in both browsers. Show live edits and presence, then refresh after the editor reports **Saved**.
3. Change a member's role and demonstrate that the server enforces the new permissions. Show the difference between viewing and editing.
4. Ask the AI panel for a short draft, then select text in the editor and try an inline action. Show streamed output and how a blocked prompt or provider error is displayed.
5. If the Recent documents change is included in your checkout, open two documents, reopen the older one from the left sidebar, then rename it. Check that its title updates when the server confirms the rename.

## Resources

- [GeeksforGeeks NestJS tutorial](https://www.geeksforgeeks.org/javascript/nestjs/), [GeeksforGeeks React effects](https://www.geeksforgeeks.org/reactjs/how-do-you-use-multiple-useeffect-in-a-component/), and [GeeksforGeeks PostgreSQL transactions](https://www.geeksforgeeks.org/postgresql/postgresql-transactions/)
- [Prisma migration workflows](https://www.prisma.io/docs/orm/prisma-migrate/workflows/development-and-production), [OpenRouter streaming](https://learn.openrouter.ai/courses/first-request/stream-it), and [Xenova/toxic-bert](https://huggingface.co/Xenova/toxic-bert)
- [React](https://react.dev/learn), [Vite](https://vite.dev/guide/), and [Tailwind CSS v3](https://v3.tailwindcss.com/docs/installation)
- [NestJS](https://docs.nestjs.com/), [Socket.IO](https://socket.io/docs/v4/), and [Nginx WebSocket proxying](https://nginx.org/en/docs/http/websocket.html)
- [Prisma ORM](https://www.prisma.io/docs/orm) and [PostgreSQL](https://www.postgresql.org/docs/)
- [OpenRouter](https://openrouter.ai/docs), [Transformers.js](https://huggingface.co/docs/transformers.js), and [Brevo SMTP keys](https://help.brevo.com/hc/en-us/articles/7959631848850-Create-and-manage-your-SMTP-keys)

**AI usage in development:** AI tools helped explain WebSocket and Prisma concepts, review code paths, debug Docker and frontend issues, draft and revise code for the editor and Recent documents, and prepare documentation and demo checks. AI-generated suggestions were inputs to development; the team remains responsible for reviewing, testing, and explaining the submitted code. The product's AI assistant is a separate feature.

## Team Information

| 42 login | Role | Responsibilities |
| --- | --- | --- |
| `malaamir` | Technical Lead / Developer | Nginx configuration and GitHub integration, including branches, pull requests, and merges. Document editor, realtime gateway, AI streaming, and moderation. |
| `mozinedd` | Product Owner / Developer | Chat, friends, social presence, and notifications. |
| `iaskour` | Project Manager / Developer | Prisma setup, schema, and migrations. Workspaces, invitations, roles, permissions, and export integration. |
| `aykassim` | Developer | NestJS and React/Vite configuration. Authentication, profiles, avatars, email verification, password reset, 2FA, and the activity view. |

## Project Management

We split feature work across the team and used GitHub branches, commits, and pull requests to integrate it. We used Discord to coordinate work and discuss blockers. Authentication supplies session identity, workspace membership controls editor access, and the frontend and backend share realtime event types.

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

The team selected **19 planned points** across seven majors and five minors. Evaluation determines the points awarded.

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
| Notification system | Minor, 1 | `mozinedd` | Required creation, update, and deletion coverage |
| Database ORM | Minor, 1 | `iaskour` | Prisma setup, schema, typed queries, and migration workflow |
| Two-factor authentication | Minor, 1 | `aykassim` | Authenticator enrollment and verified login |
| User activity analytics and insights | Minor, 1 | `aykassim` and `iaskour` | Activity view, filters, and insights |

**Malaamir’s allocation is 5 planned points.** Real-time features and the LLM system interface are the two majors. Content moderation AI is the minor. Nginx, GitHub integration, and Recent documents are supporting contributions.

## Individual Contributions

- **`malaamir`** configured Nginx and coordinated GitHub branch, pull request, and merge integration. Built the document editor and authenticated rooms, autosave and retries, AI streaming, and moderation. The editor tracks accepted live text, committed text, and temporary AI previews.
- **`mozinedd`** built chat, friends, and notifications, including presence, message delivery, and read state.
- **`iaskour`** owns Prisma configuration, the schema, and migrations. Built workspace pages, invitations, membership roles, permission checks, and document export integration.
- **`aykassim`** owns NestJS and React/Vite configuration. Built account and profile flows, password reset, email verification, 2FA, and the activity view.

## Known Limitations

The documented baseline is [`1c6bd92`](https://github.com/Marouanelaamiri/ft_transcendence/commit/1c6bd920444cb3705d88fd4185f0d02ee3084b1a).

- Simultaneous regular document edits can overwrite each other because each edit sends the full text. Inline AI applies against a checked base version.
- A live edit can appear before PostgreSQL commits it. Wait for **Saved** before closing the editor.
- The backend runs `prisma migrate deploy` on startup. This baseline has no tracked migrations, so a fresh database needs a migration chain before it can serve the app. Tests used an isolated database initialized from the schema.
- Baseline logout clears the cookie. An existing editor socket stayed connected in the integration test.
- Recent documents is browser-local. Stream handling was tested with simulated OpenRouter responses, and the moderation model was run locally. A live generation check requires a working provider key and model.
- Verify the full Compose setup, external HTTPS and secure WebSockets, and accessible Privacy Policy and Terms of Service pages before evaluation.
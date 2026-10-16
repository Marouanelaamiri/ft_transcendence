# ft_transcendence — Full-Stack Memory Refresh Sheet

A compact study sheet for **Frontend, Backend, Database, responsibility boundaries, and full project flow**.

---

# 1. FRONTEND — React / Browser

> **Frontend = what the user sees and interacts with.**

Main stack:

```text
React + TypeScript + Vite
```

| Responsibility / Question | Concept / Tool | Quick meaning | In ft_transcendence |
|---|---|---|---|
| What pieces make up the UI? | **Components** | Reusable functions that return UI | `LiveEditor`, `Sidebar`, `EditorCanvas`, `AiAssistant` |
| How do I describe UI? | **JSX / TSX** | HTML-like syntax inside TS/JS | `<EditorCanvas />`, `<div>`, `<textarea>` |
| Parent sends data to child? | **Props** | Values/functions passed to components | `title={title}` |
| Component remembers something? | **`useState`** | State between renders | `title`, `documentText`, `isConnected` |
| Why doesn't state change immediately? | **State snapshot** | Current render keeps current values | `setTitle()` affects next render |
| User action runs code? | **Event handlers** | Functions for browser events | `onClick`, `onChange`, `onSelect` |
| React controls an input? | **Controlled input** | Input value comes from state | `<textarea value={content}>` |
| How does React update the page? | **Render → Commit** | Calculate UI, then update DOM | `setState → render → commit` |
| Two children need same state? | **Lift state up** | Put state in common parent | `title` in `LiveEditor` |
| Show UI sometimes? | **Conditional rendering** | Render based on condition | `{isAiSidebarVisible && <AiAssistant />}` |
| Render an array? | **`.map()`** | Turn array items into JSX | `activeUsers.map(...)` |
| Identify list items? | **`key`** | Stable identity across renders | `key={user.userId}` |
| Connect React to external system? | **`useEffect`** | Sync with sockets/APIs/timers | Socket.IO listeners |
| When should effect rerun? | **Dependencies** | Values effect depends on | `[socket, documentId]` |
| Remove listeners/timers? | **Cleanup** | Runs before rerun/unmount | `socket.off(...)` |
| Store value without rerender? | **`useRef`** | Persistent mutable value | timers, AI accumulator |
| Access actual DOM element? | **DOM ref** | Ref to browser element | `textareaRef.current` |
| Reuse React logic? | **Custom Hook** | Reusable state/effect logic | `useSocket`, `useLiveEditorSocket` |
| URL chooses a page? | **React Router** | Maps URLs to components | `/document/:documentId` |
| Read URL parameters? | **`useParams`** | Reads dynamic route value | `documentId` |
| Share auth/global state? | **Context** | Share data deeply | future `AuthContext` |
| Normal backend request? | **Fetch / Axios** | Sends HTTP request | CRUD |
| Realtime communication? | **Socket.IO Client** | Persistent event connection | edits, cursors, presence, AI |
| Browser-side temporary storage? | **sessionStorage/localStorage** | Key/value browser storage | temp user ID |
| Frontend config? | **Vite env vars** | Browser-visible configuration | `VITE_BACKEND_URL` |
| What represents the page? | **DOM** | Browser element tree | `<div>`, `<input>`, `<textarea>` |

## Frontend mental model

```text
State / Props
     ↓
React Component
     ↓
JSX
     ↓
Render
     ↓
Commit
     ↓
DOM
     ↓
User sees UI
     ↓
click / type / network event
     ↓
Event handler
     ↓
setState()
     └──────────────→ repeat
```

## Important patterns

### Props: parent → child

```text
LiveEditor
    │ title="My Document"
    ▼
EditorCanvas
```

### Function props: child reports an action

```text
LiveEditor
    │ onChange={handleEditorChange}
    ▼
EditorCanvas
    │ user types
    ▼
onChange(newText)
```

### State

```tsx
const [title, setTitle] = useState('Untitled');
```

```text
title      = current value
setTitle() = request next state
```

### Controlled input

```tsx
<textarea
  value={content}
  onChange={(e) => onChange(e.target.value)}
/>
```

### Effect

```tsx
useEffect(() => {
  socket.on('doc:sync', handler);

  return () => {
    socket.off('doc:sync', handler);
  };
}, [socket]);
```

Use effects mainly when React must synchronize with something **external**.

---

# 2. BACKEND — NestJS / Node.js

> **Backend = what the application is allowed to do and how it behaves.**

Main stack:

```text
NestJS + TypeScript + Node.js
```

| Responsibility / Question | Concept / Tool | Quick meaning | In ft_transcendence |
|---|---|---|---|
| What starts the backend? | **`main.ts`** | Application entry point | `NestFactory.create(AppModule)` |
| What groups features? | **Module** | Groups controllers/providers | `DocumentModule`, `WorkspaceModule` |
| Root module? | **`AppModule`** | Connects feature modules | imports project modules |
| Who receives HTTP requests? | **Controller** | REST API endpoints | `WorkspaceController` |
| How are HTTP routes defined? | **Decorators** | Route metadata | `@Get()`, `@Post()`, `@Patch()` |
| Read URL parameters? | **`@Param()`** | Reads route values | document/workspace ID |
| Read JSON body? | **`@Body()`** | Reads request body | name, role, content |
| Where does business logic live? | **Service** | Application logic | `WorkspaceService`, `DocumentService` |
| How does a class get a service? | **Dependency Injection** | Nest injects dependencies | constructor injection |
| What makes provider injectable? | **`@Injectable()`** | Registers provider | services/guards |
| Who receives realtime events? | **WebSocket Gateway** | Socket.IO server handler | `DocumentGateway` |
| Handle socket event? | **`@SubscribeMessage()`** | Maps event to method | `doc:join`, `doc:edit` |
| Access client socket? | **`@ConnectedSocket()`** | Current socket connection | editor client |
| Read socket payload? | **`@MessageBody()`** | Event data | edit payload |
| Send event? | **`emit()`** | Sends Socket.IO event | `client.emit('doc:sync')` |
| Send to room/others? | **Rooms / broadcast** | Group and broadcast sockets | document room |
| Protect route? | **Guard** | Allows/rejects access | `AdminGuard`, `MemberGuard` |
| Role permissions? | **RBAC** | Role-based authorization | Admin / Editor / Viewer |
| Validate incoming data? | **DTO + validation** | Defines accepted shape | API payloads |
| Return structured errors? | **Nest exceptions** | HTTP-friendly errors | `NotFoundException` |
| Access database? | **PrismaService** | Prisma wrapper/client | injected into services |
| Call Gemini? | **AiService** | External AI integration | Gemini API |
| Why `async/await`? | **Async I/O** | Wait for DB/network without blocking | Prisma, AI |
| Where are secrets/config? | **Environment variables** | Config outside source | `DATABASE_URL`, `GEMINI_API_KEY` |
| Why CORS? | **CORS** | Allows frontend origin to call backend | `5173 → 3000` |
| What runs server JS? | **Node.js** | Server JS runtime | backend container |
| Reduce frequent writes? | **Debouncing** | Wait before saving latest value | document saves |
| Limit request frequency? | **Rate limiting** | Prevent spam/abuse | AI cooldown |
| Backend architecture? | **Modular monolith** | One app split into modules | documents/workspace/auth/chat |

## REST request flow

```text
Frontend HTTP request
        ↓
Controller
        ↓
Guard / Validation
        ↓
Service
        ↓
PrismaService
        ↓
PostgreSQL
        ↓
Service result
        ↓
Controller response
        ↓
Frontend
```

## Realtime flow

```text
React Socket.IO client
        ↓
Socket event
        ↓
Gateway
        ↓
authorization / validation
        ↓
Service
        ↓
Prisma / AI
        ↓
Gateway
        ↓
emit / broadcast
        ↓
React clients
```

## NestJS mental model

```text
Module
├── Controller  → HTTP
├── Gateway     → Socket.IO
├── Service     → business logic
├── Guard       → authorization
└── Providers   → dependencies
```

---

# 3. DATABASE — PostgreSQL + Prisma

> **Database = what information must permanently exist and how it is related.**

Main stack:

```text
PostgreSQL + Prisma
```

| Responsibility / Question | Concept / Tool | Quick meaning | In ft_transcendence |
|---|---|---|---|
| Which DB? | **PostgreSQL** | Relational SQL database | Docker `database` service |
| Collection of records? | **Table** | Similar records grouped together | `User`, `Document`, `Organization` |
| One stored object? | **Row / Record** | One table entry | one document |
| One property? | **Column** | Field in a record | `title`, `email`, `content` |
| Unique record identity? | **Primary key** | Unique identifier | `id` |
| Reference another table? | **Foreign key** | Stores another record ID | `userId`, `orgId` |
| One parent, many children? | **One-to-many** | Relationship type | User → Documents |
| Many users in many workspaces? | **Join table** | Many-to-many relation | `Membership` |
| Restrict possible values? | **Enum** | Fixed allowed values | `ADMIN`, `EDITOR`, `VIEWER` |
| Prevent duplicate relation? | **Unique constraint** | Reject duplicates | `@@unique([userId, orgId])` |
| Protect relationships? | **Constraints** | DB-enforced rules | FK, unique |
| Delete dependent rows? | **Cascade delete** | Deletes children with parent | relations |
| Query DB from TypeScript? | **Prisma ORM** | Type-safe DB client | `prisma.document.findUnique()` |
| Define DB structure? | **`schema.prisma`** | Models/relations/enums | project schema |
| What maps to a table? | **Prisma model** | Model definition | `model Document` |
| Generate TS client/types? | **`prisma generate`** | Generates Prisma Client | `Role`, model types |
| Apply schema changes? | **Migration** | Versioned DB schema change | workspace RBAC migration |
| Apply existing migrations? | **`prisma migrate deploy`** | Runs migrations | deployment/container |
| Create dev migration? | **`prisma migrate dev`** | Creates + applies migration | development |
| Insert starter/test data? | **Seed** | Initial development data | `user-p1`, `doc-test-123` |
| Read one row? | **`findUnique()`** | Query by unique key | document ID |
| Read many rows? | **`findMany()`** | Query collection | members |
| Create? | **`create()`** | INSERT equivalent | invitation/workspace |
| Update? | **`update()`** | UPDATE equivalent | title/content |
| Delete? | **`delete()`** | DELETE equivalent | workspace/document |
| Create or update? | **`upsert()`** | Update if exists, otherwise create | seeds/memberships |
| Multiple operations as one unit? | **Transaction** | All succeed or all fail | workspace + admin membership |
| Why transactions? | **Atomicity** | Prevent partial state | no workspace without owner |
| DB connection config? | **`DATABASE_URL`** | PostgreSQL connection string | backend env |
| Why hostname `database`? | **Docker networking** | Compose service name is hostname | backend → DB |
| Keep data after restart? | **Volume / bind mount** | Persistent DB storage | `pgdata` |
| Faster lookups? | **Indexes** | Speed queries | IDs/unique fields |
| Who accesses PostgreSQL directly? | **Backend only** | Browser never connects directly | React → NestJS → Prisma → DB |

## Relationship example

```text
User
 │
 │ one
 ▼
many Documents
 │
 │ one
 ▼
many DocumentRevisions
```

Workspace relationship:

```text
User
  │
  ▼
Membership
  ▲
  │
Organization
```

`Membership` answers:

```text
Which user?
Which workspace?
What role?
```

## Prisma mental model

```text
TypeScript Service
      ↓
Prisma Client
      ↓
SQL
      ↓
PostgreSQL
      ↓
Stored data
```

---

# 4. WHO IS RESPONSIBLE FOR WHAT?

| Responsibility | Frontend | Backend | Database |
|---|---:|---:|---:|
| Display UI | ✅ | ❌ | ❌ |
| Handle clicks/typing | ✅ | ❌ | ❌ |
| Temporary UI state | ✅ | ❌ | ❌ |
| Browser routing | ✅ | ❌ | ❌ |
| Send REST request | ✅ | Receives it | ❌ |
| Socket.IO | Client | Server | ❌ |
| Business logic | Limited | ✅ | ❌ |
| Authentication UI | ✅ | ✅ verifies | Stores user data |
| Authorization / RBAC | Can hide/disable UI | **Must enforce** | Stores roles |
| Validation | UX checks | **Authoritative validation** | Constraints |
| AI prompt UI | ✅ | Calls Gemini | ❌ |
| Database queries | ❌ | ✅ via Prisma | Executes |
| Permanent storage | ❌ | Controls persistence | ✅ |
| Realtime presence | Displays | Manages/broadcasts | Usually not needed |
| Document persistence | Sends edits | Decides when/how to save | Stores content |
| Secrets/API keys | **Never** | ✅ | DB credentials |
| SQL | ❌ | Prisma generates queries | Executes |
| Error display | ✅ | Creates/returns errors | Can reject invalid operations |

## Fast memory trick

```text
FRONTEND
"What does the user SEE and DO?"

BACKEND
"What is the application ALLOWED TO DO?"

DATABASE
"What must be STORED PERMANENTLY?"
```

## Security rule

```text
Frontend may hide/disable an action
            +
Backend MUST check permission
            ↓
Action allowed or rejected
```

Never rely on the frontend alone for authorization.

---

# 5. COMPLETE PROJECT FLOW

## Full architecture

```text
                    BROWSER
                       │
                       ▼
              ┌─────────────────┐
              │      React      │
              │ Components      │
              │ Props / State   │
              │ Hooks / Router  │
              └────────┬────────┘
                       │
              ┌────────┴────────┐
              │                 │
          REST / HTTP       Socket.IO
              │                 │
              └────────┬────────┘
                       ▼
              ┌─────────────────┐
              │     NestJS      │
              │ Controllers     │
              │ Gateways        │
              │ Guards          │
              │ Services        │
              └──────┬────┬─────┘
                     │    │
                Prisma    │ Gemini SDK/API
                     │    │
                     ▼    ▼
             ┌──────────┐ ┌──────────┐
             │PostgreSQL│ │  Gemini  │
             └──────────┘ └──────────┘
```

## Normal REST flow

```text
User opens document
       ↓
React
       ↓
Axios / fetch
       ↓
GET /documents/:id
       ↓
NestJS Controller
       ↓
DocumentService
       ↓
Prisma
       ↓
PostgreSQL
       ↓
Document data
       ↓
NestJS response
       ↓
React receives JSON
       ↓
setState(document)
       ↓
render
       ↓
document appears
```

## Realtime document edit flow

```text
User types
   ↓
<textarea onChange>
   ↓
handleEditorChange(newText)
   ↓
   ├── setDocumentText(newText)
   │        ↓
   │     React render
   │        ↓
   │     local UI updates
   │
   └── socket.emit("doc:edit")
            ↓
      DocumentGateway
            ↓
      broadcast to room
            ↓
      other clients receive edit
            ↓
      setDocumentText(...)
            ↓
      React renders
```

Persistence:

```text
doc:edit
   ↓
backend debounce
   ↓
DocumentService
   ↓
Prisma
   ↓
PostgreSQL
```

## User joins a collaborative document

```text
React page opens
      ↓
useSocket connects
      ↓
useLiveEditorSocket effect
      ↓
socket.emit("doc:join")
      ↓
DocumentGateway
      ↓
join Socket.IO room
      ↓
load document
      ↓
client.emit("doc:sync")
      ↓
React receives sync
      ↓
setDocumentText(...)
setTitle(...)
      ↓
render
```

## Presence flow

```text
User joins room
     ↓
Gateway updates presence
     ↓
Gateway broadcasts room:presence
     ↓
React clients receive users
     ↓
setActiveUsers(...)
     ↓
avatars/UI update
```

## AI flow

```text
User selects text
      ↓
React event
      ↓
send AI prompt
      ↓
socket.emit("ai:prompt")
      ↓
DocumentGateway
      ↓
AiService
      ↓
Gemini
      ↓
streamed chunks
      ↓
Gateway emits chunks
      ↓
React receives chunks
      ↓
setAiResponse(prev => prev + chunk)
      ↓
UI updates progressively
```

---

# FINAL MEMORY MAP

```text
React
  │
  │ REST / Socket.IO
  ▼
NestJS
  │
  ├──────────────► Gemini
  │
  │ Prisma
  ▼
PostgreSQL
```

## Layer responsibilities

```text
React
→ UI
→ user interaction
→ temporary state
→ send requests/events
→ display results

NestJS
→ API
→ realtime gateway
→ business logic
→ authorization
→ validation
→ AI integration
→ database coordination

Prisma
→ TypeScript ↔ database bridge
→ queries
→ generated database types
→ migrations

PostgreSQL
→ permanent data
→ relations
→ constraints
→ transactions
```

## Communication

```text
React ↔ NestJS
REST / HTTP
Socket.IO

NestJS ↔ PostgreSQL
Prisma

NestJS ↔ Gemini
Gemini SDK / HTTPS
```

## One-sentence architecture description

> **ft_transcendence uses a React + TypeScript frontend with a NestJS modular backend, Socket.IO for realtime collaboration, Prisma for database access, PostgreSQL for persistent storage, and Gemini for AI features.**

## Three questions to identify the layer

```text
1. Is this displaying or reacting to the user?
   → FRONTEND

2. Is this deciding what the application should do?
   → BACKEND

3. Is this defining, querying, or storing permanent data?
   → DATABASE
```

---

# 30-SECOND REFRESH

```text
FRONTEND
React
Components → UI pieces
Props → parent sends data
State → component memory
Events → user actions
Effects → external synchronization
Refs → persistent non-rendering values
Router → URL → page
Axios/fetch → REST
Socket.IO client → realtime

BACKEND
NestJS
Module → groups feature
Controller → HTTP
Gateway → Socket.IO
Service → business logic
Guard → authorization
DTO → validation
PrismaService → database access
AiService → Gemini

DATABASE
PostgreSQL + Prisma
Model/Table → stored entity
Row → one record
Column → one field
Primary key → unique ID
Foreign key → relation
Migration → schema change
Seed → initial/test data
Transaction → all succeed or all fail

FLOW
React
  ↓ HTTP / Socket.IO
NestJS
  ↓ Prisma
PostgreSQL

NestJS
  ↓ Gemini SDK
Gemini
```

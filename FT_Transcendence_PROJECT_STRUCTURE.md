# FT_Transcendence --- Project Structure

## Goal

Keep the project simple, clean, and easy for 4 people to work on.

The main rule is:

> Organize the project by **feature**, not only by frontend/backend
> technical type.

Each person has one main feature and works on both its frontend and
backend.

------------------------------------------------------------------------

# 1. Complete Project Structure

``` text
ft_transcendence/
│
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   │
│   ├── src/
│   │   ├── common/                    # Shared backend code
│   │   │   ├── decorators/
│   │   │   ├── filters/
│   │   │   ├── guards/
│   │   │   └── types/
│   │   │
│   │   ├── modules/
│   │   │   ├── auth/                  # Person 1
│   │   │   ├── users/                 # Person 1
│   │   │   │
│   │   │   ├── chat/                  # Person 2
│   │   │   ├── friends/               # Person 2
│   │   │   ├── notifications/         # Person 2
│   │   │   │
│   │   │   ├── workspace/             # Person 3
│   │   │   ├── permissions/            # Person 3
│   │   │   │
│   │   │   ├── documents/              # Person 4
│   │   │   └── ai/                     # Person 4
│   │   │
│   │   ├── app.module.ts
│   │   ├── app.controller.ts
│   │   ├── app.service.ts
│   │   └── main.ts
│   │
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── features/
│   │   │   ├── auth/                  # Person 1
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   │
│   │   │   ├── chat/                  # Person 2
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   │
│   │   │   ├── workspace/             # Person 3
│   │   │   │   ├── components/
│   │   │   │   ├── hooks/
│   │   │   │   ├── pages/
│   │   │   │   ├── services/
│   │   │   │   └── types/
│   │   │   │
│   │   │   └── documents/             # Person 4
│   │   │       ├── components/
│   │   │       │   ├── ai/
│   │   │       │   └── realtime/
│   │   │       ├── hooks/
│   │   │       ├── pages/
│   │   │       ├── services/
│   │   │       └── types/
│   │   │
│   │   ├── components/                # Shared UI
│   │   ├── hooks/                     # Shared hooks
│   │   ├── layouts/                   # Shared layouts
│   │   ├── services/                  # Shared services
│   │   ├── types/                     # Shared types
│   │   ├── utils/                     # Shared utilities
│   │   ├── App.tsx
│   │   └── main.tsx
│   │
│   ├── Dockerfile
│   └── package.json
│
├── docs/
│   ├── README.md
│   ├── SKELETON.md
│   ├── SYSTEM_DESIGN.md
│   ├── WORK_DIVISION.md
│   ├── PROJECT_STRUCTURE.md
│   └── API.md
│
├── docker-compose.yml
├── .env.example
├── .dockerignore
├── .gitignore
└── README.md
```

------------------------------------------------------------------------

# 2. Backend Structure

The backend uses NestJS modules.

Each module contains everything related to one feature.

Example:

``` text
backend/src/modules/chat/

├── chat.module.ts
├── chat.controller.ts
├── chat.service.ts
├── chat.gateway.ts
├── dto/
├── types/
└── interceptors/
```

### What each file does

-   `module.ts` → connects the feature to NestJS
-   `controller.ts` → HTTP/API endpoints
-   `service.ts` → business logic
-   `gateway.ts` → WebSocket events
-   `dto/` → request validation
-   `types/` → TypeScript types
-   `interceptors/` → feature-specific interceptors

Use the same idea for other modules.

------------------------------------------------------------------------

# 3. Frontend Structure

The frontend uses feature folders.

Example:

``` text
frontend/src/features/chat/

├── components/
├── hooks/
├── pages/
├── services/
└── types/
```

### What each folder does

-   `components/` → UI components for the feature
-   `hooks/` → feature-specific React hooks
-   `pages/` → complete pages
-   `services/` → API and WebSocket communication
-   `types/` → feature-specific TypeScript types

------------------------------------------------------------------------

# 4. Ownership Map

## Person 1

``` text
Backend:
backend/src/modules/auth/
backend/src/modules/users/

Frontend:
frontend/src/features/auth/
```

## Person 2

``` text
Backend:
backend/src/modules/chat/
backend/src/modules/friends/
backend/src/modules/notifications/

Frontend:
frontend/src/features/chat/
```

## Person 3

``` text
Backend:
backend/src/modules/workspace/
backend/src/modules/permissions/

Frontend:
frontend/src/features/workspace/
```

## Person 4

``` text
Backend:
backend/src/modules/documents/
backend/src/modules/ai/

Frontend:
frontend/src/features/documents/
```

------------------------------------------------------------------------

# 5. Real-Time Structure

Do not create one global `realtime` feature.

Real-time belongs to the feature using it.

## Chat

``` text
backend/src/modules/chat/chat.gateway.ts
frontend/src/features/chat/services/chat.socket.ts
```

## Documents

``` text
backend/src/modules/documents/documents.gateway.ts
frontend/src/features/documents/services/documents.socket.ts
```

This makes ownership clear.

------------------------------------------------------------------------

# 6. AI Structure

AI infrastructure belongs to Person 4.

``` text
backend/src/modules/ai/
```

The AI interface used by documents stays in:

``` text
frontend/src/features/documents/components/ai/
```

Chat moderation can use the AI service without creating another Gemini
integration.

------------------------------------------------------------------------

# 7. Shared Code

Only put code in shared folders when multiple features need it.

Backend:

``` text
backend/src/common/
```

Frontend:

``` text
frontend/src/components/
frontend/src/hooks/
frontend/src/services/
frontend/src/types/
frontend/src/utils/
```

Examples:

``` text
Shared Button
→ frontend/src/components/

JWT guard used by many modules
→ backend/src/common/guards/

Shared API client
→ frontend/src/services/
```

Do not put feature-specific code in shared folders.

------------------------------------------------------------------------

# 8. Database

The database schema is shared:

``` text
backend/prisma/schema.prisma
```

But each person owns their feature's models.

``` text
Person 1 → User, Session, TwoFactor
Person 2 → Message, Conversation, Friendship, FriendRequest, Notification
Person 3 → Organization, Membership, Invitation, Role
Person 4 → Document, DocumentRevision
```

Everyone must coordinate schema changes before creating migrations.

------------------------------------------------------------------------

# 9. Important Rule

Do not create large generic folders such as:

``` text
controllers/
services/
repositories/
gateways/
```

for the whole backend.

Keep files inside their feature:

``` text
chat/
├── chat.controller.ts
├── chat.service.ts
└── chat.gateway.ts
```

This makes the project easier to navigate and maintain.

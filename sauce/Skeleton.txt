ft_transcendence/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
│
├── frontend/                          # React Application Container
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   ├── public/
│   └── src/
│       ├── components/
│       │   ├── ui/                    # Shared design system (buttons, inputs, dialogs)
│       │   ├── real-time/             # [Person 1] Live document editor & status icons
│       │   ├── ai/                    # [Person 1] Prompt box, streaming view, toxicity banners
│       │   ├── chat/                  # [Person 2] Chat windows, friends list, profile card
│       │   ├── notifications/         # [Person 2] Popup alerts & notifications list
│       │   ├── permissions/           # [Person 3] Admin panel, role toggles, org view
│       │   └── user/                  # [Person 4] 2FA QR code screen, profile edit, charts
│       ├── hooks/
│       │   ├── useSocket.ts           # [Person 1] Socket.io client hook
│       │   └── useAIStream.ts         # [Person 1] LLM stream receiver hook
│       ├── pages/
│       │   ├── WorkspacePage.tsx
│       │   ├── AdminPage.tsx
│       │   ├── AnalyticsPage.tsx
│       │   ├── AuthPage.tsx
│       │   ├── PrivacyPolicy.tsx
│       │   └── TermsOfService.tsx
│       ├── services/
│       │   └── api.ts                 # Axios / fetch instance with HTTPS setup
│       ├── App.tsx
│       └── main.tsx
│
└── backend/                           # NestJS Application Container
    ├── Dockerfile
    ├── package.json
    ├── tsconfig.json
    ├── prisma/
    │   ├── schema.prisma              # [Person 3] PostgreSQL schema & relations
    │   └── migrations/
    └── src/
        ├── common/
        │   ├── guards/                # Auth guards, JWT validation
        │   └── interceptors/
        │       └── moderation.interceptor.ts # [Person 1] AI moderation scan
        ├── modules/
        │   ├── realtime/              # [Person 1] Socket.io gateway & room management
        │   │   ├── realtime.gateway.ts
        │   │   └── realtime.module.ts
        │   ├── ai/                    # [Person 1] Gemini API integration & streaming
        │   │   ├── ai.controller.ts
        │   │   ├── ai.service.ts
        │   │   └── ai.module.ts
        │   ├── chat/                  # [Person 2] Message routes & friends service
        │   │   ├── chat.controller.ts
        │   │   ├── chat.service.ts
        │   │   └── chat.module.ts
        │   ├── notifications/         # [Person 2] Notification event handlers
        │   │   ├── notifications.service.ts
        │   │   └── notifications.module.ts
        │   ├── organizations/         # [Person 3] Workspaces & roles CRUD
        │   │   ├── org.controller.ts
        │   │   ├── org.service.ts
        │   │   └── org.module.ts
        │   ├── auth/                  # [Person 3 & 4] JWT auth & 2FA service
        │   │   ├── auth.controller.ts
        │   │   ├── auth.service.ts
        │   │   ├── 2fa.service.ts
        │   │   └── auth.module.ts
        │   ├── users/                 # [Person 4] Profiles, avatar uploads & analytics
        │   │   ├── users.controller.ts
        │   │   ├── users.service.ts
        │   │   └── users.module.ts
        │   └── prisma/
        │       ├── prisma.service.ts  # [Person 3] Prisma database client service
        │       └── prisma.module.ts
        ├── app.module.ts
        └── main.ts


Module File Responsibilities for malaamir
backend/src/modules/realtime/realtime.gateway.ts: Contains @WebSocketGateway(), handles client connections, joins rooms, and broadcasts document update events across connected sockets.

backend/src/modules/ai/ai.service.ts: Handles communication with the Gemini API, converts user text prompts to streamable chunks, and enforces error handling and rate limiting.

backend/src/common/interceptors/moderation.interceptor.ts: Intercepts incoming messages before they hit route handlers, sends the payload to an AI moderation check, and throws an HTTP/WebSocket exception if the content is flagged.

frontend/src/components/real-time/: Contains the live text canvas UI and socket listener logic (useSocket.ts) to synchronize keystrokes between users.

frontend/src/components/ai/: Contains the prompt input field, text-streaming container, and visual error alert components for rejected or flagged text.

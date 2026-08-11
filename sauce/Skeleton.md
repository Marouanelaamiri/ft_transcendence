ft_transcendence/
├── docker-compose.yml              <-- Orchestrates backend, frontend, and postgres containers
├── .env                            <-- Local secrets & API keys (git-ignored)
├── .env.example                    <-- Template environment variables
├── .gitignore                      <-- Excludes node_modules, dist/, secrets
├── README.md                       <-- Project overview, roles, & module justifications
│
├── backend/                        <-- NestJS Backend Application
│   ├── Dockerfile                  <-- Container build configuration
│   ├── .dockerignore
│   ├── package.json                <-- Dependencies & scripts
│   ├── tsconfig.json               <-- TypeScript config
│   │
│   ├── prisma/                     <-- Database Schema & ORM (Person 3)
│   │   ├── schema.prisma           <-- PostgreSQL models (User, Document, AiLog, Roles)
│   │   └── migrations/             <-- Versioned SQL database migrations
│   │
│   ├── src/                        <-- Backend Source Code
│   │   ├── main.ts                 <-- Entry point (App bootstrap)
│   │   ├── app.module.ts           <-- Root module
│   │   │
│   │   ├── users/                  <-- User Management & 2FA (Persons 2 & 3)
│   │   │   ├── users.module.ts
│   │   │   ├── users.controller.ts <-- Endpoints for profiles, avatars, friends
│   │   │   └── users.service.ts
│   │   │
│   │   ├── auth/                   <-- Auth & Permissions (Person 3)
│   │   │   ├── auth.module.ts
│   │   │   ├── auth.controller.ts  <-- JWT Login & Registration
│   │   │   └── rbac.guard.ts       <-- Role-Based Access Control guards
│   │   │
│   │   ├── documents/              <-- Workspace & Document Management (Person 2)
│   │   │   ├── documents.module.ts
│   │   │   ├── documents.controller.ts
│   │   │   └── documents.service.ts <-- Includes Advanced Full-Text Search logic
│   │   │
│   │   ├── ai/                     <-- Complete LLM System Interface (Your Role - Person 1)
│   │   │   ├── ai.module.ts
│   │   │   ├── ai.controller.ts     <-- Route: POST /ai/summarize
│   │   │   ├── ai.service.ts        <-- Gemini API requests
│   │   │   └── moderation.guard.ts  <-- Content Moderation AI interceptor
│   │   │
│   │   ├── websockets/             <-- Real-Time Features (Your Role - Person 1)
│   │   │   ├── websockets.module.ts
│   │   │   └── document.gateway.ts  <-- Socket.io broadcasting events
│   │   │
│   │   └── uploads/                <-- File Upload System (Person 4)
│   │       └── uploads.controller.ts <-- Multer endpoints for images
│   │
└── frontend/                       <-- React Single Page Application (Persons 2 & 4)
    ├── Dockerfile                  <-- Container build (React SPA over HTTPS via NGINX)
    ├── .dockerignore
    ├── nginx.conf                  <-- NGINX reverse proxy & SSL termination
    ├── package.json                
    ├── tsconfig.json
    │
    └── src/                        
        ├── main.tsx                
        ├── App.tsx                 
        ├── assets/                 
        ├── components/             <-- UI: Chat, Friends, Menus, Toasts (Person 4 & 2)
        ├── locales/                <-- i18n translation JSON dictionaries (Person 4)
        │   ├── en.json
        │   ├── fr.json
        │   └── es.json
        ├── pages/                  <-- Privacy Policy, Terms of Service, Dashboard
        ├── services/               <-- API client calls
        └── context/                <-- React Context / State Management
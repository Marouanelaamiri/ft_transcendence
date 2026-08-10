ft_transcendence/
├── docker-compose.yml              <-- Orchestrates all containers (backend, frontend, postgres)
├── .env                            <-- Local secrets & API keys (git-ignored)
├── .env.example                    <-- Template environment variables
├── .gitignore                      <-- Excludes node_modules, build outputs, secrets
├── README.md                       <-- Project overview & setup guide for teammates
│
├── .github/                        <-- CI/CD Workflows
│   └── workflows/
│       └── ci.yml                  <-- Automated testing pipeline on Pull Requests
│
├── backend/                        <-- NestJS Backend Application (Your Role)
│   ├── Dockerfile                  <-- Container build configuration
│   ├── .dockerignore
│   ├── package.json                <-- Dependencies & scripts
│   ├── tsconfig.json               <-- TypeScript config
│   │
│   ├── prisma/                     <-- Database Schema & ORM
│   │   ├── schema.prisma           <-- PostgreSQL models (User, Document, AiLog)
│   │   ├── migrations/             <-- Versioned SQL database migrations
│   │   └── seed.ts                 <-- Script to populate mock test data
│   │
│   ├── src/                        <-- Backend Source Code
│   │   ├── main.ts                 <-- ENTRY POINT (App bootstrap & Swagger docs)
│   │   ├── app.module.ts           <-- Root module (wires all modules together)
│   │   │
│   │   ├── prisma/                 <-- DB Service Wrapper
│   │   │   ├── prisma.module.ts
│   │   │   └── prisma.service.ts
│   │   │
│   │   ├── documents/              <-- Document CRUD Operations
│   │   │   ├── documents.module.ts
│   │   │   ├── documents.controller.ts  <-- API Routes (POST /documents, GET /documents)
│   │   │   ├── documents.service.ts     <-- DB Queries & business logic
│   │   │   └── dto/                    <-- Data Transfer Objects (Validation)
│   │   │       ├── create-document.dto.ts
│   │   │       └── update-document.dto.ts
│   │   │
│   │   ├── ai/                     <-- AI Module (Your Primary Feature)
│   │   │   ├── ai.module.ts
│   │   │   ├── ai.controller.ts     <-- AI Routes (POST /ai/summarize, POST /ai/suggest)
│   │   │   ├── ai.service.ts        <-- Gemini API Integration
│   │   │   └── dto/
│   │   │       └── ai-request.dto.ts
│   │   │
│   │   ├── websockets/             <-- Real-Time WebSockets (Your Secondary Feature)
│   │   │   ├── websockets.module.ts
│   │   │   └── document.gateway.ts  <-- Socket.io Event Handlers (live cursor & edits)
│   │   │
│   │   └── auth/                   <-- Auth Module (Teammate's Feature)
│   │       ├── auth.module.ts
│   │       ├── auth.controller.ts  <-- OAuth 2.0 / JWT login endpoints
│   │       ├── auth.service.ts
│   │       └── jwt.strategy.ts
│   │
│   └── test/                       <-- Unit & End-to-End Tests
│       ├── app.e2e-spec.ts
│       └── jest-e2e.json
│
└── frontend/                       <-- React Single Page Application (Teammate's Role)
    ├── Dockerfile                  <-- Container build (serves React SPA via NGINX)
    ├── .dockerignore
    ├── nginx.conf                  <-- NGINX reverse proxy configuration
    ├── package.json                <-- Frontend dependencies (React, Vite, Socket.io-client)
    ├── tsconfig.json
    │
    └── src/                        <-- Frontend Source Code
        ├── main.tsx                <-- React DOM entry point
        ├── App.tsx                 <-- Root React component
        ├── assets/                 <-- Styles, CSS, icons, images
        ├── components/             <-- Reusable UI Components (Navbar, Editor, AI Panel)
        ├── pages/                  <-- Route pages (DashboardPage, EditorPage, AuthPage)
        ├── services/               <-- API client calls (Axios / Fetch)
        └── context/                <-- React Context / State Management

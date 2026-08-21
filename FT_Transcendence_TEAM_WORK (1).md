# FT_Transcendence --- Team Work Division

## 1. Team Rule

Each person owns a **complete feature**.

Each person works on:

-   Frontend
-   Backend
-   Database
-   API / WebSocket
-   Tests
-   Integration

Do not split one feature into "frontend person" and "backend person".

Each person must be able to explain:

``` text
Frontend
   ↓
API / WebSocket
   ↓
NestJS
   ↓
Service
   ↓
Prisma
   ↓
PostgreSQL
   ↓
Tests
```

------------------------------------------------------------------------

# 2. Final Team Division

  Person     Feature                                        Points
  ---------- -------------------------------------------- --------
  Person 1   🤖 AI + Real-Time + Document Collaboration          5
  Person 2   💬 Chat + Social + Notifications                    5
  Person 3   🏢 Workspace + Permissions + Prisma                 5
  Person 4   🔐 Authentication + User + 2FA + Analytics          4

**Total: 19 points**

------------------------------------------------------------------------

# 3. Person 1 --- AI + Real-Time + Document Collaboration

## Main Goal

Person 1 owns:

-   Real-time document editing
-   WebSockets
-   AI assistant
-   Gemini integration
-   AI streaming
-   AI rate limiting
-   Content moderation
-   Document collaboration UI

## Project Points

``` text
Real-Time Features       → 2 points
LLM System Interface     → 2 points
Content Moderation       → 1 point

Total                    → 5 points
```

## Frontend

Main location:

``` text
frontend/src/features/documents/
```

Implement:

-   Document list
-   Create document
-   Open document
-   Rename document
-   Delete document
-   Document editor
-   Save document
-   Active collaborators
-   User presence
-   Live document updates
-   WebSocket connection
-   Connection/reconnection handling
-   AI assistant panel
-   Text selection
-   Generate text
-   Summarize text
-   Translate text
-   Rewrite text
-   Streaming response
-   AI loading/error states

Recommended structure:

``` text
frontend/src/features/documents/

├── components/
│   ├── ai/
│   └── realtime/
├── hooks/
├── pages/
├── services/
└── types/
```

## Backend

Main locations:

``` text
backend/src/modules/documents/
backend/src/modules/ai/
```

Implement:

### Documents

-   Create document
-   Get document
-   Update document
-   Rename document
-   Delete document
-   Save document
-   Document revisions
-   Document history

### WebSocket

Person 1 owns the document WebSocket.

``` text
User A types
      ↓
React Editor
      ↓
Socket.io
      ↓
DocumentGateway
      ↓
Permission Check
      ↓
DocumentService
      ↓
Database
      ↓
Broadcast
      ↓
User B / User C
```

Implement:

-   Connect
-   Disconnect
-   Join document
-   Leave document
-   Send changes
-   Receive changes
-   Broadcast changes
-   Active collaborators
-   Presence
-   Reconnection handling

### AI

Person 1 owns the complete Gemini integration.

Implement:

-   Gemini API connection
-   Prompt handling
-   Generate text
-   Summarize
-   Translate
-   Rewrite
-   Streaming responses
-   Error handling
-   Rate limiting
-   Request validation

## Content Moderation

Person 1 owns the AI moderation system.

Chat will use this service.

``` text
User sends message
       ↓
Chat
       ↓
Moderation
       ↓
AI Service
       ↓
Allowed / Blocked
       ↓
Save message
```

Person 1 owns the moderation/AI implementation.

Person 2 owns the chat feature that calls it.

Do not create two Gemini integrations.

## Database

Main models:

``` text
Document
DocumentRevision
```

Coordinate document relations with Person 3.

## Tests

-   Create document
-   Update document
-   Delete document
-   Rename document
-   Save document
-   Document history
-   WebSocket connection
-   WebSocket disconnection
-   Real-time updates
-   Multiple users editing
-   Active collaborators
-   AI generation
-   AI summary
-   AI translation
-   AI rewrite
-   AI streaming
-   AI rate limiting
-   AI errors
-   Toxic content rejection

## Final Demo

``` text
User A opens document
        ↓
User B opens same document
        ↓
User A types
        ↓
User B sees change instantly
        ↓
Select text
        ↓
Open AI assistant
        ↓
Summarize / Rewrite / Translate
        ↓
AI streams response
        ↓
Save document
        ↓
Revision is created
```

------------------------------------------------------------------------

# 4. Person 2 --- Chat + Social + Notifications

## Main Goal

Person 2 owns:

-   Chat
-   Messages
-   Conversations
-   Friends
-   Friend requests
-   Online status
-   Notifications
-   Unread messages
-   Chat UI

## Project Points

``` text
Frameworks              → 2 points
User Interaction        → 2 points
Notification System     → 1 point

Total                   → 5 points
```

## Frontend

Main location:

``` text
frontend/src/features/chat/
```

Implement:

### Chat

-   Chat page
-   Conversation list
-   Message list
-   Message input
-   Message display
-   Direct messages
-   Unread messages

### Friends

-   Friends list
-   Search users
-   Add friend
-   Remove friend
-   Friend requests
-   Accept request
-   Reject request
-   Online/offline status

### Notifications

-   Notification list
-   Unread count
-   Mark as read
-   Real-time notification display
-   Notification errors/states

Recommended structure:

``` text
frontend/src/features/chat/

├── components/
├── hooks/
├── pages/
├── services/
└── types/
```

## Backend

Main locations:

``` text
backend/src/modules/chat/
backend/src/modules/friends/
backend/src/modules/notifications/
```

### Chat

-   Create conversation
-   Get conversations
-   Send message
-   Get message history
-   Message persistence
-   Unread messages

### Friends

-   Search users
-   Send friend request
-   Accept request
-   Reject request
-   Remove friend
-   Get friends
-   Friendship validation

### Notifications

-   Create notification
-   Get notifications
-   Mark as read
-   Unread count
-   Notification events

## WebSocket

Person 2 owns the chat real-time behavior.

Example events:

``` text
message:send
message:receive
message:read

user:online
user:offline

notification:new
```

Person 1 owns the document WebSocket.

Person 2 owns the chat WebSocket.

## Moderation

Person 2 uses Person 1's moderation/AI service.

``` text
Chat
  ↓
Moderation Service
  ↓
AI Service from Person 1
  ↓
Allowed?
  ├── YES → Save message
  └── NO  → Reject message
```

Person 2 handles the chat behavior and frontend error.

## Database

Main models:

``` text
Message
Conversation
Friendship
FriendRequest
Notification
```

## Tests

-   Send message
-   Receive message
-   Message saved
-   Message history
-   Friend request
-   Accept request
-   Reject request
-   Remove friend
-   Online status
-   Notifications
-   Unread notifications
-   Chat WebSocket
-   Moderated message rejection

## Final Demo

``` text
User A searches User B
        ↓
Send friend request
        ↓
User B accepts
        ↓
They become friends
        ↓
User A opens chat
        ↓
Sends message
        ↓
User B receives it instantly
        ↓
Notification appears
        ↓
Message is saved
```

------------------------------------------------------------------------

# 5. Person 3 --- Workspace + Permissions + Prisma

## Main Goal

Person 3 owns:

-   Workspaces
-   Organizations
-   Members
-   Invitations
-   Roles
-   Permissions
-   RBAC
-   Prisma/database architecture

## Project Points

``` text
Advanced Permissions     → 2 points
Organization System      → 2 points
ORM / Prisma             → 1 point

Total                    → 5 points
```

## Frontend

Main location:

``` text
frontend/src/features/workspace/
```

Implement:

### Dashboard

-   Main dashboard
-   Workspace list
-   Workspace cards
-   Workspace selection

### Workspace

-   Create workspace
-   Edit workspace
-   Delete workspace
-   Workspace settings

### Members

-   Member list
-   Invite member
-   Remove member
-   Change role
-   Show current role

### Permission UI

Show/hide actions depending on role.

``` text
Admin   → Edit + Delete + Members
Editor  → Edit
Viewer  → Read only
```

Recommended structure:

``` text
frontend/src/features/workspace/

├── components/
├── hooks/
├── pages/
├── services/
└── types/
```

## Backend

Main locations:

``` text
backend/src/modules/workspace/
backend/src/modules/permissions/
```

### Workspace

-   Create workspace
-   Get workspaces
-   Get workspace
-   Update workspace
-   Delete workspace

### Members

-   Invite user
-   Accept invitation
-   Remove member
-   List members
-   Change member role

### Roles

#### Admin

Can:

-   Manage workspace
-   Manage members
-   Invite users
-   Remove users
-   Change roles
-   Manage documents

#### Editor

Can:

-   View documents
-   Create documents
-   Edit documents

#### Viewer

Can:

-   View documents

## Permissions

Person 3 owns authorization.

Examples:

``` text
canReadWorkspace()
canEditWorkspace()
canDeleteWorkspace()

canReadDocument()
canEditDocument()
canDeleteDocument()
```

Other features use these checks.

### Important Boundary

Person 3 owns:

> "Is this user allowed to do this?"

Person 1 owns:

> "How does real-time document editing work?"

Example:

``` text
User edits document
        ↓
DocumentGateway
        ↓
Permission Check
        ↓
Person 3
        ↓
Allowed?
   ┌────┴────┐
  YES        NO
   ↓          ↓
Edit        Reject
```

Person 3 does not implement the document editor.

Person 1 does not create another RBAC system.

## Database / Prisma

Main models:

``` text
Organization
Membership
Invitation
Role
```

Shared schema:

``` text
backend/prisma/schema.prisma
```

Person 3 helps keep the overall Prisma architecture and migrations
consistent.

## Tests

-   Create workspace
-   Get workspace
-   Update workspace
-   Delete workspace
-   Invite member
-   Accept invitation
-   Remove member
-   Change role
-   Admin permissions
-   Editor permissions
-   Viewer permissions
-   Unauthorized actions
-   Permission guards
-   Prisma relations

## Final Demo

``` text
Create workspace
        ↓
Invite User B
        ↓
User B accepts
        ↓
Set User B as Editor
        ↓
User B can edit
        ↓
Change User B to Viewer
        ↓
User B can only view
        ↓
Try unauthorized action
        ↓
Backend rejects it
```

------------------------------------------------------------------------

# 6. Person 4 --- Authentication + User + 2FA + Analytics

## Main Goal

Person 4 owns:

-   Registration
-   Login
-   Logout
-   JWT
-   User profile
-   Account settings
-   Avatar
-   2FA
-   Activity tracking
-   Analytics dashboard

## Project Points

``` text
User Management         → 2 points
Two-Factor Auth         → 1 point
User Analytics          → 1 point

Total                   → 4 points
```

## Frontend

Main locations:

``` text
frontend/src/features/auth/
frontend/src/features/analytics/
```

### Authentication

-   Register page
-   Login page
-   Logout
-   Protected routes
-   Authentication state
-   Authentication errors

### Profile

-   Profile page
-   Account settings
-   Change display name
-   Update profile
-   Avatar upload
-   Default avatar

### 2FA

-   Enable 2FA
-   QR code display
-   2FA verification
-   Disable 2FA
-   2FA login screen
-   Security settings

### Analytics

-   Activity dashboard
-   User statistics
-   Documents edited
-   Messages sent
-   Login/activity statistics
-   Active sessions
-   Simple charts/insights

Recommended structure:

``` text
frontend/src/features/

├── auth/
└── analytics/
```

## Backend

Main locations:

``` text
backend/src/modules/auth/
backend/src/modules/users/
backend/src/modules/analytics/
```

### Authentication

-   Register
-   Login
-   Logout
-   Password hashing
-   JWT
-   JWT validation
-   Authentication guards
-   `/me`

### Users

-   Get profile
-   Update profile
-   Update display name
-   Avatar upload
-   Default avatar
-   User information

### 2FA

-   Generate secret
-   Enable 2FA
-   Generate QR code
-   Verify TOTP code
-   Disable 2FA
-   Login verification

### Analytics

Track useful activity:

``` text
login
logout
document_created
document_edited
message_sent
workspace_joined
```

Provide endpoints for the analytics dashboard.

## Database

Main models:

``` text
User
Session / RefreshToken
TwoFactor
Activity
```

## Tests

-   Register
-   Login
-   Logout
-   Wrong password
-   Invalid JWT
-   Protected routes
-   Profile update
-   Avatar upload
-   Default avatar
-   2FA setup
-   QR generation
-   2FA verification
-   2FA rejection
-   Activity tracking
-   Analytics endpoints

## Final Demo

``` text
Create account
      ↓
Login
      ↓
Open profile
      ↓
Upload avatar
      ↓
Enable 2FA
      ↓
Logout
      ↓
Login again
      ↓
Enter 2FA code
      ↓
Open analytics
      ↓
View activity statistics
```

------------------------------------------------------------------------

# 7. How the Four Features Connect

The features are separate, but they communicate through clear
interfaces.

## Authentication

Person 4 owns authentication.

Everyone else uses it.

``` text
              Person 4
           Authentication
                 ↓
       ┌─────────┼─────────┐
       ↓         ↓         ↓
      P1        P2        P3
```

## Permissions

Person 3 owns authorization.

Documents use it.

``` text
P3
Permissions
    ↓
P1
Documents
```

## AI

Person 1 owns the AI service.

Chat moderation uses it.

``` text
P1
AI Service
    ↓
P2
Chat Moderation
```

## Users

Person 4 owns the main user system.

Other features use user information instead of creating another user
system.

------------------------------------------------------------------------

# 8. What Each Person Must NOT Implement

## Person 1 must NOT implement

-   Authentication
-   User accounts
-   Workspace RBAC
-   Chat system
-   Friends system

## Person 2 must NOT implement

-   Authentication
-   Gemini integration
-   Workspace RBAC
-   Document editor

## Person 3 must NOT implement

-   Chat
-   Gemini
-   Authentication
-   Document editor

## Person 4 must NOT implement

-   Chat
-   Workspace RBAC
-   Document WebSocket
-   Gemini integration

------------------------------------------------------------------------

# 9. Shared Responsibilities

These parts belong to the whole team:

-   Docker / Docker Compose
-   PostgreSQL setup
-   Prisma base configuration
-   `.env` structure
-   React routing
-   Shared UI components
-   API conventions
-   Error format
-   ESLint / Prettier
-   Git workflow
-   Final integration

One person can implement the first version, but everyone should
understand it.

------------------------------------------------------------------------

# 10. Shared Database Rule

The file:

``` text
backend/prisma/schema.prisma
```

is shared.

Each person owns their models:

``` text
P1 → Document, DocumentRevision
P2 → Message, Conversation, Friendship, FriendRequest, Notification
P3 → Organization, Membership, Invitation, Role
P4 → User, Session, TwoFactor, Activity
```

Before changing the schema:

1.  Pull the latest `main`.
2.  Check other people's changes.
3.  Make your change.
4.  Run Prisma validation.
5.  Test the migration.
6.  Inform the team.
7.  Commit the schema and migration together.

Do not overwrite another person's models.

------------------------------------------------------------------------

# 11. API Rules

Before connecting frontend and backend, agree on:

-   Endpoint
-   HTTP method
-   Request body
-   Response
-   Error response
-   Authentication requirement

Example:

``` text
POST /auth/login

Request:
{
    email,
    password
}

Response:
{
    accessToken,
    user
}
```

Keep API responses consistent.

------------------------------------------------------------------------

# 12. WebSocket Rules

Every WebSocket event must have a clear owner.

## Person 1 --- Documents

``` text
document:join
document:leave
document:update
document:updated
document:presence
```

## Person 2 --- Chat

``` text
message:send
message:receive
message:read
user:online
user:offline
notification:new
```

Do not mix document and chat events into one large gateway.

------------------------------------------------------------------------

# 13. Definition of Done

A task is not finished just because the code compiles.

A feature is **Done** when:

-   [ ] Frontend works
-   [ ] Backend works
-   [ ] Database works
-   [ ] API/WebSocket works
-   [ ] Authentication is handled
-   [ ] Permissions are handled
-   [ ] Errors are handled
-   [ ] Tests pass
-   [ ] Feature works with the rest of the application
-   [ ] Another teammate reviewed the code
-   [ ] Pull Request is merged

------------------------------------------------------------------------

# 14. Git Workflow

Use one branch per feature.

``` text
main
│
├── feature/auth
├── feature/chat
├── feature/workspace
└── feature/documents
```

For smaller tasks:

``` text
feature/auth-login
feature/auth-2fa
feature/chat-messages
feature/chat-friends
feature/workspace-members
feature/documents-editor
feature/documents-realtime
```

Before merging:

1.  Pull/rebase latest `main`.
2.  Test frontend.
3.  Test backend.
4.  Test database.
5.  Check TypeScript/build.
6.  Create Pull Request.
7.  Get one teammate review.
8.  Fix review comments.
9.  Merge.

------------------------------------------------------------------------

# 15. Final Ownership

``` text
┌──────────────────────────────────────────────────────────────┐
│ Person 1 — AI + Real-Time + Document Collaboration           │
│                                                              │
│ Frontend: Documents / AI / Collaboration                    │
│ Backend: Documents / AI / WebSocket / Moderation             │
│ Points: 5                                                    │
├──────────────────────────────────────────────────────────────┤
│ Person 2 — Chat + Social + Notifications                     │
│                                                              │
│ Frontend: Chat / Friends / Notifications                     │
│ Backend: Chat / Friends / Notifications                       │
│ Points: 5                                                    │
├──────────────────────────────────────────────────────────────┤
│ Person 3 — Workspace + Permissions + Prisma                  │
│                                                              │
│ Frontend: Dashboard / Workspace / Members / Roles            │
│ Backend: Workspace / RBAC / Prisma                           │
│ Points: 5                                                    │
├──────────────────────────────────────────────────────────────┤
│ Person 4 — Authentication + User + 2FA + Analytics           │
│                                                              │
│ Frontend: Auth / Profile / 2FA / Analytics                   │
│ Backend: Auth / Users / 2FA / Analytics                      │
│ Points: 4                                                    │
└──────────────────────────────────────────────────────────────┘
```

------------------------------------------------------------------------

# 16. Final Product

``` text
                 DOCFLOW
                    │
       ┌────────────┼────────────┐
       ↓            ↓            ↓
   P4 Account    P3 Workspace   P2 Chat
       │            │            │
       └────────────┼────────────┘
                    ↓
             P1 Documents
                    │
             ┌──────┴──────┐
             ↓             ↓
          Real-Time       AI
             │             │
             └──────┬──────┘
                    ↓
              Collaborative
                 Workspace
```

The goal is not for four people to build four separate applications.

The goal is:

> **Four clearly owned features that connect together to form one
> complete DOCFLOW application.**

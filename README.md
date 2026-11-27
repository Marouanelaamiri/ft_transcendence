*This project has been created as part of the 42 curriculum by [malaamir], [login2], [login3], [login4].*

# ft_transcendence: Real-Time Collaborative Workspace

## Description
This project is a real-time collaborative web application that allows multiple users to edit documents, chat, and organize their work simultaneously. The goal of this platform is to provide a seamless, interactive workspace enhanced by AI tools, moving beyond standard CRUD functionality to deliver an instantaneous user experience. 

**Key Features:**
* Live document editing synchronized across all active users.
* Integrated AI assistant (Gemini API) for text generation and summarization.
* AI-driven content moderation for chat interactions.
* Comprehensive organization and role-based permissions management.
* Secure user authentication including Two-Factor Authentication (2FA).
* Real-time notifications and user activity analytics.

---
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
## Instructions

### Prerequisites
* Docker and Docker Compose installed on your host machine.
* A registered Gemini API key for the AI services.

### Installation & Execution
1. Clone the repository: `git clone [repository_url]`
2. Navigate to the project root: `cd ft_transcendence`
3. Create a `.env` file from the provided example: `cp .env.example .env`
4. Fill in your secure credentials (e.g., Database passwords, Gemini API key, JWT secrets) in the `.env` file.
5. Build and run the containers using the single required command:
   ```bash
   docker compose up --build



**Access the application at https://localhost:[port]**

## Resources
* NestJS Documentation

* React Documentation

* Socket.io Documentation

* Prisma ORM Documentation

AI Usage: Generative AI tools (like ChatGPT and Gemini) were used during the development of this project strictly for explaining complex WebSocket connection lifecycles, debugging Docker container network isolation issues, and generating sample UI component structures. All final implementation logic, architectural decisions, and bug resolutions were performed manually by the team.

## Team Information & Individual Contributions
* [malaamir]
* Role: Technical Lead / Architect.

* Responsibilities: Oversee technical architecture, ensure code quality, make technology stack decisions, and review critical code changes.

* Contributions: Built the real-time WebSocket infrastructure connecting the React client to NestJS, implemented the full Gemini LLM integration for text generation, and built the AI content moderation interceptors.

* Challenges: Managing WebSocket state across the React component lifecycle and preventing memory leaks during rapid live-typing events.

* [login2]
* Role: Product Owner (PO).

* Responsibilities: Define the product vision, prioritize features, maintain the product backlog, and validate completed work.

* Contributions: Initialized the React and NestJS boilerplate frameworks, built the core user interaction systems (chat, profiles, friends list), and engineered the real-time notification alerts across the stack.

* Challenges: Synchronizing the chat state between the database backend and the live React UI without causing unnecessary component re-renders.

* [login3]
* Role: Project Manager (PM) / Scrum Master.

* Responsibilities: Organize team meetings, track deadlines, ensure communication, and manage blockers.

* Contributions: Designed and implemented the Prisma ORM schema, built the advanced role-based access control (RBAC) permissions logic, and created the organization system for managing collaborative workspaces.

* Challenges: Writing efficient relational database queries to verify complex permission hierarchies before allowing document edits.

* [login4]
* Role: Full-Stack Developer.

* Responsibilities: Implement features, write code, participate in code reviews, and document work.

* Contributions: Developed the standard user management features (profile updates, avatars), integrated the secure 2FA authentication flow, and built the user activity analytics dashboard.

* Challenges: Securely handling image file uploads using Multer inside the Docker container boundaries and securely validating 2FA tokens.

## Project Management
* Work Organization: Work was divided using vertical slicing, meaning each developer was responsible for building both the frontend interface and backend logic for their assigned modules.

* Tools: The team utilized a Kanban board (e.g., GitHub Projects / Trello) to track task progression through Backlog, In Progress, Review, and Done phases.

* Communication: Daily syncs were conducted via Discord, with critical architectural decisions documented in an internal Notion workspace.

## Technical Stack
* Frontend: React (chosen for its robust component ecosystem and efficient state management).

* Backend: NestJS (chosen for its structured, Angular-like modular architecture which forces clean code separation).

* Database: PostgreSQL (chosen for its strict relational integrity, ideal for managing complex workspace permissions and user data).

* ORM: Prisma (chosen for its type-safe database queries and automated migration handling).

## Infrastructure: Docker & Docker Compose.

## Database Schema
The database is structured around four primary entities:

* Users: Stores authentication credentials, 2FA secrets, profile data, and avatar paths.

* Organizations/Workspaces: Stores the collaborative hubs. Has a many-to-many relationship with Users through a Membership join table (which tracks the user's Role within that specific organization).

* Documents: Stores the text data. Belongs to an Organization.

* Messages/Notifications: Stores chat history and system alerts. Linked to Users via foreign keys.

## Modules (Total: 19 Points)
1. Frameworks (Major - 2 Points)
* Justification: Essential for establishing a maintainable, modern, and scalable architecture.

* Implementation: Setup of React (frontend) and NestJS (backend).

* Ownership: [login2]

2. Real-Time Features (Major - 2 Points)
* Justification: The core requirement of a live collaborative workspace is instant data synchronization.

* Implementation: Configured Socket.io gateways in NestJS and matching client listeners in React to broadcast document keystrokes instantly.

* Ownership: [malaamir]

3. LLM System Interface (Major - 2 Points)
* Justification: Enhances user productivity by integrating modern AI tools directly into the workflow.

* Implementation: Built endpoints that securely format user prompts, stream responses from the Gemini API, and handle rate-limiting.

* Ownership: [malaamir]

4. User Interaction (Major - 2 Points)
* Justification: Collaboration requires seamless communication between team members.

* Implementation: Developed the full-stack systems for direct messaging, friend requests, and user profile viewing.

* Ownership: [login2]

5. Advanced Permissions System (Major - 2 Points)
* Justification: Enterprise-grade applications require strict access control to protect sensitive documents.

* Implementation: Created role definitions (Admin, Editor, Viewer) and NestJS Guards to block unauthorized CRUD operations on resources.

* Ownership: [login3]

6. Organization System (Major - 2 Points)
* Justification: Users need isolated environments to manage different projects or teams.

* Implementation: Built the logic to create workspaces, invite members, and isolate document access strictly to members of that organization.

* Ownership: [login3]

7. Standard User Management (Major - 2 Points)
* Justification: A foundational requirement for any platform retaining user data and state.

* Implementation: Enabled avatar uploads, display name updates, and online status tracking.

* Ownership: [login4]

8. Content Moderation AI (Minor - 1 Point)
* Justification: Ensures a safe and professional environment within the workspace chat systems.

* Implementation: Built NestJS interceptors that run chat payloads through an AI toxicity check before allowing the database insertion.

* Ownership: [malaamir]

9. Notification System (Minor - 1 Point)
* Justification: Keeps users informed of critical updates even when they are not actively viewing a specific document.

* Implementation: Real-time visual alerts triggered by database creation, update, and deletion events.

* Ownership: [login2]

10. Database ORM (Minor - 1 Point)
* Justification: Reduces manual SQL errors and provides strict type safety between the database and the backend code.

* Implementation: Integrated Prisma Client to manage PostgreSQL relations.

* Ownership: [login3]

11. Two-Factor Authentication (Minor - 1 Point)
* Justification: Secures user accounts against unauthorized access.

* Implementation: Used Time-based One-Time Passwords (TOTP), generating a QR code for authenticator apps and validating the 6-digit input on login.

* Ownership: [login4]

12. User Activity Analytics (Minor - 1 Point)
* Justification: Provides users with insights into their productivity and engagement on the platform.

* Implementation: Built a dashboard aggregating data on documents edited, messages sent, and active session times.

* Ownership: [login4]
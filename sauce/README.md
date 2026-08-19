### DOCFLOW ?
**Our application is an AI-powered workspace for remote teams.**

* It solves three main problems:

* Collaboration: Multiple users can write and edit the same document simultaneously. Live keystrokes are broadcasted instantly using WebSockets, meaning the team never has to refresh the page to see updates.

* Productivity: Users can select any text inside the document and send it to an integrated AI API to instantly summarize, translate, or rewrite it.

* Moderation: All text payloads are scanned by a classification model before reaching the database. If a message contains toxic language, the server automatically rejects it.

* The entire platform is secured with Two-Factor Authentication, Role-Based Access Control, and is fully containerized using Docker.
### Person 1 (malaamir): AI & Real-Time Data (5 Points)

**Management Role:** Technical Lead / Architect 

**Responsibilities:** Oversee technical architecture, ensure code quality, make technology stack decisions, and review critical code changes  Implement both the frontend (React) and backend (NestJS) for real-time and AI features.

**Major Module: Implement real-time features using WebSockets (2 Points).**
* Implement real-time updates across clients 
* Handle connection and disconnection gracefully 
* Ensure efficient message broadcasting 

**Major Module: Implement a complete LLM system interface (2 Points).**
* Generate text and/or images based on user input 
* Handle streaming responses properly 
* Implement error handling and rate limiting 

**Minor Module: Content moderation AI (1 Point).**
* Implement an AI system for auto moderation, auto deletion, or auto warning 

---

### Person 2: Workspace Core & Framework Setup (5 Points)

**Management Role:** Product Owner (PO) 

**Responsibilities:** Define the product vision, prioritize features, maintain the product backlog, and validate completed work  Implement both the frontend (React) and backend (NestJS) for user interaction features.

**Major Module: Use a framework for both the frontend and backend (2 Points).**
* Use a frontend framework (React) 
* Use a backend framework (NestJS) 

**Major Module: Allow users to interact with other users (2 Points).**
* Implement a basic chat system to send and receive messages between users 
* Build a profile system to view user information 
* Create a friends system to add and remove friends and see the friends list 

**Minor Module: Notification system (1 Point).**
* Build a complete notification system for all creation, update, and deletion actions 

---

### Person 3: Workspaces & Security (5 Points)

**Management Role:** Project Manager (PM) / Scrum Master 

**Responsibilities:** Organize team meetings and planning sessions, track progress and deadlines, ensure communication, and manage blockers  Implement both the frontend (React) and backend (NestJS) for permissions and organization management.

**Major Module: Advanced permissions system (2 Points).**
* View, edit, and delete users (CRUD) 
* Manage roles (admin, user, guest, moderator, etc.) 
* Provide different views and actions based on user role 

**Major Module: An organization system (2 Points).**
* Create, edit, and delete organizations 
* Add users to organizations and remove users from organizations 
* View organizations and allow users to perform specific actions within an organization (minimum: create, read, update) 

**Minor Module: Use an ORM for the database (1 Point).**
* Use an ORM (Prisma) for the database 

---

### Person 4: User Systems & Analytics (4 Points)

**Management Role:** Developer 

**Responsibilities:** Write code for assigned features, participate in code reviews, test implementations, and document work  Implement both the frontend (React) and backend (NestJS) for user authentication, settings, and dashboards.

**Major Module: Standard user management (2 Points).**
* Users can update their profile information 
* Users can upload an avatar (with a default avatar if none provided) 
* Users can add other users as friends and see their online status 
* Users have a profile page displaying their information 

**Minor Module: Two-Factor Authentication (1 Point).**
* Implement a complete 2FA (Two-Factor Authentication) system for the users 

**Minor Module: User activity analytics (1 Point).**
* Build a user activity analytics and insights dashboard 

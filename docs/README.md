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

1. Where APIs (HTTP / REST) are Used

Frontend to Backend: Your React client uses standard HTTP REST APIs to communicate with the NestJS backend for one-off actions like file uploads and standard user management. Using this protocol, the client asks for data, receives a response, and the connection closes immediately.

Backend to External Services: Your NestJS server acts as a client to send HTTP API requests over the internet to external services, like the Gemini API, to process text prompts and wait for the result.

Public API: The project guidelines explicitly require you to build a secured public API with standard GET, POST, PUT, and DELETE endpoints to interact with your database.   
PDF

2. Protocols Used When It is Not an API

WebSockets over TCP (Real-Time Communication): For live document editing and multiplayer features, standard HTTP cannot support the required sub-100ms latency because it constantly closes connections. Instead, you use the WebSocket protocol, managed by the Socket.io library. This establishes a persistent TCP connection that remains permanently open, allowing the server to instantly broadcast live keystrokes to connected clients without waiting to be asked.

SQL Commands (Backend to Database): Your backend does not use web APIs to talk to PostgreSQL. Instead, NestJS uses Prisma ORM to translate your TypeScript logic directly into secure SQL database commands to permanently read and write data.

HTTPS (External Gateway): At the very front of your system, your NGINX reverse proxy uses the HTTPS protocol to handle SSL encryption and securely route all incoming web traffic to either your React frontend or your NestJS backend.

how the layers communicate, tracing a live document edit:

1. Frontend to Backend (React → NGINX → NestJS)

When a user types in their browser, the React single-page application captures the keystroke as an event.

The frontend transmits this data over an encrypted connection (HTTPS) to the NGINX reverse proxy, which acts as a traffic router.

For live collaboration and chat, NGINX routes the payload via a persistent Secure WebSocket (WSS) connection to the NestJS Socket.io gateway.

For discrete tasks (like user management or file uploads), React instead communicates with NestJS using standard HTTP REST APIs.

2. Backend Processing & Database Storage (NestJS → PostgreSQL)

Inside the backend engine, NestJS processes the incoming payload, passing it through security checks like your AI content moderation interceptors.

To communicate with the database, NestJS uses Prisma ORM. Prisma translates your TypeScript backend logic into secure SQL commands, permanently writing the updated document state to the PostgreSQL relational storage.

3. The Real-Time Broadcast Return (NestJS → React)

Once the data is safely written to PostgreSQL, the NestJS Socket.io gateway instantly broadcasts the validated event back out.

Because the WebSockets keep the TCP connection open, the data is pushed directly to the other connected users' React browsers, updating their screens in real-time without a page reload.
Person 1: AI & Real-Time Data

Your environment is strictly the NestJS server. You will manage data flow, build algorithms to process text, and define interfaces.
Complete LLM System Interface: Build the NestJS service that receives text payloads from the frontend. Construct the HTTP requests
to send this text to an AI provider (e.g., OpenAI API or a local Ollama container) with specific instructions (e.g., "Summarize this document").
Return the generated text back to the client.

Real-Time Features: Implement a WebSocket gateway using Socket.io. WebSockets maintain a persistent,
open connection between the server and the browser. When one user edits a document,
you will broadcast the exact keystrokes or text block updates to all other users viewing that document instantly.

Content Moderation AI: Write a middleware function that intercepts all incoming text payloads before they reach the database.
Run this text through a lightweight text-classification model or API to assign a toxicity score.
If the score exceeds a set threshold (e.g., 0.8 out of 1.0), reject the request and return an error code.

Person 2: Infrastructure & Search Integration

Framework Setup: Initialize the React application and the basic NestJS repository structure.
Configure the Docker containers to run the frontend, backend, and PostgreSQL database.
Advanced Search: Write backend logic utilizing PostgreSQL's native full-text search capabilities.
This involves querying the database for specific keywords across all documents and returning an array of results ordered by relevance.

Two-Factor Authentication (2FA): Implement the Time-based One-Time Password (TOTP) algorithm. Generate a secret key for users,
encode it into a QR code format, and write the validation endpoint to verify the 6-digit code provided by the user during login.

Notification System: Connect the frontend React application to the WebSocket gateway built by Person 1.
Write the frontend logic to display visual popup alerts (toasts) when a live event occurs.

Person 3: Data Architecture & Security

Standard User Management: Build the registration and login endpoints. Implement password hashing using bcrypt before storing credentials.
Generate and issue JSON Web Tokens (JWT) for secure session management.

Database ORM (Prisma): Design the entire PostgreSQL database schema. Define the tables for Users, Workspaces, Documents,
and Roles using Prisma's schema language, establishing strict relational foreign keys.

Advanced Permissions: Implement Role-Based Access Control (RBAC). Write server guards that verify a user's database role (Admin, Editor, Viewer)
before allowing them to execute specific API routes, such as deleting a workspace.
Data Export and Import Functionality : Multi-Format Export: Allow users to export workspace or document data in JSON, CSV, and XML formats
Data Validation: Validate all incoming payloads during import (checking for schema compliance, missing keys, and injection risks) before executing database writes
Bulk Operations Support: Ensure imports can handle bulk creation of documents and records in a single database transaction

Person 4: User Interface & Asset Management
User Interaction (Chat/Comments): Build the visual interface for document comments and team chat.
Construct the React components to display message history and send new text inputs to the backend.

Support for Multiple Languages: Implement an internationalization (i18n) library on the frontend.
Extract all hardcoded text strings (e.g., "Login", "Create Document") into standard JSON dictionaries for at least three different languages.

File Upload System: Construct the file selection UI in React. Write the backend NestJS endpoint using the Multer library to receive image files,
save them directly to a local directory within the Docker container, and store the file path in the database.


Execution Plan & Timeline

Phase 1: Architecture & Foundation (Weeks 1-2)

Person 2 initializes the Docker environment, NestJS, and React repositories.
Person 3 defines the database schema in Prisma and establishes the core user tables.
Person 1 sets up the WebSocket gateway shell and tests basic two-way communication with dummy data.
Person 4 sets up the React routing and the base layout components (navigation bars, menus).

Phase 2: Core Feature Implementation (Weeks 3-5)

Person 3 finalizes JWT authentication and role guards.
Person 1 implements the LLM HTTP requests and the content moderation scanning middleware.
Person 4 builds the chat interface and integrates the translation dictionaries.
Person 2 implements the 2FA generation and validation endpoints.

Phase 3: Integration & Polish (Weeks 6-7)

Person 1 links the WebSocket server to the document database to broadcast live text edits.
Person 2 writes the advanced search queries and connects the WebSocket events to frontend visual notifications.
Person 4 finalizes the file upload routes for attaching images to documents.
The team runs end-to-end tests to ensure all Docker containers build and execute sequentially without manual intervention.


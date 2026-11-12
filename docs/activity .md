# Activity Tracking — Integration Guide

## 1. Purpose

The goal is to implement a centralized Activity system for DOCFLOW.

Each feature owner is responsible for providing the information needed to record events in the Activity table. The Activity system will store these events centrally so we can later build activity history and analytics without duplicating data across tables.

**Important:** For now, prepare the necessary relations and agree on the event data. Do not implement Activity logging throughout every service yet.

## 2. Activity Event Types

The following enum is already planned:

```prisma
enum ActivityType {
  WORKSPACE_CREATED
  MEMBER_INVITED
  MEMBER_REMOVED
  MEMBER_ROLE_CHANGED
  DOCUMENT_CREATED
  DOCUMENT_RENAMED
  DOCUMENT_EDITED
}
```

Do not rename or remove these event types without coordinating with the Activity owner.

## 3. Central Activity Model

The Activity model will contain:

| Field         | Purpose                                         |
| ------------- | ----------------------------------------------- |
| `id`          | Unique activity identifier                      |
| `type`        | Event type from `ActivityType`                  |
| `actorId`     | ID of the user who performed the action         |
| `workspaceId` | Related workspace ID, nullable                  |
| `documentId`  | Related document ID, nullable                   |
| `metadata`    | Optional JSON containing event-specific details |
| `createdAt`   | Time the activity occurred                      |

The `Activity` model owns these relations. Other models do not need an `activityId` foreign key for every event.

## 4. Responsibilities by Feature Owner

### Person 1 — Documents and Collaboration

Owns the `Document` model and document operations.

Please coordinate the following with the Activity owner:

- Confirm the relation between `Activity` and `Document`.
- Ensure document operations can identify the document ID and workspace ID.
- Identify when a document is created, renamed, or edited.
- For renames, make the previous and new titles available.
- For creation, make the document title available.
- Discuss whether document edits should include a revision number or a short summary.

Planned event types:

- `DOCUMENT_CREATED`
- `DOCUMENT_RENAMED`
- `DOCUMENT_EDITED`

Do not implement the centralized Activity logging yet.

#### Person 1 — Proposed Document Activity Contract

**Prepared on 4 November 2026. Reference:** `main` at `21983b07`.
This section documents the information Person 1 can provide and the changes
needed before integration. It does not implement centralized Activity logging.
Metadata choices below still need agreement with the Activity owner.

**Relations confirmed in the reviewed schema:** `Document.activities` is the
inverse of the nullable `Activity.documentId` relation. `Activity` also references
the acting `User` and the document's `Organization`. Document/workspace deletion
sets the related Activity foreign key to null; it does not delete those Activity
rows. Keep the existing schema and agreed deletion policies.

| Event              | Operation and success boundary                                                                                                                                                                                   | Actor and entity IDs                                                                                                                          | Proposed metadata                                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `DOCUMENT_CREATED` | `DocumentController.createDocument()` → `DocumentService.createDocument()`. Record only when creation commits.                                                                                                   | Actor: authenticated `req.user.userId`. Document/workspace: saved document `id` and `workspaceId`.                                            | `{ documentTitle }`, using the stored title.                                                                        |
| `DOCUMENT_RENAMED` | HTTP `DocumentController.updateDocument()` or socket `DocumentGateway.handleRename()` → `DocumentService.updateDocumentTitle()`. Use one shared logging path after a successful rename, or the same transaction. | HTTP actor: `req.user.userId`. Socket actor: authenticated server-side document session. Document/workspace: document `id` and `workspaceId`. | `{ oldTitle, newTitle }`, capturing the previous title consistently with the update and using the stored new title. |
| `DOCUMENT_EDITED`  | Gateway accepts text, debounces saving, then calls `DocumentService.updateDocumentText()`. Record the successfully persisted snapshot, not each keystroke or broadcast.                                          | Actor: user whose accepted full snapshot is actually saved. Document/workspace: document `id` and `workspaceId`.                              | Proposed `{ revisionId, contentLength }`; agree on names with the Activity owner first.                             |

**Edit attribution needs preparation.** Current `updateDocumentText(documentId,
content)` does not receive an actor ID, and the pending save buffer does not
retain one. When logging is integrated, carry the authenticated actor ID with
each accepted snapshot through debounce, save queues and retries. If Alice's
snapshot is replaced by Bob's before saving, the saved snapshot is attributed
to Bob. Do not substitute `Document.authorId`: the creator may not be the editor.

Use the server-established identity, never the client-supplied `payload.userId`.
Preserve the actor even if that socket disconnects before the accepted snapshot
is committed. The workspace ID can be loaded from the document; the client is
not authoritative for that relation.

**Revision choice:** the current schema has a UUID `DocumentRevision.id`, not
an incrementing revision number. Do not add a concurrency counter merely for
Activity tracking. Prefer the committed revision ID if the Activity owner agrees.
`contentLength` would use JavaScript string length, measured in UTF-16 code units;
it is not a byte size or a count of user-perceived characters. A text summary is
optional future work, not a reason to call Gemini for every edit.

**Logging boundaries:**

- Create one edit activity per committed snapshot/revision, not per `doc:edit`,
  `doc:sync`, cursor movement, typing event, room join or AI chunk.
- A completed inline AI replacement uses the normal document-edit save path.
  A sidebar answer and a failed/cancelled inline preview do not create a document
  edit activity by themselves. The current edit contract does not reliably label
  an edit as human-written versus AI-generated; do not invent that attribution.
- Cover both HTTP and socket renames without logging the same operation twice.
- Denied operations and failed database transactions must not create successful
  activity records. Retries must not create duplicate activity records for one
  committed revision. A stable revision ID can support the agreed deduplication
  strategy; it is not an existing uniqueness guarantee in the Activity schema.
- When Activity is required to commit atomically with the feature operation,
  use the same Prisma transaction client for every participating write. Calling
  the outer `this.prisma` client inside a transaction callback does not include
  that write in the transaction.
- Do not copy complete document content, prompts, generated responses, tokens
  or passwords into Activity metadata. Keep content in Document/DocumentRevision.

**Preparation status:**

- [x] Document/Activity relation identified in the reviewed schema.
- [x] Create, rename and edit operation entry points identified.
- [x] Authenticated identity and document/workspace ID sources identified.
- [ ] Activity owner approves metadata names and revision/deduplication policy.
- [ ] Preserve actor identity in pending saves and pass it into persistence.
- [ ] Make previous/stored titles available at the agreed rename logging point.
- [ ] Integrate the agreed Activity service and transaction behavior together.
- [ ] Test create/rename/edit success, permission denial, save failure/retry,
      both rename transports, concurrent snapshot attribution and inline AI failure.

**Prisma Studio is for inspection.** Start it with:

```bash
docker compose exec backend npx prisma studio --hostname 0.0.0.0 --port 5555 --browser none
```

Open `http://localhost:5555`, using the backend's existing `5555:5555` port
mapping. Inspect User, Membership, Organization, Document, DocumentRevision and
Activity records. Studio edits write directly to the database: they do not run
NestJS guards, gateway broadcasts, member-removal hooks or planned Activity
logging. Do not create manual Activity rows as proof that application logging
works. This command does not apply migrations or implement tracking.

### Person 2 — Chat and Social

Owns messages, conversations, friendships, and notifications.

For now:

- Keep the existing chat and notification models unchanged.
- Coordinate with the Activity owner if message or social events are needed in a future phase.
- Do not add new Activity enum values without agreement.

Chat events are not part of the current seven-event scope.

### Person 3 — Workspace, Permissions, and Prisma

Owns the `Organization`, `Membership`, and `Invitation` models and workspace authorization.

Please:

- Confirm the relation between `Activity` and `Organization`.
- Ensure workspace operations can identify the workspace ID.
- Ensure authenticated operations can identify the acting user's ID.
- Confirm invitation, removal, and role-change operations expose the relevant target member and role information.
- Coordinate schema changes and migrations with the Activity owner.

Planned event types:

- `WORKSPACE_CREATED`
- `MEMBER_INVITED`
- `MEMBER_REMOVED`
- `MEMBER_ROLE_CHANGED`

Do not add Activity logging to the workspace service yet.

### Person 4 — Authentication, User, Activity, and Analytics

Owns the `Activity` model, `ActivityType`, the relation to `User`, and the centralized Activity service.

Responsibilities:

- Maintain the Activity model and its indexes.
- Implement and test the reusable `ActivityService`.
- Define the expected metadata for each event.
- Integrate logging into the relevant operations after the feature owners confirm their data is available.
- Build activity history and analytics using the centralized records.

Authentication and 2FA must remain independent of this integration.

## 5. Event Data Contract

When we begin integration, each event should provide the following information:

| Event                 | Required context                    | Suggested metadata                        |
| --------------------- | ----------------------------------- | ----------------------------------------- |
| `WORKSPACE_CREATED`   | Actor ID, workspace ID              | `workspaceName`                           |
| `MEMBER_INVITED`      | Actor ID, workspace ID              | `email`, `role`                           |
| `MEMBER_REMOVED`      | Actor ID, workspace ID              | `removedUserId`                           |
| `MEMBER_ROLE_CHANGED` | Actor ID, workspace ID              | `targetUserId`, `previousRole`, `newRole` |
| `DOCUMENT_CREATED`    | Actor ID, workspace ID, document ID | `documentTitle`                           |
| `DOCUMENT_RENAMED`    | Actor ID, workspace ID, document ID | `oldTitle`, `newTitle`                    |
| `DOCUMENT_EDITED`     | Actor ID, workspace ID, document ID | Optional `revisionNumber` or `summary`    |

The actor must always be the user performing the operation, not the user being invited, removed, or modified.

## 6. Relations and Data Retention

The Activity model references:

- `User` through `actorId`.
- `Organization` through nullable `workspaceId`.
- `Document` through nullable `documentId`.

Use the existing relation names and deletion policies agreed in `schema.prisma`.

The Activity table should not duplicate complete User, Organization, or Document records. Store their IDs through relations and keep only useful event-specific details in `metadata`.

If a related record can be deleted, consider what historical information must remain available. A nullable foreign key can preserve the activity record when the related workspace or document is deleted, but any details not retained elsewhere must be captured in metadata if needed.

Do not store passwords, JWTs, 2FA codes, or other secrets in activity metadata.

## 7. Integration Rules

When implementation begins:

1. Perform the feature operation and validate it.
2. Record the activity only after the operation succeeds, or within the same transaction when appropriate.
3. Use the authenticated actor ID from the backend request context.
4. Pass the relevant workspace and document IDs.
5. Pass only the metadata defined for that event.
6. Test both successful operations and failures.
7. Do not change another feature owner's files without coordination.

The goal is to make Activity logging a small addition to existing operations, not a reason to redesign them.

## 8. Definition of Ready

The Activity integration can begin when:

- [ ] Prisma schema relations are agreed and valid.
- [ ] The migration is applied and Prisma Client is generated.
- [ ] `ActivityService` can create and retrieve activity records.
- [ ] Each feature owner confirms which operation produces each event.
- [ ] Actor IDs and relevant entity IDs are available.
- [ ] Metadata conventions are agreed upon.

**Expected result:** Each feature continues to own its business logic, while the Activity service provides one consistent place to record and retrieve the seven agreed event types.

import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // =========================================================
  // 1. CREATE TEST WORKSPACES
  // =========================================================

  const workspace1 = await prisma.workspace.upsert({
    where: { id: "workspace-1" },
    update: { name: "Test Workspace 1" },
    create: {
      id: "workspace-1",
      name: "Test Workspace 1",
    },
  });

  const workspace2 = await prisma.workspace.upsert({
    where: { id: "workspace-2" },
    update: { name: "Test Workspace 2" },
    create: {
      id: "workspace-2",
      name: "Test Workspace 2",
    },
  });

  // =========================================================
  // 2. CREATE 3 ADDITIONAL WORKSPACES FOR ROLE PREVIEW
  // =========================================================

  const workspace3 = await prisma.workspace.upsert({
    where: {
      id: "workspace-3",
    },
    update: {
      name: "Editor Preview",
    },
    create: {
      id: "workspace-3",
      name: "Editor Preview",
    },
  });

  const workspace4 = await prisma.workspace.upsert({
    where: {
      id: "workspace-4",
    },
    update: {
      name: "Viewer Preview",
    },
    create: {
      id: "workspace-4",
      name: "Viewer Preview",
    },
  });

  const workspace5 = await prisma.workspace.upsert({
    where: {
      id: "workspace-5",
    },
    update: {
      name: "Admin Preview",
    },
    create: {
      id: "workspace-5",
      name: "Admin Preview",
    },
  });

  // =========================================================
  // 3. CREATE TEST USERS
  // =========================================================

  const user1 = await prisma.user.upsert({
    where: { email: "user1@example.com" },
    update: {
      name: "User One",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User1",
    },
    create: {
      id: "user-1",
      name: "User One",
      email: "user1@example.com",
      passwordHash: "dummy_hash_for_testing",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User1",
    },
  });

  const user2 = await prisma.user.upsert({
    where: { email: "user2@example.com" },
    update: {
      name: "User Two",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User2",
    },
    create: {
      id: "user-2",
      name: "User Two",
      email: "user2@example.com",
      passwordHash: "dummy_hash_for_testing",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User2",
    },
  });

  const user3 = await prisma.user.upsert({
    where: { email: "user3@example.com" },
    update: {
      name: "User Three",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User3",
    },
    create: {
      id: "user-3",
      name: "User Three",
      email: "user3@example.com",
      passwordHash: "dummy_hash_for_testing",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User3",
    },
  });

  // User 4 is reserved for testing invitations.
  // They are not a member of the preview workspaces.

  const user4 = await prisma.user.upsert({
    where: { email: "user4@example.com" },
    update: {
      name: "User Four",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User4",
    },
    create: {
      id: "user-4",
      name: "User Four",
      email: "user4@example.com",
      passwordHash: "dummy_hash_for_testing",
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=User4",
    },
  });

  // =========================================================
  // 4. DEFINE WORKSPACE MEMBERSHIPS
  // =========================================================

  const testMemberships = [
    // Workspace 1 - user-1 is ADMIN
    {
      workspace: workspace1,
      user: user1,
      role: Role.ADMIN,
    },
    {
      workspace: workspace1,
      user: user2,
      role: Role.EDITOR,
    },
    {
      workspace: workspace1,
      user: user3,
      role: Role.VIEWER,
    },

    // Workspace 2 - user-1 is ADMIN
    {
      workspace: workspace2,
      user: user1,
      role: Role.ADMIN,
    },
    {
      workspace: workspace2,
      user: user3,
      role: Role.EDITOR,
    },

    // Workspace 3 - user-1 is EDITOR
    {
      workspace: workspace3,
      user: user2,
      role: Role.ADMIN,
    },
    {
      workspace: workspace3,
      user: user1,
      role: Role.EDITOR,
    },
    {
      workspace: workspace3,
      user: user3,
      role: Role.VIEWER,
    },

    // Workspace 4 - user-1 is VIEWER
    {
      workspace: workspace4,
      user: user2,
      role: Role.ADMIN,
    },
    {
      workspace: workspace4,
      user: user3,
      role: Role.EDITOR,
    },
    {
      workspace: workspace4,
      user: user1,
      role: Role.VIEWER,
    },

    // Workspace 5 - user-1 is ADMIN
    {
      workspace: workspace5,
      user: user1,
      role: Role.ADMIN,
    },
    {
      workspace: workspace5,
      user: user2,
      role: Role.EDITOR,
    },
    {
      workspace: workspace5,
      user: user3,
      role: Role.VIEWER,
    },
  ];

  // =========================================================
  // 5. CREATE OR UPDATE MEMBERSHIPS
  // =========================================================

  for (const member of testMemberships) {
    await prisma.membership.upsert({
      where: {
        userId_workspaceId: {
          userId: member.user.id,
          workspaceId: member.workspace.id,
        },
      },
      update: {
        role: member.role,
      },
      create: {
        userId: member.user.id,
        workspaceId: member.workspace.id,
        role: member.role,
      },
    });
  }

  // =========================================================
  // 6. CREATE TEST DOCUMENTS
  // =========================================================

  const document1 = await prisma.document.upsert({
    where: { id: "document-1" },
    update: {
      title: "Workspace 1 Test Document",
      authorId: user1.id,
      workspaceId: workspace1.id,
    },
    create: {
      id: "document-1",
      title: "Workspace 1 Test Document",
      content: "# Workspace 1\n\nThis is a test document for Workspace 1.",
      authorId: user1.id,
      workspaceId: workspace1.id,
    },
  });

  const document2 = await prisma.document.upsert({
    where: { id: "document-2" },
    update: {
      title: "Workspace 2 Test Document",
      authorId: user1.id,
      workspaceId: workspace2.id,
    },
    create: {
      id: "document-2",
      title: "Workspace 2 Test Document",
      content: "# Workspace 2\n\nThis is a test document for Workspace 2.",
      authorId: user1.id,
      workspaceId: workspace2.id,
    },
  });

  

  // =========================================================
  // 7. PRINT TEST INFORMATION
  // =========================================================

  console.log("\n========================================");
  console.log("DATABASE SEEDED SUCCESSFULLY");
  console.log("========================================");

  console.log("\nWORKSPACE 1:", workspace1.name);
  console.log("user-1 | ADMIN");
  console.log("user-2 | EDITOR");
  console.log("user-3 | VIEWER");

  console.log("\nWORKSPACE 2:", workspace2.name);
  console.log("user-1 | ADMIN");
  console.log("user-3 | EDITOR");

  console.log("\nWORKSPACE 3:", workspace3.name);
  console.log("user-1 | EDITOR");
  console.log("user-2 | ADMIN");
  console.log("user-3 | VIEWER");

  console.log("\nWORKSPACE 4:", workspace4.name);
  console.log("user-1 | VIEWER");
  console.log("user-2 | ADMIN");
  console.log("user-3 | EDITOR");

  console.log("\nWORKSPACE 5:", workspace5.name);
  console.log("user-1 | ADMIN");
  console.log("user-2 | EDITOR");
  console.log("user-3 | VIEWER");

  console.log("\nINVITATION TEST USER:");
  console.log(`${user4.email} | NOT A MEMBER`);

  console.log("\nTEST DOCUMENTS:");
  console.log(document1.id, "-", document1.title);
  console.log(document2.id, "-", document2.title);

  console.log("\n========================================");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

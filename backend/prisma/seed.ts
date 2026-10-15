import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // =========================================================
  // 1. CREATE TEST WORKSPACES
  // Organization = Workspace in our current Prisma schema
  // =========================================================

  const workspace1 = await prisma.organization.upsert({
    where: {
      id: 'workspace-1',
    },
    update: {
      name: 'Test Workspace 1',
    },
    create: {
      id: 'workspace-1',
      name: 'Test Workspace 1',
    },
  });

  const workspace2 = await prisma.organization.upsert({
    where: {
      id: 'workspace-2',
    },
    update: {
      name: 'Test Workspace 2',
    },
    create: {
      id: 'workspace-2',
      name: 'Test Workspace 2',
    },
  });

  // =========================================================
  // 2. CREATE TEST USERS
  // =========================================================

  const user1 = await prisma.user.upsert({
    where: {
      email: 'user1@example.com',
    },
    update: {
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User1',
    },
    create: {
      id: 'user-1',
      email: 'user1@example.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User1',
    },
  });

  const user2 = await prisma.user.upsert({
    where: {
      email: 'user2@example.com',
    },
    update: {
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User2',
    },
    create: {
      id: 'user-2',
      email: 'user2@example.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User2',
    },
  });

  const user3 = await prisma.user.upsert({
    where: {
      email: 'user3@example.com',
    },
    update: {
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User3',
    },
    create: {
      id: 'user-3',
      email: 'user3@example.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User3',
    },
  });

  // IMPORTANT:
  // user-4 exists in the User table,
  // but we intentionally DO NOT add them to workspace-1.
  //
  // This user is perfect for testing invitations.
  const user4 = await prisma.user.upsert({
    where: {
      email: 'user4@example.com',
    },
    update: {
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User4',
    },
    create: {
      id: 'user-4',
      email: 'user4@example.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl:
        'https://api.dicebear.com/7.x/avataaars/svg?seed=User4',
    },
  });

  // =========================================================
  // 3. CLEAN OLD TEST MEMBERSHIPS / INVITATIONS
  // =========================================================

  await prisma.invitation.deleteMany({
    where: {
      orgId: {
        in: ['workspace-1', 'workspace-2'],
      },
    },
  });

  await prisma.membership.deleteMany({
    where: {
      orgId: {
        in: ['workspace-1', 'workspace-2'],
      },
    },
  });

  // =========================================================
  // 4. CREATE MEMBERSHIPS FOR WORKSPACE 1
  // =========================================================

  const adminMembership = await prisma.membership.create({
    data: {
      userId: user1.id,
      orgId: workspace1.id,
      role: Role.ADMIN,
    },
  });

  const editorMembership = await prisma.membership.create({
    data: {
      userId: user2.id,
      orgId: workspace1.id,
      role: Role.EDITOR,
    },
  });

  const viewerMembership = await prisma.membership.create({
    data: {
      userId: user3.id,
      orgId: workspace1.id,
      role: Role.VIEWER,
    },
  });

  // =========================================================
  // 5. CREATE MEMBERSHIPS FOR WORKSPACE 2
  // =========================================================

  await prisma.membership.create({
    data: {
      userId: user1.id,
      orgId: workspace2.id,
      role: Role.ADMIN,
    },
  });

  await prisma.membership.create({
    data: {
      userId: user3.id,
      orgId: workspace2.id,
      role: Role.EDITOR,
    },
  });

  // =========================================================
  // 6. CREATE TEST DOCUMENTS
  // =========================================================

  const document1 = await prisma.document.upsert({
    where: {
      id: 'document-1',
    },
    update: {
      title: 'Workspace 1 Test Document',
      authorId: user1.id,
      orgId: workspace1.id,
    },
    create: {
      id: 'document-1',
      title: 'Workspace 1 Test Document',
      content:
        '# Workspace 1\n\nThis is a test document for Workspace 1.',
      authorId: user1.id,
      orgId: workspace1.id,
    },
  });

  const document2 = await prisma.document.upsert({
    where: {
      id: 'document-2',
    },
    update: {
      title: 'Workspace 2 Test Document',
      authorId: user1.id,
      orgId: workspace2.id,
    },
    create: {
      id: 'document-2',
      title: 'Workspace 2 Test Document',
      content:
        '# Workspace 2\n\nThis is a test document for Workspace 2.',
      authorId: user1.id,
      orgId: workspace2.id,
    },
  });

  // =========================================================
  // 7. PRINT CLEAR TEST INFORMATION
  // =========================================================

  console.log('\n========================================');
  console.log('✅ DATABASE SEEDED SUCCESSFULLY');
  console.log('========================================\n');

  console.log('WORKSPACE 1');
  console.log('ID:', workspace1.id);
  console.log('Name:', workspace1.name);

  console.log('\nMembers:');
  console.log(`user-1 | ${user1.email} | ADMIN`);
  console.log(`user-2 | ${user2.email} | EDITOR`);
  console.log(`user-3 | ${user3.email} | VIEWER`);

  console.log('\nInvitation test user:');
  console.log(`user-4 | ${user4.email} | NOT A MEMBER`);

  console.log('\nWORKSPACE 2');
  console.log('ID:', workspace2.id);
  console.log('Name:', workspace2.name);

  console.log('\nDocuments:');
  console.log(document1.id, '-', document1.title);
  console.log(document2.id, '-', document2.title);

  console.log('\n========================================\n');
}

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
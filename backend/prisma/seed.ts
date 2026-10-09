import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Create a mock Organization
  const org = await prisma.organization.upsert({
    where: { id: 'org-test-123' },
    update: {},
    create: {
      id: 'org-test-123',
      name: 'Transcendence Dev Team',
    },
  });

  // 2. Create a mock User
  const user = await prisma.user.upsert({
    where: { email: 'dev@person1.com' },
    update: {},
    create: {
      id: 'user-p1',
      email: 'dev@person1.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Person1',
    },
  });

  const user2 = await prisma.user.upsert({
    where: {
      email: 'user2@example.com',
    },
    update: {},
    create: {
      id: 'user-p2',
      email: 'user2@example.com',
      passwordHash: 'dummy_hash_for_testing',
      avatarUrl: "https://api.dicebear.com/7.x/avataaars/svg?seed=Person2",   
    },
  });

  // 3. Make the mock User a member of the mock Organization
  const membership = await prisma.membership.upsert({
    where: {
      userId_orgId: {
        userId: user.id,
        orgId: org.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      orgId: org.id,
      role: Role.ADMIN,
    },
  });

  // 4. Create the mock Document
  const doc = await prisma.document.upsert({
    where: { id: 'doc-test-123' },
    update: {},
    create: {
      id: 'doc-test-123',
      title: 'Real-Time Collaboration Test',
      content:
        '# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace!',
      authorId: user.id,
      orgId: org.id,
    },
  });

  console.log('Database seeded successfully:', {
    org,
    user,
    user2,
    membership,
    doc,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
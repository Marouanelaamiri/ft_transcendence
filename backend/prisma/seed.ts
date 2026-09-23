import { PrismaClient } from '@prisma/client';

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

  // 2. Create the mock User (matches the hardcoded frontend user)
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

  // 3. Create the mock Document (matches the hardcoded frontend documentId)
  const doc = await prisma.document.upsert({
    where: { id: 'doc-test-123' },
    update: {},
    create: {
      id: 'doc-test-123',
      title: 'Real-Time Collaboration Test',
      content: '# ft_transcendence Collaborative Workspace\n\nWelcome to your unified teamspace!',
      authorId: user.id,
      orgId: org.id,
    },
  });

  console.log('Database seeded successfully:', { org, user, doc });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
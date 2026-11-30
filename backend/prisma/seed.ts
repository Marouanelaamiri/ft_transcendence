
import { PrismaClient, GlobalRole } from '@prisma/client';
import * as argon2 from 'argon2';
import 'dotenv/config';

const prisma = new PrismaClient();

async function main() {
  const name = process.env.SUPER_ADMIN_NAME;
  const email = process.env.SUPER_ADMIN_EMAIL;
  const password = process.env.SUPER_ADMIN_PASSWORD;

  if (!name || !email || !password) {
    throw new Error('Missing Super Admin credentials');
  }

  const existingAdmin = await prisma.user.findFirst({
    where: {
      globalRole: GlobalRole.SUPER_ADMIN,
    },
  });

  if (existingAdmin) {
    console.log('Super Admin already exists');
    return;
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error('Super Admin email is already in use');
  }

  const passwordHash = await argon2.hash(password);

  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      emailVerified: true,
      globalRole: GlobalRole.SUPER_ADMIN,
    },
  });

  console.log('Super Admin created successfully');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

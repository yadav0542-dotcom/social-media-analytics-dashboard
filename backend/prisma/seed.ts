import { PrismaClient } from '@prisma/client';
import { seedDemoData } from '../src/services/seedService';

const prisma = new PrismaClient();
seedDemoData(prisma)
  .then(() => console.info('Seed complete. Sign in with admin@example.com / ChangeMe123! and change the password immediately.'))
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());

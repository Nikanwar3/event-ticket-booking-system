import prisma from '../../src/db/client';

export const resetDb = async (): Promise<void> => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
};

export const disconnectDb = async (): Promise<void> => {
  await prisma.$disconnect();
};

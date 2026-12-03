import 'dotenv/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaClient } from '@prisma/client';

type RoomData = {
  slug: string;
  name: string;
  description: string;
  color: string;
  order: number;
  activityUrl: string | null;
  activityLabel: string | null;
};

type ExhibitData = {
  slug: string;
  title: string;
  year: number;
  summary: string;
  story: string;
  inventor: string;
  imageUrl: string | null;
  imageAlt: string | null;
  room: string;
};

type TourData = {
  slug: string;
  title: string;
  intro: string;
  steps: { exhibit: string; guideText: string }[];
};

const prisma = new PrismaClient();
const contentDir = process.env.CONTENT_DIR ?? join(__dirname, '../../../content');

function load<T>(file: string): T {
  return JSON.parse(readFileSync(join(contentDir, file), 'utf-8')) as T;
}

async function main() {
  const rooms = load<RoomData[]>('rooms.json');
  const exhibits = load<ExhibitData[]>('exhibits.json');
  const tours = load<TourData[]>('tours.json');

  await prisma.tourStep.deleteMany();
  await prisma.tour.deleteMany();
  await prisma.exhibit.deleteMany();
  await prisma.room.deleteMany();

  for (const room of rooms) {
    await prisma.room.create({ data: room });
  }

  for (const { room, ...exhibit } of exhibits) {
    await prisma.exhibit.create({
      data: { ...exhibit, room: { connect: { slug: room } } },
    });
  }

  for (const { steps, ...tour } of tours) {
    await prisma.tour.create({
      data: {
        ...tour,
        steps: {
          create: steps.map((step, index) => ({
            order: index + 1,
            guideText: step.guideText,
            exhibit: { connect: { slug: step.exhibit } },
          })),
        },
      },
    });
  }

  console.log(`${rooms.length} rooms, ${exhibits.length} exhibits, ${tours.length} tours`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });

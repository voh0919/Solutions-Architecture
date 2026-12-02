import { prisma } from "../src/prisma.js";

async function main() {
  await prisma.district.upsert({
    where: { slug: "fair-lawn" },
    update: {},
    create: { slug: "fair-lawn", name: "FAIR LAWN" },
  });

  await prisma.district.upsert({
    where: { slug: "hasbrouck-heights" },
    update: {},
    create: { slug: "hasbrouck-heights", name: "HASBROUCK HEIGHTS" },
  });

  await prisma.district.upsert({
    where: { slug: "northern-highlands" },
    update: {},
    create: { slug: "northern-highlands", name: "NORTHERN HIGHLANDS" },
  });

  console.log("Seeded districts ");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

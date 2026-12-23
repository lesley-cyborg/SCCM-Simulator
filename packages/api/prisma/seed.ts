import { CollectionType, PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const departments = ["HR", "Finance", "IT", "Sales", "Operations"];

async function collection(name: string, type: CollectionType) {
  return db.collection.upsert({ where: { name }, update: {}, create: { name, type } });
}

async function main() {
  const allSystems = await collection("All Systems", "DEVICE");
  const allUsers = await collection("All Users", "USER");

  for (let i = 1; i <= 50; i++) {
    const n = String(i).padStart(3, "0");
    const department = departments[(i - 1) % departments.length];

    const user = await db.user.upsert({
      where: { username: `user${n}` },
      update: {},
      create: { username: `user${n}`, fullName: `${department} User ${n}`, department },
    });

    const device = await db.device.upsert({
      where: { name: `NT-WS-${n}` },
      update: {},
      create: {
        name: `NT-WS-${n}`,
        os: i % 5 === 0 ? "Windows 10 22H2" : "Windows 11 24H2",
        ipAddress: `10.10.1.${i + 10}`,
        primaryUserId: user.id,
      },
    });

    await db.collectionMember.upsert({
      where: { collectionId_deviceId: { collectionId: allSystems.id, deviceId: device.id } },
      update: {},
      create: { collectionId: allSystems.id, deviceId: device.id },
    });
    await db.collectionMember.upsert({
      where: { collectionId_userId: { collectionId: allUsers.id, userId: user.id } },
      update: {},
      create: { collectionId: allUsers.id, userId: user.id },
    });
  }

  console.log(`Devices: ${await db.device.count()}, users: ${await db.user.count()}`);
}

main().finally(() => db.$disconnect());

import "dotenv/config";
import { randomUUID } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import {
  PrismaClient,
  type PriceCategory,
  type TripRole,
  type UserRole,
} from "../src/generated/prisma/client";
import { addDays, toDateOnly } from "../src/server/domain/dates";
import { priceItemKey } from "../src/server/domain/normalize";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const DEMO_DOMAIN = "@jatra.test";
const DEMO_PASSWORD = "Password123!";
const DEMO_INVITE_CODE = "SYLHET26";

const people: { key: string; name: string; email: string; role: UserRole }[] = [
  { key: "admin", name: "Admin", email: `admin${DEMO_DOMAIN}`, role: "ADMIN" },
  { key: "rahim", name: "Rahim Uddin", email: `rahim${DEMO_DOMAIN}`, role: "USER" },
  { key: "karim", name: "Karim Hossain", email: `karim${DEMO_DOMAIN}`, role: "USER" },
  { key: "nadia", name: "Nadia Islam", email: `nadia${DEMO_DOMAIN}`, role: "USER" },
];

/** Remove previous demo data only (demo users, their trips, everything cascading from them). */
async function resetDemoData() {
  const demoTrips = await db.trip.findMany({
    where: { members: { some: { role: "OWNER", user: { email: { endsWith: DEMO_DOMAIN } } } } },
    select: { id: true },
  });
  await db.trip.deleteMany({ where: { id: { in: demoTrips.map((t) => t.id) } } });
  await db.user.deleteMany({ where: { email: { endsWith: DEMO_DOMAIN } } });
}

async function createUsers() {
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const ids: Record<string, string> = {};
  for (const p of people) {
    const id = randomUUID();
    await db.user.create({
      data: {
        id,
        name: p.name,
        email: p.email,
        emailVerified: true,
        role: p.role,
        // Better Auth's email+password provider stores the hash on a "credential" account.
        accounts: {
          create: { id: randomUUID(), accountId: id, providerId: "credential", password: passwordHash },
        },
      },
    });
    ids[p.key] = id;
  }
  return ids;
}

async function main() {
  await resetDemoData();
  const u = await createUsers();

  // Trip starts two weeks from today so the demo always lies in the future.
  const startDate = addDays(toDateOnly(new Date()), 14);
  const endDate = addDays(startDate, 2);

  const memberRoles: [string, TripRole][] = [
    [u.rahim, "OWNER"],
    [u.karim, "EDITOR"],
    [u.nadia, "VIEWER"],
  ];

  const trip = await db.trip.create({
    data: {
      name: "Sylhet Getaway",
      destination: "Sylhet",
      startDate,
      endDate,
      members: { create: memberRoles.map(([userId, role]) => ({ userId, role })) },
      invites: {
        create: {
          code: DEMO_INVITE_CODE,
          role: "EDITOR",
          expiresAt: addDays(new Date(), 30),
          createdById: u.rahim,
        },
      },
    },
  });

  const items: [day: number, time: string, title: string, location: string][] = [
    [1, "09:00", "Arrive at Osmani Airport", "Sylhet"],
    [1, "11:00", "Hazrat Shah Jalal Dargah", "Dargah Gate, Sylhet"],
    [1, "15:00", "Malnichhara Tea Estate walk", "Airport Road, Sylhet"],
    [1, "20:00", "Dinner at Panshi", "Zindabazar, Sylhet"],
    [2, "08:00", "CNG to Jaflong", "Sylhet to Jaflong"],
    [2, "11:00", "Zero Point and Piyain river boat", "Jaflong, Sylhet"],
    [2, "14:00", "Lunch by the river", "Jaflong, Sylhet"],
    [2, "17:00", "Lalakhal blue water", "Jaintiapur, Sylhet"],
    [3, "09:00", "Ratargul Swamp Forest boat", "Gowainghat, Sylhet"],
    [3, "14:00", "Bisnakandi stone fields", "Companiganj, Sylhet"],
    [3, "19:00", "Night bus back to Dhaka", "Kadamtali, Sylhet"],
  ];
  const positionByDay = new Map<number, number>();
  await db.itineraryItem.createMany({
    data: items.map(([day, startTime, title, location]) => {
      const position = positionByDay.get(day) ?? 0;
      positionByDay.set(day, position + 1);
      return { tripId: trip.id, day, startTime, title, location, position };
    }),
  });

  // Expenses: two equal splits and one custom split (amounts in whole BDT).
  const everyone = [u.rahim, u.karim, u.nadia];
  await db.expense.create({
    data: {
      tripId: trip.id,
      paidById: u.rahim,
      createdById: u.rahim,
      amount: 9000,
      description: "Hotel Noorjahan Grand, 2 nights",
      splitType: "EQUAL",
      splits: { create: everyone.map((userId) => ({ userId, amount: 3000 })) },
    },
  });
  await db.expense.create({
    data: {
      tripId: trip.id,
      paidById: u.karim,
      createdById: u.karim,
      amount: 2400,
      description: "CNG reserve for Jaflong day",
      splitType: "EQUAL",
      splits: { create: everyone.map((userId) => ({ userId, amount: 800 })) },
    },
  });
  await db.expense.create({
    data: {
      tripId: trip.id,
      paidById: u.nadia,
      createdById: u.karim,
      amount: 1850,
      description: "Dinner at Panshi",
      splitType: "CUSTOM",
      splits: {
        create: [
          { userId: u.rahim, amount: 700 },
          { userId: u.karim, amount: 650 },
          { userId: u.nadia, amount: 500 },
        ],
      },
    },
  });

  // Price reports spread over the past days so nobody is near the daily limit.
  const reports: [PriceCategory, string, string, number[]][] = [
    ["TRANSPORT", "CNG Sylhet to Jaflong", "Sylhet", [1500, 1700, 1800, 1800, 2000, 2000, 2200, 2500]],
    ["ACTIVITY", "Boat ride Ratargul", "Gowainghat", [600, 700, 750, 800, 1000, 900]],
    ["LODGING", "Hotel room per night", "Sylhet", [2500, 3000, 3200, 3500, 4000, 4500]],
    ["FOOD", "Seven-layer tea", "Srimangal", [60, 70, 80, 100, 120]],
  ];
  const reporters = [u.rahim, u.karim, u.nadia, u.admin];
  let n = 0;
  await db.priceReport.createMany({
    data: reports.flatMap(([category, itemName, location, amounts]) =>
      amounts.map((amount) => {
        n += 1;
        return {
          category,
          itemName,
          location,
          itemKey: priceItemKey(itemName, location),
          amount,
          userId: reporters[n % reporters.length],
          createdAt: addDays(new Date(), -(n % 10) - 2),
        };
      }),
    ),
  });

  await db.notification.createMany({
    data: [
      {
        userId: u.rahim,
        type: "MEMBER",
        message: "Karim Hossain joined Sylhet Getaway",
        link: `/trips/${trip.id}?tab=members`,
      },
      {
        userId: u.rahim,
        type: "EXPENSE",
        message: "Nadia Islam paid ৳1,850 for Dinner at Panshi",
        link: `/trips/${trip.id}?tab=expenses`,
      },
      {
        userId: u.karim,
        type: "MEMBER",
        message: "You joined Sylhet Getaway as an editor",
        link: `/trips/${trip.id}`,
      },
    ],
  });

  console.log(
    `Seeded ${people.length} users, trip "${trip.name}" (${items.length} items, 3 expenses), ` +
      `${n} price reports. Invite code: ${DEMO_INVITE_CODE}. Password: ${DEMO_PASSWORD}`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

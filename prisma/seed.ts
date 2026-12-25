import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/prisma/client';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('ต้องกำหนด DATABASE_URL');
const prisma = new PrismaClient({ adapter: new PrismaMariaDb(url) });

const bookings = [
  { id: 1, room: 'R301', bookedBy: 'Somchai',bookingCode: 'BK-0001', startHour: 9, hours: 2 },
  { id: 2, room: 'R301', bookedBy: 'Malee',bookingCode: 'BK-0002', startHour: 13, hours: 1 },
  { id: 3, room: 'R302', bookedBy: 'Anan',bookingCode: 'BK-0003', startHour: 10, hours: 3 },
  { id: 4, room: 'R401', bookedBy: 'Somsri',bookingCode: 'BK-0004', startHour: 8, hours: 2 },
  { id: 5, room: 'R402', bookedBy: 'Prasert',bookingCode: 'BK-0005', startHour: 14, hours: 4 },
  { id: 6, room: 'R302', bookedBy: 'Malee',bookingCode: 'BK-0006', startHour: 9, hours: 1 },
  { id: 7, room: 'R401', bookedBy: 'Kanda',bookingCode: 'BK-0007', startHour: 15, hours: 2 },
  { id: 8, room: 'R402', bookedBy: 'Somchai',bookingCode: 'BK-0008', startHour: 11, hours: 2 },
  { id: 9, room: 'R301', bookedBy: 'Wichai',bookingCode: 'BK-0009', startHour: 16, hours: 2 },
  { id: 10, room: 'R302', bookedBy: 'Ploy',bookingCode: 'BK-0010', startHour: 18, hours: 2 },
];

async function main() {
  await prisma.$transaction(
    bookings.map((data) =>
      prisma.booking.upsert({
        where: { id: data.id },
        create: data,
        update: {},
      }),
    ),
  );
  console.log('ข้อมูลตั้งต้นพร้อมแล้ว', bookings.length, 'รายการ');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
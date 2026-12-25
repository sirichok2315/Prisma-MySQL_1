import { z } from 'zod';

const bookingBase = z.object({
  room: z.string().trim().min(1).max(20),
  bookingCode: z.string().trim().min(1).max(20),
  bookedBy: z.string().trim().min(1).max(100),
  startHour: z.number().int().min(8).max(20),
  hours: z.number().int().min(1).max(4),
});

// กฎข้ามฟิลด์: เวลาสิ้นสุดต้องไม่เกิน 20
const endTimeRule = (d: { startHour?: number; hours?: number }) =>
  d.startHour === undefined ||
  d.hours === undefined ||
  d.startHour + d.hours <= 20;

const endTimeMessage = {
  message: 'startHour + hours must not exceed 20',
  path: ['hours'],
};

export const createBookingSchema = bookingBase.refine(endTimeRule, endTimeMessage);

export const updateBookingSchema = bookingBase.partial().refine(endTimeRule, endTimeMessage);

export const queryBookingSchema = z.object({
  room: z.string().trim().min(1).max(20).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateBookingDto = z.infer<typeof createBookingSchema>;
export type UpdateBookingDto = z.infer<typeof updateBookingSchema>;
export type QueryBookingDto = z.infer<typeof queryBookingSchema>;
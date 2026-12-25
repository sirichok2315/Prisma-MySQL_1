import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { createBookingSchema } from './schema/bookings.schema';
import type {
  CreateBookingDto,
  UpdateBookingDto,
  QueryBookingDto,
} from './schema/bookings.schema';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  private toHttpError(error: unknown): unknown {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        return new ConflictException({
          statusCode: 409,
          message: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว',
          errors: [{ field: 'bookingCode', message: 'bookingCode นี้ถูกใช้ไปแล้ว' }],
        });
      }
      if (error.code === 'P2025') {
        return new NotFoundException('booking not found');
      }
    }
    return error;
  }

  async findAll(q: QueryBookingDto) {
    const where = q.room ? { room: q.room } : {};
    const [total, data] = await Promise.all([
      this.prisma.booking.count({ where }),
      this.prisma.booking.findMany({
        where,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        orderBy: { id: 'asc' },
      }),
    ]);
    return {
      data,
      meta: { page: q.page, limit: q.limit, total, totalPages: Math.ceil(total / q.limit) },
    };
  }

  async search(term?: string) {
    const data = await this.prisma.booking.findMany({
      where: { bookedBy: { contains: term ?? '' } },
      take: 50,
      orderBy: { id: 'asc' },
    });
    return { data, meta: { page: 1, limit: 50, total: data.length, totalPages: 1 } };
  }

  async findOne(id: number) {
    const item = await this.prisma.booking.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('booking not found');
    return item;
  }

  async create(dto: CreateBookingDto) {
    try {
      return await this.prisma.booking.create({ data: dto });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async update(id: number, dto: UpdateBookingDto) {
    const current = await this.findOne(id);
    const { id: _id, ...base } = current;

    // รวมกับข้อมูลเดิมแล้วตรวจกฎ startHour + hours <= 20 อีกรอบ
    const merged = createBookingSchema.safeParse({ ...base, ...dto });
    if (!merged.success) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'validation failed',
        errors: merged.error.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        })),
      });
    }

    try {
      return await this.prisma.booking.update({ where: { id }, data: merged.data });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async remove(id: number) {
    try {
      await this.prisma.booking.delete({ where: { id } });
    } catch (e) {
      throw this.toHttpError(e);
    }
  }
}
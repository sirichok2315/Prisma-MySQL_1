import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  CreateEquipmentDto,
  UpdateEquipmentDto,
  QueryEquipmentDto,
} from './schema/equipments.schema';

@Injectable()
export class EquipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  // แปลง Decimal เป็น number ให้รูปแบบคำตอบเหมือนเดิม
  private out(e: { pricePerDay: unknown } & Record<string, unknown>) {
    return { ...e, pricePerDay: Number(e.pricePerDay) };
  }

  // P2002 = ละเมิด unique -> 409 พร้อมชื่อเขตข้อมูลที่ชน
  private toHttpError(error: unknown): unknown {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return new ConflictException({
        statusCode: 409,
        message: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว',
        errors: [
          { field: 'assetCode', message: 'assetCode นี้ถูกใช้ไปแล้ว' },
        ],
      });
    }
    return error;
  }

  async findAll(q: QueryEquipmentDto) {
    const where = q.category ? { category: q.category } : {};
    const [total, rows] = await Promise.all([
      this.prisma.equipment.count({ where }),
      this.prisma.equipment.findMany({
        where,
        skip: (q.page - 1) * q.limit,
        take: q.limit,
        orderBy: { id: 'asc' },
      }),
    ]);
    return {
      data: rows.map((r) => this.out(r)),
      meta: {
        page: q.page,
        limit: q.limit,
        total,
        totalPages: Math.ceil(total / q.limit),
      },
    };
  }

  async search(term?: string) {
    const rows = await this.prisma.equipment.findMany({
      where: { name: { contains: term ?? '' } },
      take: 50,
      orderBy: { id: 'asc' },
    });
    return {
      data: rows.map((r) => this.out(r)),
      meta: { page: 1, limit: 50, total: rows.length, totalPages: 1 },
    };
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException('equipment not found');
    return this.out(item);
  }

  async create(dto: CreateEquipmentDto) {
    try {
      return this.out(await this.prisma.equipment.create({ data: dto }));
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async update(id: number, dto: UpdateEquipmentDto) {
    await this.findOne(id);
    try {
      return this.out(
        await this.prisma.equipment.update({ where: { id }, data: dto }),
      );
    } catch (e) {
      throw this.toHttpError(e);
    }
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.equipment.delete({ where: { id } });
  }

  // ยืมอุปกรณ์: อัปเดตแบบมีเงื่อนไข stock > 0 ในคำสั่งเดียว กันยืมเกินเมื่อมีคำขอพร้อมกัน
  async borrow(id: number) {
    await this.findOne(id); // ไม่พบ -> 404

    const result = await this.prisma.equipment.updateMany({
      where: { id, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (result.count === 0) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'ไม่สามารถยืมได้ เนื่องจากอุปกรณ์หมดสต็อก (stock เป็น 0)',
        errors: [{ field: 'stock', message: 'stock must be greater than 0' }],
      });
    }
    return this.findOne(id);
  }
}
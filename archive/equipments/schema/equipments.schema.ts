import { z } from 'zod';

export const createEquipmentSchema = z.object({
  name: z.string().trim().min(1).max(120),
  assetCode: z.string().trim().min(1).max(20),
  category: z.string().trim().min(1).max(30),
  pricePerDay: z.number().min(0),
  stock: z.number().int().min(0),
});

export const updateEquipmentSchema = createEquipmentSchema.partial();

export const queryEquipmentSchema = z.object({
  category: z.string().trim().min(1).max(30).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateEquipmentDto = z.infer<typeof createEquipmentSchema>;
export type UpdateEquipmentDto = z.infer<typeof updateEquipmentSchema>;
export type QueryEquipmentDto = z.infer<typeof queryEquipmentSchema>;
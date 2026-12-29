
import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().trim().min(3, 'Product name must be at least 3 characters').max(100),

  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(1000),

  price: z.coerce.number().positive('Price must be greater than zero').max(9999999999),

  stock: z.coerce.number().int('Stock must be an integer').min(0, 'Stock cannot be negative'),
});

export const updateProductSchema = z.object({
  name: z.string().trim().min(3).max(100).optional(),

  description: z.string().trim().min(10).max(1000).optional(),

  price: z.coerce.number().positive().max(9999999999).optional(),

  stock: z.coerce.number().int().min(0).optional(),

  isActive: z.boolean().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  {
    message: 'At least one field must be provided for update',
  },
);

export const productQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),

  limit: z.coerce.number().int().positive().max(100).default(10),

  search: z.string().trim().optional(),

  isActive: z.enum(['true', 'false']).optional().transform((value) => {
    if (value === undefined) return undefined;
    return value === 'true';
  }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;

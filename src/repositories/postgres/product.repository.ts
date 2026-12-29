
import type { Prisma } from '@prisma/client';

import { prisma } from '../../config/prisma.config.js';

import type {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from '../../validators/product.validator.js';

const mapProduct = <T extends { price: { toNumber(): number } }>(
  product: T,
) => ({
  ...product,
  price: product.price.toNumber(),
});

export class ProductRepository {
  // Create Product
  async create(data: CreateProductInput) {
    return prisma.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const product = await transaction.product.create({
          data,
        });

        await transaction.outboxEvent.create({
          data: {
            aggregateType: 'PRODUCT',
            aggregateId: product.id,
            eventType: 'PRODUCT_CREATED',
            payload: {
              id: product.id,
              name: product.name,
              description: product.description,
              price: product.price.toString(),
              stock: product.stock,
              isActive: product.isActive,
            },
          },
        });

        return mapProduct(product);
      },
    );
  }

  // Find Product By ID
  async findById(id: string) {
    const product = await prisma.product.findUnique({
      where: { id },
    });

    return product ? mapProduct(product) : null;
  }

  // Find All Products
  async findAll(query: ProductQueryInput) {
    const { page, limit, search, isActive } = query;

    const where = {
      ...(search
        ? {
            OR: [
              {
                name: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                description: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),
      ...(isActive !== undefined ? { isActive } : {}),
    };

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: {
          createdAt: 'desc',
        },
      }),

      prisma.product.count({
        where,
      }),
    ]);

    return {
      products: products.map(mapProduct),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Update Product
  async update(id: string, data: UpdateProductInput) {
    return prisma.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const product = await transaction.product.update({
          where: { id },
          data,
        });

        await transaction.outboxEvent.create({
          data: {
            aggregateType: 'PRODUCT',
            aggregateId: product.id,
            eventType: 'PRODUCT_UPDATED',
            payload: {
              id: product.id,
              name: product.name,
              description: product.description,
              price: product.price.toString(),
              stock: product.stock,
              isActive: product.isActive,
            },
          },
        });

        return mapProduct(product);
      },
    );
  }

  // Delete Product
  async delete(id: string) {
    return prisma.$transaction(
      async (transaction: Prisma.TransactionClient) => {
        const product = await transaction.product.delete({
          where: { id },
        });

        await transaction.outboxEvent.create({
          data: {
            aggregateType: 'PRODUCT',
            aggregateId: id,
            eventType: 'PRODUCT_DELETED',
            payload: { id },
          },
        });

        return mapProduct(product);
      },
    );
  }
}

export const productRepository = new ProductRepository();

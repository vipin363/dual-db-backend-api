
import { mongoProductRepository } from '../repositories/mongodb/product.repository.js';

interface ProductSyncPayload {
  id: string;
  name: string;
  description: string;
  price: string | number;
  stock: number;
  isActive: boolean;
}

export class SyncProcessor {
  async process(
    eventType: string,
    payload: unknown,
  ): Promise<void> {
    if (
      typeof payload !== 'object' ||
      payload === null ||
      Array.isArray(payload)
    ) {
      throw new Error('Invalid outbox event payload');
    }

    const data = payload as Record<string, unknown>;

    if (typeof data.id !== 'string' || !data.id) {
      throw new Error('Invalid product ID in outbox payload');
    }

    switch (eventType) {
      case 'PRODUCT_CREATED':
      case 'PRODUCT_UPDATED': {
        const product = this.validateProductPayload(data);

        await mongoProductRepository.upsert({
          productId: product.id,
          name: product.name,
          description: product.description,
          price: product.price,
          stock: product.stock,
          isActive: product.isActive,
        });

        break;
      }

      case 'PRODUCT_DELETED': {
        await mongoProductRepository.delete(data.id);
        break;
      }

      default:
        throw new Error(`Unsupported outbox event type: ${eventType}`);
    }
  }

  private validateProductPayload(
    data: Record<string, unknown>,
  ): ProductSyncPayload & { price: number } {
    const price =
      typeof data.price === 'string'
        ? Number(data.price)
        : data.price;

    if (
      typeof data.name !== 'string' ||
      typeof data.description !== 'string' ||
      typeof price !== 'number' ||
      !Number.isFinite(price) ||
      price < 0 ||
      typeof data.stock !== 'number' ||
      !Number.isInteger(data.stock) ||
      data.stock < 0 ||
      typeof data.isActive !== 'boolean'
    ) {
      throw new Error('Invalid product data in outbox payload');
    }

    return {
      id: data.id as string,
      name: data.name,
      description: data.description,
      price,
      stock: data.stock,
      isActive: data.isActive,
    };
  }
}

export const syncProcessor = new SyncProcessor();


import { ProductModel } from '../../models/mongo/product.model.js';

import type {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from '../../validators/product.validator.js';

export class MongoProductRepository {
  // Create Product
  async create(data: CreateProductInput & { productId: string }) {
    const product = await ProductModel.create({
      productId: data.productId,
      name: data.name,
      description: data.description,
      price: data.price,
      stock: data.stock,
      isActive: true,
    });

    return product.toObject();
  }

  // Find Product By ID
  async findById(productId: string) {
    return ProductModel.findOne({ productId }).lean();
  }

  // Find All Products with Pagination, Search and Filtering
  async findAll(query: ProductQueryInput) {
    const { page, limit, search, isActive } = query;

    const filter: Record<string, unknown> = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }

    if (isActive !== undefined) {
      filter.isActive = isActive;
    }

    const [products, total] = await Promise.all([
      ProductModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),

      ProductModel.countDocuments(filter),
    ]);

    return {
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Update Product
  async update(productId: string, data: UpdateProductInput) {
    return ProductModel.findOneAndUpdate(
      { productId },
      { $set: data },
      {
        returnDocument: 'after',
        runValidators: true,
      },
    ).lean();
  }

  // Delete Product
  async delete(productId: string) {
    return ProductModel.findOneAndDelete({ productId }).lean();
  }

  // Upsert Product for Database Synchronization
  async upsert(data: {
    productId: string;
    name: string;
    description: string;
    price: number;
    stock: number;
    isActive: boolean;
  }) {
    return ProductModel.findOneAndUpdate(
      { productId: data.productId },
      { $set: data },
      {
        upsert: true,
        returnDocument: 'after',
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).lean();
  }
}

export const mongoProductRepository = new MongoProductRepository();

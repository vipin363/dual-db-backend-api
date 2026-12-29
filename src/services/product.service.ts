
import { productRepository } from '../repositories/postgres/product.repository.js';

import type {
  CreateProductInput,
  UpdateProductInput,
  ProductQueryInput,
} from '../validators/product.validator.js';

class ProductNotFoundError extends Error {
  statusCode = 404;

  constructor() {
    super('Product not found');
    this.name = 'ProductNotFoundError';
  }
}

export class ProductService {
  // Create Product
  async createProduct(input: CreateProductInput) {
    return productRepository.create(input);
  }

  // Get Product By ID
  async getProductById(id: string) {
    const product = await productRepository.findById(id);

    if (!product) {
      throw new ProductNotFoundError();
    }

    return product;
  }

  // Get All Products
  async getAllProducts(query: ProductQueryInput) {
    return productRepository.findAll(query);
  }

  // Update Product
  async updateProduct(id: string, input: UpdateProductInput) {
    const existingProduct = await productRepository.findById(id);

    if (!existingProduct) {
      throw new ProductNotFoundError();
    }

    return productRepository.update(id, input);
  }

  // Delete Product
  async deleteProduct(id: string) {
    const existingProduct = await productRepository.findById(id);

    if (!existingProduct) {
      throw new ProductNotFoundError();
    }

    await productRepository.delete(id);

    return {
      message: 'Product deleted successfully',
    };
  }
}

export const productService = new ProductService();

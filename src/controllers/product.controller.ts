
import type { Request, Response, NextFunction } from 'express';

import { productService } from '../services/product.service.js';

import {
  createProductSchema,
  updateProductSchema,
  productQuerySchema,
} from '../validators/product.validator.js';

export class ProductController {
  // Extract and validate Product ID
  private getProductId(req: Request): string {
    const id = req.params.id;

    if (typeof id !== 'string' || id.trim().length === 0) {
      throw new Error('Invalid product ID');
    }

    return id;
  }

  // Create Product
  async createProduct(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const input = createProductSchema.parse(req.body);

      const product = await productService.createProduct(input);

      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get All Products
  async getAllProducts(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const query = productQuerySchema.parse(req.query);

      const result = await productService.getAllProducts(query);

      res.status(200).json({
        success: true,
        message: 'Products retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  // Get Product By ID
  async getProductById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = this.getProductId(req);

      const product = await productService.getProductById(id);

      res.status(200).json({
        success: true,
        message: 'Product retrieved successfully',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  // Update Product
  async updateProduct(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = this.getProductId(req);
      const input = updateProductSchema.parse(req.body);

      const product = await productService.updateProduct(id, input);

      res.status(200).json({
        success: true,
        message: 'Product updated successfully',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  }

  // Delete Product
  async deleteProduct(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const id = this.getProductId(req);

      const result = await productService.deleteProduct(id);

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const productController = new ProductController();


import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',

    info: {
      title: 'Dual Database Backend API',
      version: '1.0.0',
      description:
        'REST API documentation for Node.js, TypeScript, PostgreSQL and MongoDB backend.',
    },

    servers: [
      {
        url: 'http://localhost:3000/api/v1',
        description: 'Development Server',
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },

  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);

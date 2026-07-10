import swaggerJsdoc from 'swagger-jsdoc';
import path from 'node:path';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Wiki Devops API',
      version: '1.0.0',
      description: 'A simple wiki editor API',
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Development' },
    ],
    components: {
      schemas: {
        WikiPage: {
          type: 'object',
          properties: {
            _id: { type: 'string' },
            title: { type: 'string' },
            slug: { type: 'string' },
            content: { type: 'string' },
            published: { type: 'boolean' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
        AuthStatus: {
          type: 'object',
          properties: {
            authenticated: { type: 'boolean' },
          },
        },
        LoginRequest: {
          type: 'object',
          properties: {
            password: { type: 'string' },
          },
        },
        CreatePageRequest: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            content: { type: 'string' },
          },
        },
      },
    },
  },
  apis: [path.resolve(import.meta.dirname, './routes/*.ts')],
};

export const swaggerSpec = swaggerJsdoc(options);

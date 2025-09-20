// Main module
export { EntityCrudModule } from './entity-crud.module';

// Base entities
export * from './base-entities';

// Interfaces and types
export * from './interfaces';

// Services
export * from './services';

// Controllers
export * from './controllers';

// Re-export useful MikroORM types for convenience
export { FilterQuery, FindOptions, EntityManager, EntityRepository } from '@mikro-orm/core';
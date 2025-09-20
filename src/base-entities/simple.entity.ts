import { CoreEntity } from './core.entity';

/**
 * Simple entity for non-multi-tenant applications
 * Extends CoreEntity with just id, createdAt, updatedAt
 * Use this when you don't need multi-tenancy
 */
export abstract class SimpleEntity extends CoreEntity {
  // No additional fields - just inherits core functionality
}
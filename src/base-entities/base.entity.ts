import { Index, ManyToOne } from '@mikro-orm/core';
import { CoreEntity } from './core.entity';

/**
 * Base entity for multi-tenant applications
 * Adds required tenant field for tenant-aware entities
 * Most entities in a multi-tenant app should extend this
 */
export abstract class BaseEntity extends CoreEntity {
  @Index()
  @ManyToOne({
    entity: 'Tenant', // Using string reference to avoid circular deps
    updateRule: 'cascade',
    deleteRule: 'cascade', 
    nullable: false,
  })
  tenant!: any; // Using any to avoid requiring specific Tenant entity
}
import { ManyToOne } from '@mikro-orm/core';
import { CoreEntity } from './core.entity';

/**
 * Global entity for multi-tenant applications
 * Has optional tenant field - can be global or tenant-specific
 * Use for entities like templates, settings that can be shared or scoped
 */
export abstract class GlobalEntity extends CoreEntity {
  @ManyToOne({
    entity: 'Tenant', // Using string reference to avoid circular deps
    updateRule: 'cascade',
    deleteRule: 'cascade',
    nullable: true,
    default: null,
    defaultRaw: `null`,
  })
  tenant?: any; // Using any to avoid requiring specific Tenant entity
}
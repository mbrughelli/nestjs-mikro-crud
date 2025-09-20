import { PrimaryKey, Property } from '@mikro-orm/core';
import { v4 as uuid } from 'uuid';

/**
 * Core entity with basic fields that all entities should have
 * Provides: id (UUID), createdAt, updatedAt
 */
export abstract class CoreEntity {
  @PrimaryKey({
    columnType: 'uuid',
    nullable: false,
    defaultRaw: `gen_random_uuid()`,
  })
  id = uuid();

  @Property({ type: 'Date', defaultRaw: `now()` })
  createdAt = new Date();

  @Property({ onUpdate: () => new Date(), type: 'Date', defaultRaw: `now()` })
  updatedAt = new Date();
}
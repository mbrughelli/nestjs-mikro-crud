import { FilterQuery, FindOptions } from '@mikro-orm/core';

export interface EntityServiceInterface {
  findAll(
    entityName: string,
    query: FilterQuery<object>,
    populate?: string[],
    orderBy?: Record<string, any>,
    fields?: string[]
  ): Promise<{ entities: object[]; count: number }>;

  findOne(
    entityName: string,
    query: FilterQuery<object>,
    populate?: string[],
    fields?: string[]
  ): Promise<object | null>;

  findOneById(
    entityName: string,
    id: string,
    populate?: string[],
    fields?: string[]
  ): Promise<object | null>;

  create(
    entityName: string,
    data: any
  ): Promise<object>;

  update(
    entityName: string,
    id: string,
    data: any
  ): Promise<object>;

  remove(
    entityName: string,
    id: string
  ): Promise<{ id: string; success: boolean }>;
}

export interface EntityOverrideServiceInterface extends EntityServiceInterface {
  // Override services can implement custom logic for specific entities
  // They must still conform to the base interface
}

export interface TenantAwareService {
  getTenantId(): string;
  getTenantFilteredQuery(entityName: string, query: FilterQuery<object>): FilterQuery<object>;
  getEntityTenantType(entityName: string): 'tenant-aware' | 'tenant-agnostic' | 'special';
}
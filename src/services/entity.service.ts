import { FilterQuery, FindOptions, Populate } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/core';
import { Injectable, NotFoundException, BadRequestException, Inject, Optional } from '@nestjs/common';
import { BaseEntity, GlobalEntity, CoreEntity } from '../base-entities';
import { 
  EntityCrudOptions, 
  ENTITY_CRUD_OPTIONS,
  EntityServiceInterface,
  TenantAwareService 
} from '../interfaces';

// Constants for entity classification
export const TENANT_AWARE = 'tenant-aware';
export const TENANT_AGNOSTIC = 'tenant-agnostic';
export const SPECIAL = 'special';

type TenantType = typeof TENANT_AWARE | typeof TENANT_AGNOSTIC | typeof SPECIAL;

@Injectable()
export class EntityService implements EntityServiceInterface, TenantAwareService {
  private entityNameCache: Map<string, string[]>;

  constructor(
    protected readonly em: EntityManager,
    @Inject(ENTITY_CRUD_OPTIONS) protected readonly config: EntityCrudOptions,
    @Optional() @Inject('ClsService') protected readonly cls?: any // Optional CLS service
  ) {
    this.populateEntityNameCache();
  }

  private handleError(error: any, entityName: string): never {
    if (error.name === 'NotFoundError') {
      throw new NotFoundException(`${entityName} not found`);
    }
    throw new BadRequestException(error.message);
  }

  // Tenant-related methods (only used in multi-tenant mode)
  getTenantId(): string {
    if (this.config.mode !== 'multi-tenant') {
      throw new BadRequestException('Tenant operations not available in simple mode');
    }

    if (!this.cls) {
      throw new BadRequestException('ClsService not available for tenant context');
    }

    const tenantContextKey = this.config.tenantConfig?.tenantContextKey || 'tenantId';
    const tenantId = this.cls.get(tenantContextKey);
    
    if (!tenantId) {
      throw new BadRequestException('No tenant context provided');
    }
    
    return tenantId;
  }

  getTenantFilteredQuery(entityName: string, query: FilterQuery<object>): FilterQuery<object> {
    if (this.config.mode !== 'multi-tenant') {
      return query; // No tenant filtering in simple mode
    }

    const tenantId = this.getTenantId();
    const entityTenantType = this.getEntityTenantType(entityName);
    const tenantField = this.config.tenantConfig?.tenantField || 'tenant';

    switch (entityTenantType) {
      case TENANT_AWARE:
        return { ...query, [tenantField]: tenantId };
      
      case TENANT_AGNOSTIC:
        // Global entities can belong to tenant or be global (null)
        if (entityName === this.config.tenantConfig?.tenantEntity) {
          return query; // Don't filter tenant entity itself
        }
        return {
          ...query,
          $or: [{ [tenantField]: tenantId }, { [tenantField]: null }],
        };
      
      case SPECIAL:
        // Special entities handle their own tenant logic
        return query;
      
      default:
        return query;
    }
  }

  getEntityTenantType(entityName: string): TenantType {
    if (this.config.mode !== 'multi-tenant') {
      return SPECIAL; // All entities are "special" in simple mode
    }

    const tenantAwareEntities = this.entityNameCache.get(TENANT_AWARE) || [];
    const tenantAgnosticEntities = this.entityNameCache.get(TENANT_AGNOSTIC) || [];
    const specialEntities = this.config.tenantConfig?.specialEntities || [];

    if (tenantAwareEntities.includes(entityName)) {
      return TENANT_AWARE;
    } else if (tenantAgnosticEntities.includes(entityName)) {
      return TENANT_AGNOSTIC;
    } else if (specialEntities.includes(entityName)) {
      return SPECIAL;
    } else if (entityName === this.config.tenantConfig?.tenantEntity) {
      return SPECIAL;
    }

    // Default to special for unknown entities
    return SPECIAL;
  }

  async findAll(
    entityName: string,
    query: FilterQuery<object>,
    populate: string[] = [],
    orderBy?: Record<string, any>,
    fields?: string[]
  ): Promise<{ entities: object[]; count: number }> {
    try {
      const filteredQuery = this.getTenantFilteredQuery(entityName, query);
      const repository = this.em.getRepository(entityName);

      const options: FindOptions<object> = {
        orderBy,
        populate: populate as unknown as Populate<typeof repository, string>,
        fields: fields as any,
      };

      const [entities, count] = await repository.findAndCount(filteredQuery, options);
      
      return { entities: entities || [], count };
    } catch (error) {
      console.error('Error in findAll:', error);
      this.handleError(error, entityName);
    }
  }

  async findOne(
    entityName: string,
    query: FilterQuery<object>,
    populate: string[] = [],
    fields?: string[]
  ): Promise<object | null> {
    try {
      const filteredQuery = this.getTenantFilteredQuery(entityName, query);
      const repository = this.em.getRepository(entityName);
      
      const options: FindOptions<object> = {
        populate: populate as unknown as Populate<typeof repository, string>,
        fields: fields as any,
      };

      return await repository.findOneOrFail(filteredQuery, options);
    } catch (error) {
      this.handleError(error, entityName);
    }
  }

  async findOneById(
    entityName: string,
    id: string,
    populate: string[] = [],
    fields?: string[]
  ): Promise<object | null> {
    try {
      const query = { id };
      const filteredQuery = this.getTenantFilteredQuery(entityName, query);
      const repository = this.em.getRepository(entityName);
      
      const options: FindOptions<object> = {
        populate: populate as unknown as Populate<typeof repository, string>,
        fields: fields as any,
      };

      return await repository.findOneOrFail(filteredQuery, options);
    } catch (error) {
      this.handleError(error, entityName);
    }
  }

  async create(entityName: string, data: any): Promise<object> {
    try {
      const repository = this.em.getRepository(entityName);
      
      // Prepare data based on mode
      let entityData = { ...data };
      
      if (this.config.mode === 'multi-tenant') {
        const tenantField = this.config.tenantConfig?.tenantField || 'tenant';
        const entityTenantType = this.getEntityTenantType(entityName);
        
        if (entityTenantType === TENANT_AWARE) {
          // Remove any tenant field from input data (security)
          const { [tenantField]: _, ...sanitizedData } = data;
          entityData = { ...sanitizedData, [tenantField]: this.getTenantId() };
        } else if (entityTenantType === TENANT_AGNOSTIC) {
          // For global entities, allow tenant to be set or default to current tenant
          if (!entityData[tenantField]) {
            entityData[tenantField] = this.getTenantId();
          }
        }
      }

      const entity = repository.create(entityData);
      await this.em.persistAndFlush(entity);
      
      return entity;
    } catch (error) {
      this.handleError(error, entityName);
    }
  }

  async update(entityName: string, id: string, data: any): Promise<object> {
    try {
      const query = { id };
      const filteredQuery = this.getTenantFilteredQuery(entityName, query);
      const repository = this.em.getRepository(entityName);
      
      const entity = await repository.findOneOrFail(filteredQuery);
      
      // Prepare update data based on mode
      let updateData = { ...data };
      
      if (this.config.mode === 'multi-tenant') {
        const tenantField = this.config.tenantConfig?.tenantField || 'tenant';
        // Remove tenant field from update data (security - cannot change tenant)
        const { [tenantField]: _, ...sanitizedData } = data;
        updateData = sanitizedData;
      }

      this.em.assign(entity, updateData);
      await this.em.flush();
      
      return entity;
    } catch (error) {
      this.handleError(error, entityName);
    }
  }

  async remove(entityName: string, id: string): Promise<{ id: string; success: boolean }> {
    try {
      const query = { id };
      const filteredQuery = this.getTenantFilteredQuery(entityName, query);
      const repository = this.em.getRepository(entityName);
      
      const entity = await repository.findOneOrFail(filteredQuery);
      await this.em.removeAndFlush(entity);
      
      return { id, success: true };
    } catch (error) {
      this.handleError(error, entityName);
    }
  }

  private getEntityNames(filterCondition: (meta: any) => boolean): string[] {
    return Object.values(this.em.getMetadata().getAll())
      .filter((meta) => meta.class && filterCondition(meta))
      .map((meta) => meta.name);
  }

  private populateEntityNameCache() {
    if (this.config.mode === 'simple') {
      // In simple mode, all entities are treated as special
      const allEntityNames = this.getEntityNames(() => true);
      this.entityNameCache = new Map<string, string[]>();
      this.entityNameCache.set(SPECIAL, allEntityNames);
      this.entityNameCache.set(TENANT_AWARE, []);
      this.entityNameCache.set(TENANT_AGNOSTIC, []);
      return;
    }

    // Multi-tenant mode: categorize entities
    const tenantAwareEntityNames = this.getEntityNames(
      (meta) =>
        meta.class.prototype instanceof BaseEntity &&
        !(meta.class.prototype instanceof GlobalEntity)
    );

    const tenantAgnosticEntityNames = this.getEntityNames(
      (meta) => meta.class.prototype instanceof GlobalEntity
    );

    this.entityNameCache = new Map<string, string[]>();
    this.entityNameCache.set(TENANT_AWARE, tenantAwareEntityNames);
    this.entityNameCache.set(TENANT_AGNOSTIC, tenantAgnosticEntityNames);
    this.entityNameCache.set(SPECIAL, []); // Special entities defined in config
  }
}
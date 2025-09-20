import { Type } from '@nestjs/common';

export type EntityCrudMode = 'simple' | 'multi-tenant';

export type TenantResolver = 'cls' | 'header' | 'jwt' | 'custom';

export interface EntityCrudFeatures {
  softDeletes?: boolean;
  auditFields?: boolean;
  pagination?: boolean;
  filtering?: boolean;
  sorting?: boolean;
  fieldSelection?: boolean;
  populateRelations?: boolean;
}

export interface TenantConfig {
  tenantField: string;
  tenantIdResolver: TenantResolver;
  tenantEntity?: string;
  globalEntities?: string[];
  specialEntities?: string[]; // Entities with custom tenant handling
  tenantContextKey?: string; // Key to get tenant from context (default: 'tenantId')
}

export interface AuthorizationConfig {
  provider?: Type<any>; // CASL ability factory or similar
  protectedEntities?: string[];
  enableGlobalCheck?: boolean;
}

export interface SwaggerConfig {
  enabled?: boolean;
  title?: string;
  description?: string;
  version?: string;
  tags?: string[];
}

export interface GraphQLConfig {
  enabled?: boolean;
  autoSchemaFile?: boolean | string;
  playground?: boolean;
}

export interface EntityOverride {
  entity: string;
  service: Type<any>;
}

export interface EntityCrudOptions {
  mode: EntityCrudMode;
  
  // Basic configuration
  routePrefix?: string; // Default: 'entity'
  globalPrefix?: string; // Optional API prefix
  
  // Feature flags
  features?: EntityCrudFeatures;
  
  // Multi-tenant configuration (required if mode === 'multi-tenant')
  tenantConfig?: TenantConfig;
  
  // Optional integrations
  authorization?: AuthorizationConfig;
  swagger?: SwaggerConfig;
  graphql?: GraphQLConfig;
  
  // Service overrides
  overrides?: Record<string, Type<any>> | EntityOverride[];
  
  // Custom entity discovery
  entityDiscovery?: {
    scanPaths?: string[];
    excludeEntities?: string[];
    includeAbstract?: boolean;
  };
}

export interface EntityServiceFactory {
  (entityName: string): any;
}

export const ENTITY_CRUD_OPTIONS = 'ENTITY_CRUD_OPTIONS';
export const ENTITY_SERVICE_FACTORY = 'ENTITY_SERVICE_FACTORY';
import { FactoryProvider, Type } from '@nestjs/common';
import { 
  EntityCrudOptions, 
  ENTITY_CRUD_OPTIONS,
  ENTITY_SERVICE_FACTORY,
  EntityOverride 
} from '../interfaces';
import { EntityService } from './entity.service';

export function createEntityServiceFactory(
  config: EntityCrudOptions,
  defaultEntityService: EntityService,
  overrideServices: Map<string, any>
): FactoryProvider {
  return {
    provide: ENTITY_SERVICE_FACTORY,
    useFactory: () => {
      return (entityName: string) => {
        // Check if there's a specific override service for this entity
        if (overrideServices.has(entityName)) {
          return overrideServices.get(entityName);
        }
        
        // Fall back to default entity service
        return defaultEntityService;
      };
    },
    inject: [], // Dependencies will be injected via the module
  };
}

export function parseOverrides(config: EntityCrudOptions): Map<string, Type<any>> {
  const overrideMap = new Map<string, Type<any>>();
  
  if (!config.overrides) {
    return overrideMap;
  }

  // Handle both record format and array format
  if (Array.isArray(config.overrides)) {
    // Array of EntityOverride objects
    config.overrides.forEach((override: EntityOverride) => {
      overrideMap.set(override.entity, override.service);
    });
  } else {
    // Record format: { [entityName]: ServiceClass }
    Object.entries(config.overrides).forEach(([entityName, serviceClass]) => {
      overrideMap.set(entityName, serviceClass);
    });
  }

  return overrideMap;
}

// Factory provider for creating the entity service factory
export const entityServiceFactoryProvider: FactoryProvider = {
  provide: ENTITY_SERVICE_FACTORY,
  useFactory: (
    config: EntityCrudOptions,
    entityService: EntityService,
    ...overrideServices: any[]
  ) => {
    // Parse overrides from config
    const overrideMap = parseOverrides(config);
    
    // Create a map of instantiated override services
    const serviceInstances = new Map<string, any>();
    
    // If we have override services injected, map them
    if (overrideServices.length > 0) {
      let index = 0;
      overrideMap.forEach((serviceClass, entityName) => {
        if (index < overrideServices.length) {
          serviceInstances.set(entityName, overrideServices[index]);
          index++;
        }
      });
    }

    // Return the factory function
    return (entityName: string) => {
      if (serviceInstances.has(entityName)) {
        return serviceInstances.get(entityName);
      }
      return entityService;
    };
  },
  inject: [
    ENTITY_CRUD_OPTIONS,
    EntityService,
    // Override services will be dynamically injected based on config
  ],
};

// Helper to get injection tokens for override services
export function getOverrideServiceTokens(config: EntityCrudOptions): any[] {
  const overrideMap = parseOverrides(config);
  return Array.from(overrideMap.values());
}
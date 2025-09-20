import { DynamicModule, Module, Provider, Type } from '@nestjs/common';
import { RouterModule } from '@nestjs/core';
import { 
  EntityCrudOptions, 
  ENTITY_CRUD_OPTIONS,
  ENTITY_SERVICE_FACTORY 
} from './interfaces';
import { EntityController } from './controllers';
import { 
  EntityService, 
  entityServiceFactoryProvider,
  getOverrideServiceTokens,
  parseOverrides 
} from './services';

@Module({})
export class EntityCrudModule {
  static forRoot(options: EntityCrudOptions): DynamicModule {
    const providers = this.createProviders(options);
    const controllers = this.createControllers(options);
    const imports = this.createImports(options);

    return {
      module: EntityCrudModule,
      imports,
      controllers,
      providers,
      exports: [
        ENTITY_SERVICE_FACTORY,
        EntityService,
        ENTITY_CRUD_OPTIONS,
      ],
      global: false,
    };
  }

  private static createProviders(options: EntityCrudOptions): Provider[] {
    const providers: Provider[] = [
      // Configuration provider
      {
        provide: ENTITY_CRUD_OPTIONS,
        useValue: options,
      },
      
      // Base entity service
      EntityService,
    ];

    // Add override services if configured
    const overrideMap = parseOverrides(options);
    overrideMap.forEach((serviceClass, entityName) => {
      providers.push(serviceClass);
    });

    // Enhanced factory provider that handles overrides
    const enhancedFactoryProvider: Provider = {
      provide: ENTITY_SERVICE_FACTORY,
      useFactory: (
        config: EntityCrudOptions,
        entityService: EntityService,
        ...overrideServices: any[]
      ) => {
        const serviceInstances = new Map<string, any>();
        
        // Map override services to entity names
        let index = 0;
        overrideMap.forEach((serviceClass, entityName) => {
          if (index < overrideServices.length) {
            serviceInstances.set(entityName, overrideServices[index]);
            index++;
          }
        });

        // Return factory function
        return (entityName: string) => {
          return serviceInstances.get(entityName) || entityService;
        };
      },
      inject: [
        ENTITY_CRUD_OPTIONS,
        EntityService,
        ...getOverrideServiceTokens(options),
      ],
    };

    providers.push(enhancedFactoryProvider);

    return providers;
  }

  private static createControllers(options: EntityCrudOptions): Type<any>[] {
    return [EntityController];
  }

  private static createImports(options: EntityCrudOptions): any[] {
    const imports: any[] = [];

    // Add routing configuration
    const routePrefix = options.routePrefix || 'entity';
    if (routePrefix && routePrefix !== '') {
      imports.push(
        RouterModule.register([
          {
            path: routePrefix,
            module: EntityCrudModule,
          },
        ])
      );
    }

    return imports;
  }

  static forRootAsync(options: {
    imports?: any[];
    useFactory?: (...args: any[]) => Promise<EntityCrudOptions> | EntityCrudOptions;
    inject?: any[];
  }): DynamicModule {
    return {
      module: EntityCrudModule,
      imports: options.imports || [],
      providers: [
        {
          provide: ENTITY_CRUD_OPTIONS,
          useFactory: options.useFactory,
          inject: options.inject || [],
        },
        EntityService,
        entityServiceFactoryProvider,
      ],
      controllers: [EntityController],
      exports: [
        ENTITY_SERVICE_FACTORY,
        EntityService,
        ENTITY_CRUD_OPTIONS,
      ],
    };
  }
}
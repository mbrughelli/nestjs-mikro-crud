# nestjs-mikro-crud

A flexible NestJS + MikroORM package for creating instant CRUD APIs with optional multi-tenancy support.

## 🚀 Features

- **Instant CRUD API** - Get full REST endpoints for all your entities
- **Optional Multi-tenancy** - Choose between simple mode or full multi-tenant support
- **Type-safe** - Full TypeScript support with MikroORM integration
- **Flexible Configuration** - Extensive customization options
- **Service Overrides** - Custom logic for specific entities
- **CLI Tool** - Interactive project setup and code generation
- **Authorization Ready** - Optional CASL integration
- **Production Tested** - Extracted from real-world applications

## 📦 Installation

```bash
npm install nestjs-mikro-crud @mikro-orm/core @mikro-orm/nestjs @mikro-orm/postgresql
```

For multi-tenant projects, also install:
```bash
npm install nestjs-cls
```

## 🏃 Quick Start

### CLI Setup (Recommended)

```bash
npx nestjs-mikro-crud init
```

The CLI will guide you through:
- Choosing between simple or multi-tenant mode
- Configuring features and integrations
- Generating example entities
- Setting up your project structure

### Manual Setup

#### Simple Mode (No Multi-tenancy)

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { EntityCrudModule } from 'nestjs-mikro-crud';

@Module({
  imports: [
    EntityCrudModule.forRoot({
      mode: 'simple',
      routePrefix: 'api/entity',
      features: {
        pagination: true,
        filtering: true,
        sorting: true,
      },
    }),
  ],
})
export class AppModule {}
```

```typescript
// entities/user.entity.ts
import { Entity, Property } from '@mikro-orm/core';
import { SimpleEntity } from 'nestjs-mikro-crud';

@Entity()
export class User extends SimpleEntity {
  @Property()
  name!: string;

  @Property({ unique: true })
  email!: string;
}
```

#### Multi-tenant Mode

```typescript
// app.module.ts
import { Module } from '@nestjs/common';
import { EntityCrudModule } from 'nestjs-mikro-crud';
import { ClsModule } from 'nestjs-cls';

@Module({
  imports: [
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    EntityCrudModule.forRoot({
      mode: 'multi-tenant',
      routePrefix: 'api/entity',
      tenantConfig: {
        tenantField: 'tenant',
        tenantIdResolver: 'cls',
        tenantEntity: 'Tenant',
      },
      features: {
        pagination: true,
        filtering: true,
        sorting: true,
      },
    }),
  ],
})
export class AppModule {}
```

```typescript
// entities/user.entity.ts
import { Entity, Property } from '@mikro-orm/core';
import { BaseEntity } from 'nestjs-mikro-crud';

@Entity()
export class User extends BaseEntity {
  @Property()
  name!: string;

  @Property({ unique: true })
  email!: string;
}
```

## 🎯 Usage

Once configured, you automatically get these endpoints for all entities:

```
GET    /api/entity/User              # List all users
GET    /api/entity/User/single       # Get single user with query
GET    /api/entity/User/:id          # Get user by ID
POST   /api/entity/User              # Create user
PATCH  /api/entity/User/:id          # Update user
DELETE /api/entity/User/:id          # Delete user
```

### Query Parameters

```typescript
// List with filtering
GET /api/entity/User?where={"isActive":true}&populate=["profile"]

// Pagination
GET /api/entity/User?limit=10&offset=20

// Sorting
GET /api/entity/User?orderBy={"createdAt":"desc"}

// Field selection
GET /api/entity/User?fields=["id","name","email"]
```

## 🔧 Configuration Options

### EntityCrudOptions

```typescript
interface EntityCrudOptions {
  mode: 'simple' | 'multi-tenant';
  routePrefix?: string;
  
  features?: {
    softDeletes?: boolean;
    auditFields?: boolean;
    pagination?: boolean;
    filtering?: boolean;
    sorting?: boolean;
    fieldSelection?: boolean;
  };
  
  tenantConfig?: {
    tenantField: string;
    tenantIdResolver: 'cls' | 'header' | 'jwt' | 'custom';
    tenantEntity?: string;
    globalEntities?: string[];
  };
  
  authorization?: {
    provider?: Type<any>;
    protectedEntities?: string[];
  };
  
  overrides?: Record<string, Type<any>>;
}
```

## 🏗️ Base Entity Classes

### CoreEntity
Basic entity with id, createdAt, updatedAt:

```typescript
import { CoreEntity } from 'nestjs-mikro-crud';

@Entity()
export class MyEntity extends CoreEntity {
  // Your fields here
}
```

### SimpleEntity
For non-multi-tenant apps (extends CoreEntity):

```typescript
import { SimpleEntity } from 'nestjs-mikro-crud';

@Entity()
export class Product extends SimpleEntity {
  @Property()
  name!: string;
}
```

### BaseEntity
For tenant-aware entities (adds required tenant field):

```typescript
import { BaseEntity } from 'nestjs-mikro-crud';

@Entity()
export class Order extends BaseEntity {
  @Property()
  orderNumber!: string;
}
```

### GlobalEntity
For entities that can be global or tenant-specific:

```typescript
import { GlobalEntity } from 'nestjs-mikro-crud';

@Entity()
export class Template extends GlobalEntity {
  @Property()
  name!: string;
}
```

## 🎨 Service Overrides

Create custom logic for specific entities:

```typescript
// services/user.service.ts
import { Injectable } from '@nestjs/common';
import { EntityService } from 'nestjs-mikro-crud';

@Injectable()
export class UserService extends EntityService {
  async create(entityName: string, data: any) {
    // Hash password before saving
    if (data.password) {
      data.password = await this.hashPassword(data.password);
    }
    return super.create(entityName, data);
  }
  
  private async hashPassword(password: string): Promise<string> {
    // Your password hashing logic
    return password;
  }
}
```

```typescript
// app.module.ts
EntityCrudModule.forRoot({
  mode: 'simple',
  overrides: {
    'User': UserService,
  },
})
```

## 🔒 Authorization Integration

### CASL Integration

```typescript
// Install CASL
npm install @casl/ability

// auth/casl-ability.factory.ts
import { AbilityBuilder, PureAbility } from '@casl/ability';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CaslAbilityFactory {
  createForUser(user: any) {
    const { can, cannot, build } = new AbilityBuilder(PureAbility);
    
    can('read', 'User');
    can('create', 'User');
    
    if (user.role === 'admin') {
      can('manage', 'all');
    }
    
    return build();
  }
}

// app.module.ts
EntityCrudModule.forRoot({
  mode: 'simple',
  authorization: {
    provider: CaslAbilityFactory,
    protectedEntities: ['User', 'Admin'],
  },
})
```

## 🛠️ CLI Commands

### Initialize Project
```bash
npx nestjs-mikro-crud init
npx nestjs-mikro-crud init --name my-api --multi-tenant
```

### Generate Code
```bash
# Generate entity
npx nestjs-mikro-crud generate entity Product

# Generate custom service
npx nestjs-mikro-crud generate service User

# Generate module
npx nestjs-mikro-crud generate module Orders
```

## 🌐 Multi-tenant Setup

### Tenant Context

The package uses `nestjs-cls` for tenant context:

```typescript
// Middleware to set tenant context
import { Injectable, NestMiddleware } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(private cls: ClsService) {}
  
  use(req: any, res: any, next: () => void) {
    // Extract tenant from JWT, header, domain, etc.
    const tenantId = this.extractTenantId(req);
    this.cls.set('tenantId', tenantId);
    next();
  }
  
  private extractTenantId(req: any): string {
    // Your tenant extraction logic
    return req.headers['x-tenant-id'] || 'default';
  }
}
```

### Entity Types in Multi-tenant Mode

1. **Tenant-aware** (BaseEntity): Always filtered by current tenant
2. **Global** (GlobalEntity): Can be global or tenant-specific
3. **Special**: Custom tenant handling (like Tenant entity itself)

## 🧪 Testing

```typescript
// test/entity-crud.e2e-spec.ts
import { Test } from '@nestjs/testing';
import { EntityCrudModule } from 'nestjs-mikro-crud';

describe('EntityCrud (e2e)', () => {
  let app: INestApplication;
  
  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [
        EntityCrudModule.forRoot({
          mode: 'simple',
          routePrefix: 'test/entity',
        }),
      ],
    }).compile();
    
    app = moduleFixture.createNestApplication();
    await app.init();
  });
  
  it('/test/entity/User (GET)', () => {
    return request(app.getHttpServer())
      .get('/test/entity/User')
      .expect(200);
  });
});
```

## 📚 Examples

### E-commerce API
```bash
npx nestjs-mikro-crud init --name ecommerce-api --multi-tenant
cd ecommerce-api
npx nestjs-mikro-crud generate entity Product
npx nestjs-mikro-crud generate entity Order
npx nestjs-mikro-crud generate entity Customer
```

### Simple Blog API
```bash
npx nestjs-mikro-crud init --name blog-api --simple
cd blog-api
npx nestjs-mikro-crud generate entity Post
npx nestjs-mikro-crud generate entity Comment
npx nestjs-mikro-crud generate entity Author
```

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

This package was extracted from real-world production usage in multi-tenant SaaS applications. Special thanks to the NestJS and MikroORM communities for their excellent frameworks.
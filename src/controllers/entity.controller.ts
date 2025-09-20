import { FilterQuery } from '@mikro-orm/core';
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseArrayPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { 
  EntityCrudOptions, 
  ENTITY_CRUD_OPTIONS,
  ENTITY_SERVICE_FACTORY,
  EntityServiceFactory 
} from '../interfaces';

// Decorators for query parsing
export function WhereQuery() {
  return function (target: any, propertyKey: string, parameterIndex: number) {
    // Custom decorator to parse where query - implementation would be in a separate decorator file
  };
}

export function PopulateQuery() {
  return function (target: any, propertyKey: string, parameterIndex: number) {
    // Custom decorator to parse populate query
  };
}

export function UUIDParam() {
  return Param();
}

@Controller()
export class EntityController {
  constructor(
    @Inject(ENTITY_SERVICE_FACTORY)
    private readonly entityServiceFactory: EntityServiceFactory,
    @Inject(ENTITY_CRUD_OPTIONS) 
    private readonly config: EntityCrudOptions
  ) {}

  private getRoutePrefix(): string {
    return this.config.routePrefix || 'entity';
  }

  @Get(':entity')
  async findAll(
    @Param('entity') entityName: string,
    @Query('where') whereQuery?: string,
    @Query('populate', new ParseArrayPipe({ optional: true })) populate: string[] = [],
    @Query('fields', new ParseArrayPipe({ optional: true })) fields?: string[],
    @Query('orderBy') orderByQuery?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number
  ) {
    const entityService = this.entityServiceFactory(entityName);
    
    // Parse where query
    let query: FilterQuery<object> = {};
    if (whereQuery) {
      try {
        query = JSON.parse(whereQuery);
      } catch (error) {
        throw new BadRequestException('Invalid where query format');
      }
    }

    // Parse orderBy query
    let orderBy: Record<string, any> | undefined;
    if (orderByQuery) {
      try {
        orderBy = JSON.parse(orderByQuery);
      } catch (error) {
        throw new BadRequestException('Invalid orderBy query format');
      }
    }

    // Apply pagination if configured
    if (this.config.features?.pagination && (limit || offset)) {
      if (limit) query.$limit = Number(limit);
      if (offset) query.$offset = Number(offset);
    }

    return entityService.findAll(entityName, query, populate, orderBy, fields);
  }

  @Get(':entity/single')
  async findOne(
    @Param('entity') entityName: string,
    @Query('where') whereQuery?: string,
    @Query('populate', new ParseArrayPipe({ optional: true })) populate: string[] = [],
    @Query('fields', new ParseArrayPipe({ optional: true })) fields?: string[]
  ) {
    const entityService = this.entityServiceFactory(entityName);
    
    let query: FilterQuery<object> = {};
    if (whereQuery) {
      try {
        query = JSON.parse(whereQuery);
      } catch (error) {
        throw new BadRequestException('Invalid where query format');
      }
    }

    return entityService.findOne(entityName, query, populate, fields);
  }

  @Get(':entity/:id')
  async findOneById(
    @Param('entity') entityName: string,
    @UUIDParam() id: string,
    @Query('populate', new ParseArrayPipe({ optional: true })) populate: string[] = [],
    @Query('fields', new ParseArrayPipe({ optional: true })) fields?: string[]
  ) {
    const entityService = this.entityServiceFactory(entityName);
    return entityService.findOneById(entityName, id, populate, fields);
  }

  @Post(':entity')
  async create(
    @Param('entity') entityName: string, 
    @Body() body: any
  ) {
    const entityService = this.entityServiceFactory(entityName);
    return entityService.create(entityName, body);
  }

  @Patch(':entity/:id')
  async update(
    @Param('entity') entityName: string, 
    @UUIDParam() id: string, 
    @Body() body: any
  ) {
    const entityService = this.entityServiceFactory(entityName);
    return entityService.update(entityName, id, body);
  }

  @Delete(':entity/:id')
  async remove(
    @Param('entity') entityName: string, 
    @UUIDParam() id: string
  ) {
    const entityService = this.entityServiceFactory(entityName);
    return entityService.remove(entityName, id);
  }
}
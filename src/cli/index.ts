#!/usr/bin/env node

import { Command } from 'commander';
import { initCommand } from './commands/init';
import { generateCommand } from './commands/generate';

const program = new Command();

program
  .name('nestjs-mikro-crud')
  .description('CLI tool for NestJS MikroORM CRUD package')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize a new project with nestjs-mikro-crud')
  .option('-n, --name <name>', 'project name')
  .option('-d, --directory <directory>', 'target directory')
  .option('--simple', 'use simple mode (no multi-tenancy)')
  .option('--multi-tenant', 'use multi-tenant mode')
  .option('--skip-install', 'skip npm install')
  .action(initCommand);

program
  .command('generate')
  .alias('g')
  .description('Generate additional files')
  .argument('<schematic>', 'what to generate (entity, service, module)')
  .argument('<name>', 'name of the item to generate')
  .option('--mode <mode>', 'generation mode (simple|multi-tenant)')
  .action(generateCommand);

program.parse();
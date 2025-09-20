import * as fs from 'fs-extra';
import * as path from 'path';
import * as inquirer from 'inquirer';
import { generateFromTemplate } from '../utils/template-generator';

interface GenerateOptions {
  mode?: 'simple' | 'multi-tenant';
}

export async function generateCommand(
  schematic: string, 
  name: string, 
  options: GenerateOptions
) {
  console.log(`🎯 Generating ${schematic}: ${name}\n`);

  switch (schematic) {
    case 'entity':
      await generateEntity(name, options);
      break;
    case 'service':
      await generateService(name, options);
      break;
    case 'module':
      await generateModule(name, options);
      break;
    default:
      console.error(`❌ Unknown schematic: ${schematic}`);
      console.log('Available schematics: entity, service, module');
      process.exit(1);
  }
}

async function generateEntity(name: string, options: GenerateOptions) {
  // Auto-detect mode if not provided
  let mode = options.mode;
  if (!mode) {
    mode = await detectProjectMode();
  }

  const entityName = capitalize(name);
  const fileName = `${name.toLowerCase()}.entity.ts`;
  const entityPath = path.join(process.cwd(), 'src/entities', fileName);

  // Check if entity already exists
  if (await fs.pathExists(entityPath)) {
    const answers = await inquirer.prompt([{
      type: 'confirm',
      name: 'overwrite',
      message: `Entity ${entityName} already exists. Overwrite?`,
      default: false,
    }]);

    if (!answers.overwrite) {
      console.log('❌ Generation cancelled');
      return;
    }
  }

  // Gather entity details
  const entityDetails = await inquirer.prompt([
    {
      type: 'input',
      name: 'description',
      message: 'Entity description:',
      default: `${entityName} entity`,
    },
    {
      type: 'input',
      name: 'tableName',
      message: 'Database table name:',
      default: name.toLowerCase(),
    },
    {
      type: 'checkbox',
      name: 'fields',
      message: 'Select basic fields to include:',
      choices: [
        { name: 'name (string)', value: 'name:string' },
        { name: 'description (string)', value: 'description:string' },
        { name: 'email (string)', value: 'email:string' },
        { name: 'isActive (boolean)', value: 'isActive:boolean' },
        { name: 'count (number)', value: 'count:number' },
      ],
    },
  ]);

  const templateContext = {
    entityName,
    tableName: entityDetails.tableName,
    description: entityDetails.description,
    fields: parseFields(entityDetails.fields),
    baseClass: mode === 'multi-tenant' ? 'BaseEntity' : 'SimpleEntity',
    mode,
  };

  await generateFromTemplate(
    path.join(__dirname, '../../../templates/generators/entity.ts.hbs'),
    entityPath,
    templateContext
  );

  console.log(`✅ Entity ${entityName} generated at: ${entityPath}`);
  
  // Update entity index
  await updateEntityIndex();
}

async function generateService(name: string, options: GenerateOptions) {
  const serviceName = `${capitalize(name)}Service`;
  const fileName = `${name.toLowerCase()}.service.ts`;
  const servicePath = path.join(process.cwd(), 'src/services', fileName);

  await fs.ensureDir(path.dirname(servicePath));

  const templateContext = {
    serviceName,
    entityName: capitalize(name),
    name: name.toLowerCase(),
  };

  await generateFromTemplate(
    path.join(__dirname, '../../../templates/generators/service.ts.hbs'),
    servicePath,
    templateContext
  );

  console.log(`✅ Service ${serviceName} generated at: ${servicePath}`);
  console.log('\n📝 Don\'t forget to:');
  console.log('   1. Register the service in your module');
  console.log('   2. Add it to your entity overrides configuration');
}

async function generateModule(name: string, options: GenerateOptions) {
  const moduleName = `${capitalize(name)}Module`;
  const fileName = `${name.toLowerCase()}.module.ts`;
  const modulePath = path.join(process.cwd(), 'src/modules', fileName);

  await fs.ensureDir(path.dirname(modulePath));

  const templateContext = {
    moduleName,
    name: name.toLowerCase(),
  };

  await generateFromTemplate(
    path.join(__dirname, '../../../templates/generators/module.ts.hbs'),
    modulePath,
    templateContext
  );

  console.log(`✅ Module ${moduleName} generated at: ${modulePath}`);
  console.log('\n📝 Don\'t forget to import this module in your AppModule');
}

async function detectProjectMode(): Promise<'simple' | 'multi-tenant'> {
  // Look for indicators of multi-tenant setup
  const appModulePath = path.join(process.cwd(), 'src/app.module.ts');
  
  if (await fs.pathExists(appModulePath)) {
    const content = await fs.readFile(appModulePath, 'utf-8');
    if (content.includes('multi-tenant') || content.includes('BaseEntity')) {
      return 'multi-tenant';
    }
  }

  // Default to simple
  return 'simple';
}

async function updateEntityIndex() {
  const entitiesDir = path.join(process.cwd(), 'src/entities');
  const indexPath = path.join(entitiesDir, 'index.ts');

  if (!await fs.pathExists(entitiesDir)) {
    return;
  }

  const entityFiles = await fs.readdir(entitiesDir);
  const entityExports = entityFiles
    .filter(file => file.endsWith('.entity.ts'))
    .map(file => {
      const basename = path.basename(file, '.entity.ts');
      return `export * from './${basename}.entity';`;
    });

  await fs.writeFile(indexPath, entityExports.join('\n') + '\n');
  console.log(`📝 Updated entity index: ${indexPath}`);
}

function parseFields(fieldStrings: string[]): any[] {
  return fieldStrings.map(fieldString => {
    const [name, type] = fieldString.split(':');
    return { name, type };
  });
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}
import * as fs from 'fs-extra';
import * as path from 'path';
import * as inquirer from 'inquirer';
import { generateFromTemplate } from '../utils/template-generator';

interface InitOptions {
  name?: string;
  directory?: string;
  simple?: boolean;
  multiTenant?: boolean;
  skipInstall?: boolean;
}

export async function initCommand(options: InitOptions) {
  console.log('🚀 Initializing nestjs-mikro-crud project...\n');

  // Gather project information
  const answers = await inquirer.prompt([
    {
      type: 'input',
      name: 'projectName',
      message: 'Project name:',
      default: options.name || 'my-crud-api',
      when: !options.name,
    },
    {
      type: 'list',
      name: 'mode',
      message: 'Select mode:',
      choices: [
        { name: 'Simple (no multi-tenancy)', value: 'simple' },
        { name: 'Multi-tenant', value: 'multi-tenant' },
      ],
      default: 'simple',
      when: !options.simple && !options.multiTenant,
    },
    {
      type: 'confirm',
      name: 'enableAuth',
      message: 'Enable CASL authorization?',
      default: false,
    },
    {
      type: 'confirm',
      name: 'enableSwagger',
      message: 'Enable Swagger documentation?',
      default: true,
    },
    {
      type: 'confirm',
      name: 'generateExamples',
      message: 'Generate example entities?',
      default: true,
    },
    {
      type: 'input',
      name: 'routePrefix',
      message: 'API route prefix:',
      default: 'api/entity',
    },
    {
      type: 'checkbox',
      name: 'features',
      message: 'Select additional features:',
      choices: [
        { name: 'Soft deletes', value: 'softDeletes' },
        { name: 'Audit fields (createdBy/updatedBy)', value: 'auditFields' },
        { name: 'Pagination support', value: 'pagination', checked: true },
        { name: 'Advanced filtering', value: 'filtering', checked: true },
        { name: 'Sorting support', value: 'sorting', checked: true },
        { name: 'Field selection', value: 'fieldSelection', checked: true },
      ],
    },
  ]);

  // Determine mode
  const mode = options.simple 
    ? 'simple' 
    : options.multiTenant 
    ? 'multi-tenant' 
    : answers.mode;

  const projectName = options.name || answers.projectName;
  const targetDir = options.directory || projectName;

  console.log(`\n📁 Creating project in: ${targetDir}`);
  console.log(`🔧 Mode: ${mode}`);
  console.log(`✨ Features: ${answers.features.join(', ')}\n`);

  // Create project directory
  await fs.ensureDir(targetDir);

  // Generate project files
  const templateContext = {
    projectName,
    mode,
    enableAuth: answers.enableAuth,
    enableSwagger: answers.enableSwagger,
    generateExamples: answers.generateExamples,
    routePrefix: answers.routePrefix,
    features: answers.features,
  };

  await generateProjectStructure(targetDir, templateContext);

  console.log('✅ Project generated successfully!');
  console.log('\n📖 Next steps:');
  console.log(`   cd ${targetDir}`);
  
  if (!options.skipInstall) {
    console.log('   npm install');
  }
  
  console.log('   npm run start:dev');
  console.log(`\n🌐 Your API will be available at: http://localhost:3000/${answers.routePrefix}`);
}

async function generateProjectStructure(targetDir: string, context: any) {
  const templatesDir = path.join(__dirname, '../../../templates');
  
  // Base files
  await generateFromTemplate(
    path.join(templatesDir, 'package.json.hbs'),
    path.join(targetDir, 'package.json'),
    context
  );

  await generateFromTemplate(
    path.join(templatesDir, 'tsconfig.json.hbs'),
    path.join(targetDir, 'tsconfig.json'),
    context
  );

  await generateFromTemplate(
    path.join(templatesDir, 'app.module.ts.hbs'),
    path.join(targetDir, 'src/app.module.ts'),
    context
  );

  await generateFromTemplate(
    path.join(templatesDir, 'main.ts.hbs'),
    path.join(targetDir, 'src/main.ts'),
    context
  );

  // Mode-specific files
  if (context.mode === 'multi-tenant') {
    await generateMultiTenantFiles(targetDir, context);
  } else {
    await generateSimpleFiles(targetDir, context);
  }

  // Example entities if requested
  if (context.generateExamples) {
    await generateExampleEntities(targetDir, context);
  }

  // Additional configuration files
  await generateConfigFiles(targetDir, context);
}

async function generateMultiTenantFiles(targetDir: string, context: any) {
  const templatesDir = path.join(__dirname, '../../../templates/multi-tenant');
  
  await generateFromTemplate(
    path.join(templatesDir, 'tenant.entity.ts.hbs'),
    path.join(targetDir, 'src/entities/tenant.entity.ts'),
    context
  );

  await generateFromTemplate(
    path.join(templatesDir, 'mikro-orm.config.ts.hbs'),
    path.join(targetDir, 'src/mikro-orm.config.ts'),
    context
  );
}

async function generateSimpleFiles(targetDir: string, context: any) {
  const templatesDir = path.join(__dirname, '../../../templates/simple');
  
  await generateFromTemplate(
    path.join(templatesDir, 'mikro-orm.config.ts.hbs'),
    path.join(targetDir, 'src/mikro-orm.config.ts'),
    context
  );
}

async function generateExampleEntities(targetDir: string, context: any) {
  const templatesDir = path.join(__dirname, '../../../templates/entities');
  const entityBaseClass = context.mode === 'multi-tenant' ? 'BaseEntity' : 'SimpleEntity';

  await generateFromTemplate(
    path.join(templatesDir, 'user.entity.ts.hbs'),
    path.join(targetDir, 'src/entities/user.entity.ts'),
    { ...context, entityBaseClass }
  );

  await generateFromTemplate(
    path.join(templatesDir, 'product.entity.ts.hbs'),
    path.join(targetDir, 'src/entities/product.entity.ts'),
    { ...context, entityBaseClass }
  );
}

async function generateConfigFiles(targetDir: string, context: any) {
  // Generate README
  await generateFromTemplate(
    path.join(__dirname, '../../../templates/README.md.hbs'),
    path.join(targetDir, 'README.md'),
    context
  );

  // Generate .gitignore
  await fs.copy(
    path.join(__dirname, '../../../templates/.gitignore'),
    path.join(targetDir, '.gitignore')
  );

  // Generate environment files
  await generateFromTemplate(
    path.join(__dirname, '../../../templates/.env.example.hbs'),
    path.join(targetDir, '.env.example'),
    context
  );
}
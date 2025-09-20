import * as fs from 'fs-extra';
import * as path from 'path';
import * as Handlebars from 'handlebars';

// Register common Handlebars helpers
Handlebars.registerHelper('capitalize', function(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
});

Handlebars.registerHelper('lowercase', function(str: string) {
  return str.toLowerCase();
});

Handlebars.registerHelper('camelCase', function(str: string) {
  return str.replace(/[-_](.)/g, (_, char) => char.toUpperCase());
});

Handlebars.registerHelper('kebabCase', function(str: string) {
  return str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
});

Handlebars.registerHelper('eq', function(a: any, b: any) {
  return a === b;
});

Handlebars.registerHelper('includes', function(array: any[], value: any) {
  return array && array.includes(value);
});

Handlebars.registerHelper('json', function(context: any) {
  return JSON.stringify(context, null, 2);
});

export async function generateFromTemplate(
  templatePath: string,
  outputPath: string,
  context: any
): Promise<void> {
  try {
    // Ensure template exists
    if (!await fs.pathExists(templatePath)) {
      throw new Error(`Template not found: ${templatePath}`);
    }

    // Read template file
    const templateContent = await fs.readFile(templatePath, 'utf-8');
    
    // Compile template
    const template = Handlebars.compile(templateContent);
    
    // Generate output
    const output = template(context);
    
    // Ensure output directory exists
    await fs.ensureDir(path.dirname(outputPath));
    
    // Write output file
    await fs.writeFile(outputPath, output);
    
  } catch (error) {
    console.error(`Error generating from template: ${error.message}`);
    throw error;
  }
}

export async function generateFromTemplateString(
  templateString: string,
  context: any
): Promise<string> {
  const template = Handlebars.compile(templateString);
  return template(context);
}

export async function copyTemplate(
  sourcePath: string,
  targetPath: string,
  context?: any
): Promise<void> {
  if (context) {
    await generateFromTemplate(sourcePath, targetPath, context);
  } else {
    await fs.copy(sourcePath, targetPath);
  }
}
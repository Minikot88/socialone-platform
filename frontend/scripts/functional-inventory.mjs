#!/usr/bin/env node
// Static inventory of Vue routes, components, and template controls. It does not
// prove runtime reachability or behavior; use it to drive focused verification.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { parse as parseSfc } from 'vue/compiler-sfc';
import { createRequire } from 'node:module';
const requireFromSfc = createRequire(import.meta.resolve('vue/compiler-sfc'));
const { parse: parseTemplate } = requireFromSfc('@vue/compiler-dom');

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, '..');
const sourceRoot = path.join(frontendRoot, 'app');
const outputPath = path.resolve(frontendRoot, '..', 'reports/private/functional-1212/inventory.json');
const toRepoPath = (abs) => path.relative(path.resolve(frontendRoot, '..'), abs).split(path.sep).join('/');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : (entry.isFile() && entry.name.endsWith('.vue') ? [full] : []);
  });
}

const vueFiles = walk(sourceRoot).sort();
const fileInfo = new Map();
for (const file of vueFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const { descriptor, errors } = parseSfc(source, { filename: file });
  const imports = [];
  if (descriptor.scriptSetup?.content) {
    const script = ts.createSourceFile(file, descriptor.scriptSetup.content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    for (const statement of script.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const spec = statement.moduleSpecifier.text;
      if (!spec.startsWith('.')) continue;
      const base = path.resolve(path.dirname(file), spec);
      const resolved = [base, `${base}.vue`, path.join(base, 'index.vue'), `${base}.ts`, `${base}.tsx`].find((candidate) => fs.existsSync(candidate));
      if (resolved && resolved.endsWith('.vue')) imports.push(resolved);
    }
  }
  fileInfo.set(file, { source, descriptor, errors, imports });
}

const routeFile = path.join(frontendRoot, 'legacy/application.ts');
const routeSource = fs.readFileSync(routeFile, 'utf8');
const routeTs = ts.createSourceFile(routeFile, routeSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const importMap = new Map();
for (const statement of routeTs.statements) {
  if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
  const spec = statement.moduleSpecifier.text;
  const clause = statement.importClause;
  if (!clause || !spec.startsWith('.')) continue;
  const base = path.resolve(path.dirname(routeFile), spec);
  const resolved = [base, `${base}.vue`, path.join(base, 'index.vue')].find((candidate) => fs.existsSync(candidate));
  if (resolved && clause.name) importMap.set(clause.name.text, resolved);
  if (resolved && clause.namedBindings && ts.isNamedImports(clause.namedBindings)) {
    for (const item of clause.namedBindings.elements) importMap.set(item.name.text, resolved);
  }
}
const lazyComponentMap = new Map();
function collectLazyComponents(node) {
  if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
    const initializer = node.initializer;
    const body = ts.isArrowFunction(initializer) ? initializer.body : initializer;
    if (ts.isCallExpression(body) && body.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const mod = body.arguments[0] && literal(body.arguments[0]);
      if (mod) {
        const candidate = path.resolve(path.dirname(routeFile), mod);
        const resolved = [candidate, `${candidate}.vue`, path.join(candidate, 'index.vue')].find((p) => fs.existsSync(p));
        if (resolved) lazyComponentMap.set(node.name.text, resolved);
      }
    }
  }
  ts.forEachChild(node, collectLazyComponents);
}
collectLazyComponents(routeTs);
const routeRows = [];
function literal(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;
}
function routeArray(node, parentPath = '', inheritedName = '') {
  if (!node || !ts.isArrayLiteralExpression(node)) return;
  for (const item of node.elements) {
    if (!ts.isObjectLiteralExpression(item)) continue;
    const fields = new Map(item.properties.filter(ts.isPropertyAssignment).map((property) => [
      property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? property.name.text : '', property.initializer,
    ]));
    const pathExpression = fields.get('path');
    const rawPath = literal(pathExpression) ?? (pathExpression ? '/:locale(<computed from locales>)?' : '');
    const fullPath = rawPath.startsWith('/') ? rawPath : [parentPath.replace(/\/$/, ''), rawPath].filter(Boolean).join('/') || '/';
    const name = literal(fields.get('name')) ?? inheritedName;
    const componentExpr = fields.get('component');
    let component = null;
    if (componentExpr && ts.isIdentifier(componentExpr)) component = importMap.get(componentExpr.text) ?? lazyComponentMap.get(componentExpr.text) ?? null;
    if (componentExpr && ts.isArrowFunction(componentExpr) && ts.isCallExpression(componentExpr.body) && componentExpr.body.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const mod = componentExpr.body.arguments[0] && literal(componentExpr.body.arguments[0]);
      if (mod) {
        const candidate = path.resolve(path.dirname(routeFile), mod);
        component = [candidate, `${candidate}.vue`, path.join(candidate, 'index.vue')].find((p) => fs.existsSync(p)) ?? null;
      }
    }
    if (rawPath || componentExpr) routeRows.push({ path: fullPath, name: name || null, component: component ? toRepoPath(component) : null, file: toRepoPath(routeFile), line: routeTs.getLineAndCharacterOfPosition(item.getStart(routeTs)).line + 1, ...(componentExpr && !component ? { componentKind: 'inline or non-SFC component' } : {}) });
    if (fields.has('children')) routeArray(fields.get('children'), fullPath, name);
  }
}
function findRoutes(node) {
  if (ts.isPropertyAssignment(node) && node.name.getText(routeTs) === 'routes') routeArray(node.initializer);
  ts.forEachChild(node, findRoutes);
}
findRoutes(routeTs);
const businessPagesPath = path.join(sourceRoot, 'business-pages.json');
if (fs.existsSync(businessPagesPath)) {
  const businessPages = JSON.parse(fs.readFileSync(businessPagesPath, 'utf8'));
  const pageComponent = path.join(sourceRoot, 'features/support/pages/BusinessPages.vue');
  for (const page of ['policies', ...Object.keys(businessPages)]) {
    routeRows.push({ path: `/:locale(<computed from locales>)?/${page}`, name: null, component: toRepoPath(pageComponent), file: toRepoPath(routeFile), line: null, generatedFrom: 'business-pages.json static keys' });
  }
}

const interactiveTags = new Set(['a', 'area', 'button', 'details', 'input', 'label', 'select', 'summary', 'textarea', 'form', 'router-link', 'nuxt-link']);
const interactiveComponents = /(?:button|link|trigger|close|switch|checkbox|radio|select|option|menuitem|tab|accordion|dropdown|popover|tooltip|combobox|slider|toggle|input|form)$/i;
function attrValue(node) {
  if (!node) return null;
  if (node.type === 6) return node.value?.content ?? '';
  if (node.type === 7) return node.exp?.content ?? node.arg?.content ?? null;
  return null;
}
function inspectTemplate(file, info, routePaths) {
  const template = info.descriptor.template;
  if (!template) return [];
  let ast;
  try { ast = parseTemplate(template.content, { comments: false }); }
  catch (error) { throw new Error("Failed to parse " + toRepoPath(file), { cause: error }); }
  const controls = [];
  function visit(node, parentAction = null) {
    let childAction = parentAction;
    if (node.type === 1) {
      const attrs = node.props ?? [];
      const events = attrs.filter((attr) => attr.type === 7 && attr.name === 'on');
      const staticAttr = (name) => attrs.find((attr) => attr.type === 6 && attr.name === name)?.value?.content ?? null;
      const boundAttr = (name) => attrs.find((attr) => attr.type === 7 && attr.name === 'bind' && attr.arg?.content === name)?.exp?.content ?? null;
      const directHandlers = events.map((event) => `${event.arg?.content ?? 'event'}:${event.exp?.content?.trim() || '(no expression)'}`);
      const model = attrs.find(attr => attr.type === 7 && attr.name === 'model');
      if (model) directHandlers.push('model:' + attrValue(model));
      if (node.tag === 'form') childAction = directHandlers.find(handler => handler.startsWith('submit:')) ?? 'form';
      if (/^Dialog(Trigger|Close)$/.test(node.tag)) childAction = node.tag;
      if (node.tag === 'button' && !directHandlers.length && parentAction &&
          (staticAttr('type') !== 'button' || parentAction.startsWith('Dialog'))) directHandlers.push(parentAction);
      const isControl = interactiveTags.has(node.tag.toLowerCase()) || (node.tagType === 1 && interactiveComponents.test(node.tag)) || events.length > 0 || staticAttr('role')?.match(/^(button|link|checkbox|radio|switch|tab|menuitem|option|combobox|slider)$/);
      if (isControl) {
        const target = staticAttr('href') ?? staticAttr('to') ?? staticAttr('action') ?? boundAttr('href') ?? boundAttr('to') ?? boundAttr('action');
        const type = node.tag.toLowerCase() === 'form' ? 'form' : node.tag.toLowerCase() === 'input' ? `input:${staticAttr('type') ?? 'text'}` : node.tag.toLowerCase();
        controls.push({ file: toRepoPath(file), line: template.loc.start.line + node.loc.start.line - 1, column: node.loc.start.column, type, handler: directHandlers.length ? directHandlers.join('; ') : null, target, route: routePaths, component: path.basename(file, '.vue'), source: 'vue-template-static' });
      }
    }
    for (const child of node.children ?? []) visit(child, childAction);
    if (node.branches) for (const branch of node.branches) visit(branch, childAction);
  }
  for (const child of ast.children ?? []) visit(child);
  return controls;
}

const routesByComponent = new Map();
for (const route of routeRows) {
  if (!route.component) continue;
  const abs = path.resolve(path.join(frontendRoot, '..'), route.component);
  if (!routesByComponent.has(abs)) routesByComponent.set(abs, new Set());
  routesByComponent.get(abs).add(route.path);
  const seen = new Set();
  const queue = [abs, path.join(sourceRoot, 'components/layout/StorefrontShell.vue')];
  while (queue.length) {
    const current = queue.shift();
    if (seen.has(current)) continue;
    seen.add(current);
    const info = fileInfo.get(current);
    if (!info) continue;
    if (!routesByComponent.has(current)) routesByComponent.set(current, new Set());
    routesByComponent.get(current).add(route.path);
    queue.push(...info.imports);
  }
}
const components = vueFiles.map((file) => ({ file: toRepoPath(file), component: path.basename(file, '.vue'), routeRefs: [...(routesByComponent.get(file) ?? [])].sort(), imports: fileInfo.get(file).imports.map(toRepoPath), parseErrors: fileInfo.get(file).errors.length }));
const controls = vueFiles.flatMap((file) => inspectTemplate(file, fileInfo.get(file), [...(routesByComponent.get(file) ?? [])].sort()));
const result = { schemaVersion: 1, generatedAt: new Date().toISOString(), scope: 'All Vue SFC files under frontend/app; static AST inventory, not runtime behavior evidence', routeSource: toRepoPath(routeFile), routeCount: routeRows.length, componentCount: components.length, controlCount: controls.length, routes: routeRows, components, controls };
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ output: toRepoPath(outputPath), routes: routeRows.length, components: components.length, controls: controls.length }));

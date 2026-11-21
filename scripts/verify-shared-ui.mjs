import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const errors = [];

function reportError(message) {
  errors.push(message);
  console.error(`ERROR: ${message}`);
}

function walkFiles(dir, extensions, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.github') {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, extensions, results);
    } else if (extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results;
}

function getPackageRootName(specifier) {
  if (specifier.startsWith('@')) {
    const parts = specifier.split('/');
    return parts.length >= 2 ? `${parts[0]}/${parts[1]}` : specifier;
  }
  return specifier.split('/')[0];
}

// 1. Verify core files & dependency allowlist
const pkgPath = path.join(ROOT_DIR, 'package.json');
if (!fs.existsSync(pkgPath)) {
  reportError('Missing package.json in shared-ui root');
}
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const allowedPackages = new Set(Object.keys(pkg.peerDependencies || {}));

for (const requiredFile of ['index.ts', 'AGENT_RULES.md', 'styles/theme.css']) {
  if (!fs.existsSync(path.join(ROOT_DIR, requiredFile))) {
    reportError(`Missing required file: ${requiredFile}`);
  }
}

// 2. Scan TypeScript/TSX sources for escaping imports, banned dependencies, and Tauri invoke
const tsFiles = walkFiles(ROOT_DIR, ['.ts', '.tsx']);
const importRegex = /(?:from|import)\s+['"]([^'"]+)['"]/g;
const invokeRegex = /\binvoke\s*(?:<[^>]+>)?\s*\(/;

for (const filePath of tsFiles) {
  const relPath = path.relative(ROOT_DIR, filePath);
  const isTestFile = relPath.endsWith('.test.ts') || relPath.endsWith('.test.tsx');
  const content = fs.readFileSync(filePath, 'utf8');

  if (!isTestFile) {
    if (invokeRegex.test(content)) {
      reportError(`${relPath}: disallowed Tauri invoke(...) call found in shared-ui`);
    }
    if (
      content.includes('@tauri-apps/api/core') ||
      /__TAURI_INTERNALS__\s*(?:\?\.|\.)\s*invoke/.test(content)
    ) {
      reportError(`${relPath}: disallowed Tauri core/internals invoke reference found in shared-ui`);
    }
  }

  let match;
  importRegex.lastIndex = 0;
  while ((match = importRegex.exec(content)) !== null) {
    const specifier = match[1];
    if (specifier.startsWith('.')) {
      const resolved = path.resolve(path.dirname(filePath), specifier);
      if (!resolved.startsWith(ROOT_DIR + path.sep) && resolved !== ROOT_DIR) {
        reportError(`${relPath}: relative import escapes shared-ui (${specifier})`);
      }
      continue;
    }

    if (specifier.startsWith('node:') && isTestFile) {
      continue;
    }

    const pkgName = getPackageRootName(specifier);
    if (!allowedPackages.has(pkgName)) {
      reportError(
        `${relPath}: package "${specifier}" is not in package.json peerDependencies allowlist`
      );
    }
  }
}

// 3. Verify 4-locale parity and interpolation placeholders
function extractKeyPaths(obj, prefix = '') {
  const map = new Map();
  for (const [key, value] of Object.entries(obj)) {
    const currentPath = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedVal] of extractKeyPaths(value, currentPath)) {
        map.set(nestedKey, nestedVal);
      }
    } else {
      map.set(currentPath, String(value));
    }
  }
  return map;
}

function extractParams(text) {
  const matches = text.match(/\{\{([^}]+)\}\}/g) || [];
  return new Set(matches.map((m) => m.slice(2, -2).trim()));
}

const localesDir = path.join(ROOT_DIR, 'locales');
const sourceLocale = 'en';
const targetLocales = ['pl', 'de', 'ar'];

const sourceJsonPath = path.join(localesDir, `${sourceLocale}.json`);
if (!fs.existsSync(sourceJsonPath)) {
  reportError(`Missing source locale: locales/${sourceLocale}.json`);
} else {
  const sourceKeys = extractKeyPaths(JSON.parse(fs.readFileSync(sourceJsonPath, 'utf8')));
  for (const targetLocale of targetLocales) {
    const targetPath = path.join(localesDir, `${targetLocale}.json`);
    if (!fs.existsSync(targetPath)) {
      reportError(`Missing target locale: locales/${targetLocale}.json`);
      continue;
    }
    const targetKeys = extractKeyPaths(JSON.parse(fs.readFileSync(targetPath, 'utf8')));

    for (const [sourcePath, sourceVal] of sourceKeys.entries()) {
      const isPluralSource = sourcePath.endsWith('_one') || sourcePath.endsWith('_other');
      if (isPluralSource) {
        const basePath = sourcePath.replace(/_(one|other)$/, '');
        const hasAnyPlural = Array.from(targetKeys.keys()).some((k) =>
          k.startsWith(`${basePath}_`)
        );
        if (!hasAnyPlural) {
          reportError(`locales/${targetLocale}.json: missing plural key for "${sourcePath}"`);
        }
        continue;
      }

      if (!targetKeys.has(sourcePath)) {
        reportError(`locales/${targetLocale}.json: missing key "${sourcePath}"`);
        continue;
      }

      const targetVal = targetKeys.get(sourcePath) || '';
      const sourceParams = extractParams(sourceVal);
      const targetParams = extractParams(targetVal);
      for (const param of sourceParams) {
        if (!targetParams.has(param)) {
          reportError(
            `locales/${targetLocale}.json: key "${sourcePath}" missing placeholder {{${param}}}`
          );
        }
      }
    }
  }
}

// 4. Verify version.ts matches package.json (no runtime package.json HTTP fetches in browser bundles)
const versionFilePath = path.join(ROOT_DIR, 'version.ts');
if (!fs.existsSync(versionFilePath)) {
  reportError('Missing version.ts in shared-ui root');
} else {
  const versionSrc = fs.readFileSync(versionFilePath, 'utf8');
  const verMatch = versionSrc.match(/SHARED_UI_VERSION\s*=\s*['"]([^'"]+)['"]/);
  if (!verMatch || verMatch[1] !== pkg.version) {
    reportError(
      `version.ts SHARED_UI_VERSION (${verMatch?.[1] ?? 'missing'}) does not match package.json version (${pkg.version})`
    );
  }
  if (pkg.license) {
    const licMatch = versionSrc.match(/license:\s*['"]([^'"]+)['"]/);
    if (!licMatch || licMatch[1] !== pkg.license) {
      reportError(
        `version.ts license (${licMatch?.[1] ?? 'missing'}) does not match package.json license (${pkg.license})`
      );
    }
  }
}

if (errors.length > 0) {
  console.error(`\nshared-ui verification FAILED (${errors.length} error(s)).`);
  process.exit(1);
}

console.log(
  `shared-ui verification passed (${tsFiles.length} TS/TSX files checked, ${allowedPackages.size} allowed peer packages, 4 locales synchronized).`
);

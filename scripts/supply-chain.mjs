// Read-only supply-chain scanner for Visiglot pull requests and main branch.
//
// Designed for .github/workflows/supply-chain.yml:
//   - On pull requests, ALWAYS runs the base branch's copy against raw git objects
//     (`--diff <base>...<head>`). Never checks out or executes pull request code.
//   - On push/schedule/local runs, `--all` scans tracked text files in a git ref (default HEAD).
//
// Usage:
//   node scripts/supply-chain.mjs --diff <base>...<head>
//   node scripts/supply-chain.mjs --all [--ref HEAD]

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const BIDI_CONTROL_RE = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/;
const LONG_SPACE_HIDE_RE = /(?: {100,}|\t{25,})\S/;
const BINARY_EXT_RE =
  /\.(?:png|jpe?g|webp|gif|bmp|ico|icns|woff2?|ttf|otf|eot|mp3|wav|ogg|m4a|flac|mp4|webm|mov|zip|gz|tar|7z|rar|pdf|dll|exe|msi|so|dylib|lib|pdb|bin|onnx|gguf|wasm|dat)$/i;
const LONG_LINE_EXEMPT_RE =
  /(?:^|\/)(?:package-lock\.json|Cargo\.lock|bun\.lockb?)$|\.(?:min\.js|min\.css|svg|snap|patch)$/i;
const SECURITY_SCANNER_EXEMPT_RE = /^scripts\/(?:comment-guard|supply-chain)(?:\.test)?\.mjs$/i;

const DOWNLOAD_EXEC_PATTERNS = [
  /\b(?:curl|wget)\b[^\n|]{0,200}\|\s*(?:sudo\s+)?(?:sh|bash|zsh|ash|dash|python3?|node|pwsh|powershell)\b/i,
  /\b(?:iwr|irm|Invoke-WebRequest|Invoke-RestMethod)\b[^\n|]{0,200}\|\s*(?:iex|Invoke-Expression)\b/i,
  /\bFromBase64String\s*\(/i,
  /\b(?:powershell|pwsh)(?:\.exe)?\b[^\n]{0,160}\s-(?:enc|encodedcommand)\s+/i,
  /\bmshta(?:\.exe)?\s+(?:https?:|javascript:|vbscript:)/i,
  /\brundll32(?:\.exe)?\s+(?:javascript:|\\|https?:)/i,
];

const WORKFLOW_INJECTION_EXPR_RE =
  /\$\{\{\s*github\.event\.(?:pull_request\.(?:title|body|head\.ref|head\.label)|issue\.(?:title|body)|comment\.body|review\.body|discussion\.(?:title|body)|head_commit\.message|commits\[)/i;
const WORKFLOW_PR_TARGET_RE = /^\s*pull_request_target\s*:/m;
const WORKFLOW_HEAD_CHECKOUT_RE =
  /^\s*ref\s*:\s*['"]?\$\{\{\s*(?:github\.event\.pull_request\.head\.(?:sha|ref)|github\.head_ref)/im;

const LIFECYCLE_SCRIPT_KEYS = new Set([
  'preinstall',
  'install',
  'postinstall',
  'prepare',
  'prepublish',
  'prepublishOnly',
]);

function normalizePath(filePath) {
  return String(filePath ?? '').replace(/\\/g, '/');
}

export function isBinaryBuffer(buf) {
  const sample = buf.subarray(0, 8192);
  return sample.includes(0);
}

export function isProbablyBinaryPath(filePath) {
  return BINARY_EXT_RE.test(normalizePath(filePath));
}

function scanWorkflowFile(file, content) {
  const findings = [];
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const hasPrTarget = WORKFLOW_PR_TARGET_RE.test(content);

  if (hasPrTarget && WORKFLOW_HEAD_CHECKOUT_RE.test(content)) {
    const idx = lines.findIndex((line) => WORKFLOW_HEAD_CHECKOUT_RE.test(line));
    findings.push({
      rule: 'workflow-pwn-request',
      file,
      line: idx >= 0 ? idx + 1 : 1,
      message: 'pull_request_target workflow checks out untrusted pull request head ref.',
    });
  }

  let runIndent = null;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const indent = line.length - line.trimStart().length;
    if (runIndent !== null) {
      if (indent > runIndent) {
        if (WORKFLOW_INJECTION_EXPR_RE.test(line)) {
          findings.push({
            rule: 'workflow-script-injection',
            file,
            line: i + 1,
            message: 'Untrusted github.event text interpolated directly inside a shell run: block; pass via env: instead.',
          });
        }
        continue;
      }
      runIndent = null;
    }

    const runMatch = /^(\s*)(?:-\s+)?run\s*:\s*(.*)$/.exec(line);
    if (runMatch) {
      const rest = runMatch[2].trim();
      if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-' || rest === '') {
        runIndent = runMatch[1].length + (line.includes('- run:') ? 2 : 0);
      } else if (WORKFLOW_INJECTION_EXPR_RE.test(rest)) {
        findings.push({
          rule: 'workflow-script-injection',
          file,
          line: i + 1,
          message: 'Untrusted github.event text interpolated directly inside a shell run: command; pass via env: instead.',
        });
      }
    }
  }

  return findings;
}

function scanPackageJson(file, content) {
  const findings = [];
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    return findings;
  }
  const scripts = parsed?.scripts;
  if (!scripts || typeof scripts !== 'object') return findings;

  for (const key of Object.keys(scripts)) {
    if (!LIFECYCLE_SCRIPT_KEYS.has(key)) continue;
    const cmd = String(scripts[key] ?? '');
    for (const pattern of DOWNLOAD_EXEC_PATTERNS) {
      if (pattern.test(cmd)) {
        findings.push({
          rule: 'suspicious-install-script',
          file,
          line: 1,
          message: `package.json lifecycle script "${key}" matches a download-and-execute or encoded payload pattern.`,
        });
        break;
      }
    }
  }
  return findings;
}

function scanTasksJson(file, content) {
  if (/"runOn"\s*:\s*"folderOpen"/i.test(content)) {
    const lineIdx = content
      .replace(/\r\n/g, '\n')
      .split('\n')
      .findIndex((line) => /"runOn"\s*:\s*"folderOpen"/i.test(line));
    return [
      {
        rule: 'editor-autorun-task',
        file,
        line: lineIdx >= 0 ? lineIdx + 1 : 1,
        message: 'VS Code task configures automatic execution on folderOpen.',
      },
    ];
  }
  return [];
}

function scanAddedLinesForExec(file, lines) {
  if (SECURITY_SCANNER_EXEMPT_RE.test(file)) return [];
  const isScriptOrBuild =
    /(?:^|\/)build\.rs$/i.test(file) ||
    /\.(?:sh|bash|zsh|ps1|bat|cmd|mjs|cjs|js|ts|py|yml|yaml)$/i.test(file);
  if (!isScriptOrBuild) return [];

  const findings = [];
  for (const entry of lines) {
    const trimmed = entry.text.trim();
    if (!trimmed) continue;
    for (const pattern of DOWNLOAD_EXEC_PATTERNS) {
      if (pattern.test(entry.text)) {
        findings.push({
          rule: 'suspicious-download-exec',
          file,
          line: entry.line,
          message: 'Line matches a download-and-execute, encoded PowerShell, or LOLBin payload pattern.',
        });
        break;
      }
    }
  }
  return findings;
}

export function scanFileContent(filePath, content, { addedLines = null } = {}) {
  const file = normalizePath(filePath);
  const text = String(content ?? '').replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const findings = [];

  const lineEntries =
    addedLines !== null ? addedLines : lines.map((lineText, idx) => ({ line: idx + 1, text: lineText }));

  for (const entry of lineEntries) {
    if (BIDI_CONTROL_RE.test(entry.text)) {
      findings.push({
        rule: 'bidi-control',
        file,
        line: entry.line,
        message: 'Contains an invisible Unicode bidirectional control character (Trojan Source risk).',
      });
    }
    if (!LONG_LINE_EXEMPT_RE.test(file) && LONG_SPACE_HIDE_RE.test(entry.text)) {
      findings.push({
        rule: 'hidden-long-line',
        file,
        line: entry.line,
        message: 'Contains code or text hidden after a long run of spaces/tabs.',
      });
    }
  }

  if (/^\.github\/workflows\/[^/]+\.ya?ml$/i.test(file)) {
    findings.push(...scanWorkflowFile(file, text));
  }

  if (path.posix.basename(file).toLowerCase() === 'package.json') {
    findings.push(...scanPackageJson(file, text));
  }

  if (file.toLowerCase() === '.vscode/tasks.json' || file.toLowerCase().endsWith('/.vscode/tasks.json')) {
    findings.push(...scanTasksJson(file, text));
  }

  if (addedLines !== null) {
    findings.push(...scanAddedLinesForExec(file, addedLines));
  } else if (/(?:^|\/)build\.rs$/i.test(file) || /^\.github\/workflows\/[^/]+\.ya?ml$/i.test(file)) {
    findings.push(...scanAddedLinesForExec(file, lineEntries));
  }

  return findings;
}

export function parseUnifiedDiffAddedLines(diffText) {
  const byFile = new Map();
  let currentFile = null;
  let newLine = 0;

  for (const rawLine of String(diffText ?? '').replace(/\r\n/g, '\n').split('\n')) {
    if (rawLine.startsWith('diff --git ')) {
      currentFile = null;
      continue;
    }
    if (rawLine.startsWith('+++ ')) {
      const target = rawLine.slice(4).trim();
      if (target === '/dev/null') {
        currentFile = null;
      } else {
        currentFile = target.startsWith('b/') ? target.slice(2) : target;
        if (!byFile.has(currentFile)) byFile.set(currentFile, []);
      }
      continue;
    }
    if (rawLine.startsWith('@@ ')) {
      const m = /\+(\d+)(?:,\d+)?\s+@@/.exec(rawLine);
      if (m) newLine = Number(m[1]);
      continue;
    }
    if (!currentFile) continue;
    if (rawLine.startsWith('+') && !rawLine.startsWith('+++')) {
      byFile.get(currentFile).push({ line: newLine, text: rawLine.slice(1) });
      newLine += 1;
    } else if (rawLine.startsWith(' ')) {
      newLine += 1;
    }
  }

  return byFile;
}

function git(args, { encoding = 'utf8', input = undefined, maxBuffer = 256 * 1024 * 1024 } = {}) {
  const opts = {
    input,
    maxBuffer,
    stdio: [input !== undefined ? 'pipe' : 'ignore', 'pipe', 'pipe'],
  };
  if (encoding !== null && encoding !== undefined && encoding !== 'buffer') {
    opts.encoding = encoding;
  }
  return execFileSync('git', args, opts);
}

export function batchReadBlobs(ref, files) {
  const result = new Map();
  if (files.length === 0) return result;
  const query = files.map((file) => `${ref}:${file}\n`).join('');
  const raw = git(['cat-file', '--batch'], { encoding: 'buffer', input: query });
  let offset = 0;

  for (const file of files) {
    const nl = raw.indexOf(0x0a, offset);
    if (nl === -1) break;
    const header = raw.subarray(offset, nl).toString('utf8');
    offset = nl + 1;
    if (header.endsWith(' missing')) continue;
    const parts = header.split(' ');
    const size = Number(parts[2]);
    if (!Number.isFinite(size) || size < 0) continue;
    const body = raw.subarray(offset, offset + size);
    offset += size + 1;
    if (parts[1] !== 'blob' || isBinaryBuffer(body)) continue;
    result.set(file, body.toString('utf8'));
  }

  return result;
}

function scanDiffRange(spec) {
  const parts = spec.split('...');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    throw new Error(`Expected --diff <base>...<head>, got "${spec}"`);
  }
  const headRef = parts[1];
  const diffText = git(['diff', '--no-ext-diff', '--no-color', '-U0', spec]);
  const addedByFile = parseUnifiedDiffAddedLines(diffText);
  const candidateFiles = [...addedByFile.keys()].filter((file) => !isProbablyBinaryPath(file));
  const blobs = batchReadBlobs(headRef, candidateFiles);
  const findings = [];

  for (const file of candidateFiles) {
    const content = blobs.get(file);
    if (content === undefined) continue;
    findings.push(...scanFileContent(file, content, { addedLines: addedByFile.get(file) }));
  }

  return { scanned: addedByFile.size, findings };
}

function scanAllTracked(ref) {
  const files = git(['ls-tree', '-r', '-z', '--name-only', ref])
    .split('\0')
    .filter((file) => file && !isProbablyBinaryPath(file));
  const blobs = batchReadBlobs(ref, files);
  const findings = [];

  for (const [file, content] of blobs.entries()) {
    findings.push(...scanFileContent(file, content));
  }

  return { scanned: blobs.size, findings };
}

function parseArgs(argv) {
  let diff = null;
  let all = false;
  let ref = 'HEAD';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--diff') {
      diff = argv[i + 1] ?? '';
      i += 1;
    } else if (arg === '--all') {
      all = true;
    } else if (arg === '--ref') {
      ref = argv[i + 1] ?? 'HEAD';
      i += 1;
    }
  }
  return { diff, all, ref };
}

function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (!opts.diff && !opts.all) {
    console.error('Usage: node scripts/supply-chain.mjs --diff <base>...<head> | --all [--ref HEAD]');
    return 1;
  }

  const result = opts.diff ? scanDiffRange(opts.diff) : scanAllTracked(opts.ref);
  if (result.findings.length > 0) {
    for (const f of result.findings) {
      console.error(`::error file=${f.file},line=${f.line}::[${f.rule}] ${f.message}`);
    }
    console.error(`Supply-chain scan FAILED (${result.findings.length} finding(s) across ${result.scanned} file(s)).`);
    return 1;
  }

  console.log(`Supply-chain scan passed (${result.scanned} file(s), 0 findings).`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}

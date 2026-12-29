import fs from 'node:fs';

const files = process.argv.slice(2);

function addAwait(source) {
  return source.replace(/(?<![\w.$])(await\s+)?(one|many|run|exec|tx|audit|notify|applySchema|seedIfNeeded|ensureDemoExtras|ensureSampleData|ensureAdminPortalData|touchLogin)\s*\(/g, (match, already, name) => {
    if (already) return match;
    return `await ${name}(`;
  });
}

function makeAsyncFunctions(source) {
  let next = source;
  next = next.replace(/(export\s+)?function\s+([A-Za-z0-9_]+)\s*\(/g, (match, exp, name, offset) => {
    const start = next.indexOf('{', offset);
    if (start < 0) return match;
    let depth = 0;
    for (let i = start; i < next.length; i += 1) {
      if (next[i] === '{') depth += 1;
      if (next[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          const body = next.slice(start, i + 1);
          if (/\bawait\b/.test(body) && !match.includes('async ')) {
            return `${exp || ''}async function ${name}(`;
          }
          break;
        }
      }
    }
    return match;
  });
  next = next.replace(/(async\s+)?\(([^)]*)\)\s*=>\s*\{/g, (match, already, args, offset) => {
    if (already) return match;
    const start = next.indexOf('{', offset);
    let depth = 0;
    for (let i = start; i < next.length; i += 1) {
      if (next[i] === '{') depth += 1;
      if (next[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          const body = next.slice(start, i + 1);
          if (/\bawait\b/.test(body)) return `async (${args}) => {`;
          break;
        }
      }
    }
    return match;
  });
  return next;
}

for (const file of files) {
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/db\.exec\(/g, 'exec(');
  source = source.replace(/import \{([^}]+)\} from '\.\/db\.js';/, (match, names) => {
    const set = new Set(names.split(',').map((part) => part.trim()).filter(Boolean));
    set.add('exec');
    return `import { ${[...set].join(', ')} } from './db.js';`;
  });
  source = addAwait(source);
  for (let i = 0; i < 6; i += 1) source = makeAsyncFunctions(source);
  source = source.replace(/\.forEach\(\s*async\s*\(/g, '.forEach((');
  fs.writeFileSync(file, source);
  console.log('converted', file);
}

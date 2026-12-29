import fs from 'node:fs';

const files = process.argv.slice(2);

function wrapAwaitCalls(source) {
  const names = ['one', 'many'];
  let out = '';
  let i = 0;
  while (i < source.length) {
    let matched = false;
    for (const name of names) {
      const token = `await ${name}(`;
      if (source.startsWith(token, i) && (i === 0 || !/[\w.$]/.test(source[i - 1]))) {
        let depth = 0;
        let j = i + token.length - 1;
        for (; j < source.length; j += 1) {
          if (source[j] === '(') depth += 1;
          if (source[j] === ')') {
            depth -= 1;
            if (depth === 0) break;
          }
        }
        const call = source.slice(i, j + 1);
        if (source.startsWith('?.', j + 1) || source.startsWith('.', j + 1)) {
          out += `(${call})`;
        } else {
          out += call;
        }
        i = j + 1;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += source[i];
      i += 1;
    }
  }
  return out;
}

function makeHandlersAsync(source) {
  return source.replace(/\(([^)]*)\)\s*=>\s*\{/g, (match, args, offset) => {
    if (match.startsWith('async')) return match;
    const start = source.indexOf('{', offset);
    let depth = 0;
    for (let i = start; i < source.length; i += 1) {
      if (source[i] === '{') depth += 1;
      if (source[i] === '}') {
        depth -= 1;
        if (depth === 0) {
          if (/\bawait\b/.test(source.slice(start, i + 1))) return `async (${args}) => {`;
          break;
        }
      }
    }
    return match;
  });
}

for (const file of files) {
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/app\.(get|post|put|patch|delete)async/g, 'app.$1');
  source = source.replace(/(?:async\s+)+/g, 'async ');
  source = source.replace(/export function await /g, 'export async function ');
  source = source.replace(/(?<![\w.])function await /g, 'async function ');
  source = wrapAwaitCalls(source);
  source = makeHandlersAsync(source);
  fs.writeFileSync(file, source);
  console.log('fixed', file);
}

import fs from 'node:fs';

function blockEnd(source, start) {
  let depth = 0;
  for (let i = start; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return source.length - 1;
}

function makeAwaitingArrowsAsync(source) {
  let out = '';
  let i = 0;
  while (i < source.length) {
    const arrow = source.indexOf('=>', i);
    if (arrow < 0) {
      out += source.slice(i);
      break;
    }
    const brace = source.indexOf('{', arrow);
    const sameLine = brace >= 0 && !source.slice(arrow + 2, brace).includes('\n') && source.slice(arrow + 2, brace).trim() === '';
    if (!sameLine) {
      out += source.slice(i, arrow + 2);
      i = arrow + 2;
      continue;
    }
    let start = arrow;
    while (start > 0 && source[start - 1] !== '\n' && source[start - 1] !== ';' && source[start - 1] !== '{' && source[start - 1] !== '(' && source[start - 1] !== ',') {
      start -= 1;
    }
    // walk back to the opening paren of the arrow args
    let p = arrow - 1;
    while (p >= 0 && /\s/.test(source[p])) p -= 1;
    if (source[p] !== ')') {
      out += source.slice(i, arrow + 2);
      i = arrow + 2;
      continue;
    }
    let depth = 0;
    let open = p;
    for (; open >= 0; open -= 1) {
      if (source[open] === ')') depth += 1;
      if (source[open] === '(') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    const prefix = source.slice(Math.max(0, open - 6), open);
    const already = /async\s*$/.test(prefix);
    const end = blockEnd(source, brace);
    const body = source.slice(brace, end + 1);
    out += source.slice(i, open);
    if (!already && /\bawait\b/.test(body)) out += 'async ';
    out += source.slice(open, end + 1);
    i = end + 1;
  }
  return out;
}

for (const file of process.argv.slice(2)) {
  let source = fs.readFileSync(file, 'utf8');
  source = source.replace(/app\.(get|post|put|patch|delete)\s+async\s*\(/g, 'app.$1(');
  source = source.replace(/forEachasync\s+async\s*\(/g, 'forEach(');
  source = source.replace(/forEachasync\s*\(/g, 'forEach(');
  source = makeAwaitingArrowsAsync(source);
  fs.writeFileSync(file, source);
  console.log('repaired', file);
}

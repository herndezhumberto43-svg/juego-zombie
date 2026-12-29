const acorn = require('acorn'), walk = require('acorn-walk'), fs = require('fs'), path = require('path');
const dir = process.argv[2], out = new Map();
const add = (s, f) => { s = s.replace(/\s+/g, ' ').trim(); if (!s) return; if (!out.has(s)) out.set(s, new Set()); out.get(s).add(f); };
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(dir, f), 'utf8');
  let ast; try { ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'module' }); } catch (e) { console.error(f, e.message); continue; }
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string') add(n.value, f);
    if (n.type === 'TemplateLiteral') add(n.quasis.map(q => q.value.cooked).join('{}'), f);
  });
}
fs.writeFileSync('raw.json', JSON.stringify([...out].map(([s, fs]) => [s, [...fs].join(',')]), null, 0));
console.log(out.size);

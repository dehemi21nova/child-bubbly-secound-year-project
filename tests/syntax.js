const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

let count = 0;
function check(source, filename) {
  new vm.Script(source, {filename});
  count++;
}
for (const dir of ['backend','frontend','tests']) {
  for (const file of fs.readdirSync(dir,{recursive:true})) {
    if (/^(node_modules|uploads)[\\/]/.test(file)) continue;
    const name = path.join(dir,file);
    if (name.endsWith('.js')) check(fs.readFileSync(name,'utf8'),name);
    if (!name.endsWith('.html')) continue;
    for (const match of fs.readFileSync(name,'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (match[2].trim() && !/application\//i.test(match[1])) check(match[2],name);
    }
  }
}
console.log(count,'scripts parsed');

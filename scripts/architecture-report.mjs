import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(process.argv[2]||'.');
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
const rows=files(root+'/src').filter(f=>f.endsWith('.js')).map(file=>{
 const text=fs.readFileSync(file,'utf8'),name=path.relative(root,file);
 const imports=[...text.matchAll(/import\s+.*?from\s+['"]([^'"]+)['"]/g)].map(m=>path.relative(root,path.resolve(path.dirname(file),m[1])));
 const exports=[...text.matchAll(/export\s+(?:async\s+)?(?:function|const|let)\s+(\w+)/g)].map(m=>m[1]);
 for(const m of text.matchAll(/export\s*\{([^}]+)\}/g))exports.push(...m[1].split(',').map(s=>s.trim()));
 return {file:name,bytes:Buffer.byteLength(text),lines:text.split('\n').length-1,imports:[...new Set(imports)],exports:[...new Set(exports)].sort()};
});
const graph=new Map(rows.map(r=>[r.file,r.imports])),index=new Map(),low=new Map(),stack=[],on=new Set(),cycles=[];let n=0;
function visit(v){index.set(v,n);low.set(v,n++);stack.push(v);on.add(v);for(const w of graph.get(v)||[]){if(!graph.has(w))continue;if(!index.has(w)){visit(w);low.set(v,Math.min(low.get(v),low.get(w)));}else if(on.has(w))low.set(v,Math.min(low.get(v),index.get(w)));}if(low.get(v)===index.get(v)){const group=[];let w;do{w=stack.pop();on.delete(w);group.push(w)}while(w!==v);if(group.length>1)cycles.push(group.sort());}}
for(const v of graph.keys())if(!index.has(v))visit(v);
export const report={modules:rows.length,edges:rows.reduce((n,r)=>n+r.imports.length,0),cycles,files:rows};
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(report,null,2));

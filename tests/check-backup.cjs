// Read-only schema-4 compatibility check. Run after npm run build.
const fs=require('fs'),crypto=require('crypto'),{createHarness}=require('./legacy/dom-harness.cjs');
const files=process.argv.slice(2);if(!files.length){console.error('Usage: node tests/check-backup.cjs /path/to/SeaGym_backup.json [...]');process.exit(2)}
const h=createHarness(),results=[];
function existingDifferences(a,b,p='',out=[]){if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of Object.keys(a))if(!(k in b))out.push(p+'.'+k);else existingDifferences(a[k],b[k],p+'.'+k,out)}else if(a!==b)out.push(p);return out}
for(const file of files){const bytes=fs.readFileSync(file),raw=JSON.parse(bytes);h.context.input=raw;const result=JSON.parse(h.run('JSON.stringify(validateImport(input))'));const differences=existingDifferences(raw.data.history,result.history);if(differences.length)throw Error('History fields changed: '+differences.join(', '));results.push({file,schema:raw.schemaVersion,history:result.history.length,existingHistoryFieldsPreserved:true,sha256:crypto.createHash('sha256').update(bytes).digest('hex')});}
console.log(JSON.stringify({environment:'Read-only Node VM validation; no live data import',passed:true,results},null,2));

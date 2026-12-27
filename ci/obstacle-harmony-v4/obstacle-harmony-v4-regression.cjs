const fs=require('node:fs'), assert=require('node:assert/strict'), {createHash}=require('node:crypto');
const dir='public/adventure-crafted/obstacle-harmony-v4/';
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json','utf8'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const names=['crate-1','crate-2','crate-3','lock','lock-red','lock-green','lock-blue',
 ...['dragon','frog','newt','snake'].flatMap(n=>['chain-'+n,...[1,2,3].map(h=>'vine-'+h+'-'+n)])].map(n=>n+'.webp');
assert.deepEqual(Object.keys(manifest.assets).sort(),names.sort());
let bytes=0;
for(const [name,m] of Object.entries(manifest.assets)){
 const b=fs.readFileSync(dir+name);bytes+=b.length;
 assert.equal(hash(b),m.sha256,name);
 assert.equal(b.length,m.bytes);assert.equal(b.subarray(8,12).toString(),'WEBP');assert(b[20]&0x10,'real alpha');
 assert.equal(b.readUIntLE(24,3)+1,m.width);assert.equal(b.readUIntLE(27,3)+1,m.height);
 assert.equal(m.width,name.startsWith('vine')||name.startsWith('chain')?224:192);assert.equal(m.height,m.width);
 if(process.argv.includes('--dist'))assert.equal(hash(fs.readFileSync('dist/adventure-crafted/obstacle-harmony-v4/'+name)),m.sha256);
}
assert(bytes<400000,'all 23 images stay below 400KB on disk');
console.log('Obstacle Harmony 4.0: 23 unique, dimension-registered alpha assets verified, '+bytes+' bytes.');

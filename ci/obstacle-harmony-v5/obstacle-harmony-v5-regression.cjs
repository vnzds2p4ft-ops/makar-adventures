const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..',process.argv.includes('--dist')?'dist':'public','adventure-crafted','obstacle-harmony-v5');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'manifest.json'),'utf8'));
assert.equal(Object.keys(manifest.assets).length,12);
for(const [name,m] of Object.entries(manifest.assets)){
 const b=fs.readFileSync(path.join(root,name));
 assert.equal(b.length,m.bytes);assert.equal(createHash('sha256').update(b).digest('hex'),m.sha256);
 assert.equal(b.subarray(0,4).toString(),'RIFF');assert.equal(b.subarray(8,12).toString(),'WEBP');
 assert.equal(b.subarray(12,16).toString(),'VP8L');assert.equal(b[20],0x2f);
 const bits=b.readUInt32LE(21);assert.equal((bits&0x3fff)+1,m.width);assert.equal(((bits>>>14)&0x3fff)+1,m.height);assert(bits&(1<<28));
 const variant=/^(stone|flower|vegetation)-[123]\.webp$/.test(name);
 assert.equal(m.width,variant?256:128);assert.equal(m.height,m.width);
}
console.log('Obstacle Harmony 5.3: 12 original verified RGBA resources, '+(process.argv.includes('--dist')?'dist':'public'));

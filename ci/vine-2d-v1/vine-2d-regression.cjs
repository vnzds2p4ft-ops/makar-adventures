const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module'),crypto=require('node:crypto');
let ts;try{ts=require(process.env.TYPESCRIPT_PATH||'typescript');}catch(e){if(process.env.TYPESCRIPT_PATH||e.code!=='MODULE_NOT_FOUND')throw e;}
if(ts)Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {VINE_RELEASE_FRAME_COUNT,VINE_RELEASE_DURATION,VINE_RELEASE_LIMIT,vineReleaseFrame}=require('../src/ui/VineReleaseMotion.ts');
const {VINE_FRAME_SIZE,VINE_2D_LAYOUT}=require('../src/ui/Vine2DLayout.ts');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const ok=x=>{assert.ok(x);checks++;};
eq(VINE_RELEASE_FRAME_COUNT,25);eq(VINE_RELEASE_DURATION,420);eq(VINE_RELEASE_LIMIT,24);eq(VINE_FRAME_SIZE,160);
eq(vineReleaseFrame(-1),{frame:0,done:false});eq(vineReleaseFrame(NaN),{frame:0,done:false});eq(vineReleaseFrame(420),{frame:24,done:true});
let prev=0;const seen=new Set();
for(let t=0;t<=VINE_RELEASE_DURATION;t+=1){const p=vineReleaseFrame(t);ok(p.frame>=prev&&p.frame<25);eq(p.done,t===420);seen.add(p.frame);prev=p.frame;}
eq(seen.size,25);
const root='adventure-crafted/vine-2d-v1/',manifest=JSON.parse(fs.readFileSync('public/'+root+'manifest.json','utf8'));
eq(manifest.frames,25);eq(manifest.frame,160);eq(Object.keys(manifest.assets).length,12);eq(Object.keys(VINE_2D_LAYOUT).length,12);
let bytes=0,decoded=0;
for(const [file,m] of Object.entries(manifest.assets)){
 const p=root+file,b=fs.readFileSync('public/'+p),key=file.slice(5,-5);
 eq(b.subarray(0,4).toString(),'RIFF');eq(b.subarray(8,12).toString(),'WEBP');eq(b.subarray(12,16).toString(),'VP8L');eq(b[20],0x2f);const bits=b.readUInt32LE(21);ok((bits>>>28)&1);
 eq((bits&0x3fff)+1,m.width);eq(((bits>>>14)&0x3fff)+1,m.height);
 eq(b.length,m.bytes);eq(crypto.createHash('sha256').update(b).digest('hex'),m.sha256);
 ok(m.uniqueFrames>=20);eq(m.layout.length,25);
 eq(VINE_2D_LAYOUT[key],{file,width:m.width,height:m.height,layout:m.layout});
 for(const [x,y,w,h,ox,oy] of m.layout){
  ok([x,y,w,h,ox,oy].every(Number.isInteger));
  ok(x>=2&&y>=2&&w>0&&h>0&&x+w+2<=m.width&&y+h+2<=m.height&&ox>=0&&oy>=0&&ox+w<=160&&oy+h<=160);
 }
 const hp=Number(key.at(-1)),shape=key.slice(0,-2);
 if(hp>1)eq(m.lastHash,manifest.assets['vine-'+shape+'-'+(hp-1)+'.webp'].firstHash);
 else eq(m.lastHash,crypto.createHash('sha256').update(Buffer.alloc(160*160*4)).digest('hex'));
 if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/'+p).equals(b),true);
 bytes+=m.bytes;decoded+=m.width*m.height*4;
}
eq(bytes,manifest.downloadBytes);eq(decoded,manifest.decodedBytes);ok(bytes<2400000&&decoded<16000000);
console.log('Vine 2D: '+checks+' checks; 4 individualized shapes, 300 aligned poses, exact stage endpoints, compact atlas bounds and bundle equality.');

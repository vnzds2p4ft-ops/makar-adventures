const assert=require('node:assert/strict'),fs=require('node:fs'),Module=require('node:module');
let ts;try{ts=require(process.env.TYPESCRIPT_PATH||'typescript');}catch(e){if(process.env.TYPESCRIPT_PATH||e.code!=='MODULE_NOT_FOUND')throw e;}
if(ts)Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {VINE_RELEASE_FRAME_COUNT,VINE_RELEASE_DURATION,VINE_RELEASE_LIMIT,vineReleaseFrame}=require('../src/ui/VineReleaseMotion.ts');
let checks=0;const eq=(a,b)=>{assert.deepEqual(a,b);checks++;};const ok=x=>{assert.ok(x);checks++;};
eq(VINE_RELEASE_FRAME_COUNT,13);eq(VINE_RELEASE_DURATION,420);eq(VINE_RELEASE_LIMIT,24);
eq(vineReleaseFrame(-1),{frame:0,done:false});eq(vineReleaseFrame(NaN),{frame:0,done:false});eq(vineReleaseFrame(420),{frame:12,done:true});
let prev=0;const seen=new Set();
for(let t=0;t<=VINE_RELEASE_DURATION;t+=1){const p=vineReleaseFrame(t);ok(p.frame>=prev&&p.frame<13);eq(p.done,t===420);seen.add(p.frame);prev=p.frame;}
eq(seen.size,13);
for(const hp of [1,2,3])for(const release of [false,true]){
 const name='vine-'+(release?'release-':'')+hp+'.webp',p='adventure-crafted/vine-production-v2/'+name,b=fs.readFileSync('public/'+p),size=release?768:192;
 eq(b.subarray(0,4).toString(),'RIFF');eq(b.subarray(8,12).toString(),'WEBP');eq(b.subarray(12,16).toString(),'VP8X');ok(b[20]&0x10);
 eq(b.readUIntLE(24,3)+1,size);eq(b.readUIntLE(27,3)+1,size);ok(b.length>1000&&b.length<(release?145000:24000));
 if(process.argv.includes('--dist'))eq(fs.readFileSync('dist/'+p).equals(b),true);
}
console.log('Vine Wrap 2.1: '+checks+' checks — actual 13-frame timing, alpha assets, dimensions, compact size and bundle equality.');

const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const root=path.resolve(__dirname,'../../puzzling-potions');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const css=read('public/adventure-crafted/premium-ui-refinement-v1.css');
const tokens=Object.fromEntries([...css.matchAll(/--pr-([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map(m=>[m[1],m[2]]));
function luminance(hex){
 assert.match(hex,/^#[a-f0-9]{6}$/i);
 const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*r+.7152*g+.0722*b;
}
function contrast(a,b){const l=[luminance(a),luminance(b)].sort((x,y)=>y-x);return(l[0]+.05)/(l[1]+.05)}
let pairs=0;
for(const [text,gradient] of [['cream','head'],['cream','active'],['muted','idle'],['cream','green'],['disabled-text','disabled'],['ink','light']]){
 for(const stop of ['top','bottom']){
  const ratio=contrast(tokens[text],tokens[gradient+'-'+stop]);assert.ok(ratio>=4.5,text+' / '+gradient+' '+stop+': '+ratio.toFixed(2));pairs++;
 }
}
// Verify real roots, selectors, state guards, compact viewport and accessibility.
for(const selector of ['#makar-premium-rankings','#makar-premium-teams','#makar-premium-shop','#makar-premium-map','.mc-gallery','.ac-profile-root','.sapphire-settings','[data-reward-status=ready]','[data-reward-status=claimed]','[aria-pressed=true]:not(:disabled)','@media(max-width:360px)'])assert.ok(css.includes(selector),selector);
const cleaned=css.replace(/\/\*[\s\S]*?\*\//g,'');
assert.equal((cleaned.match(/\{/g)||[]).length,(cleaned.match(/\}/g)||[]).length);
assert.doesNotMatch(cleaned,/@keyframes|\b(?:animation|transition|will-change|backdrop-filter)\s*:|url\s*\(/i);
assert.doesNotMatch(cleaned,/(?:^|[;{}])\s*(?:position|inset|top|left|right|bottom|transform|z-index|pointer-events)\s*:/im);
// Use the production build's PostCSS parser when installed; local archive
// smoke testing can run without node_modules.
let parser;
try{parser=createRequire(path.join(root,'package.json'))('postcss')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
if(parser){const ast=parser.parse(css);assert.ok(ast.nodes.length>25);ast.walkDecls(d=>assert.ok(d.prop&&d.value))}
for(const f of ['index.html','public/campaign.html']){
 const page=read(f),link='premium-ui-refinement-v1.css?v=1';
 assert.equal(page.split(link).length,2);
 assert.ok(page.indexOf(link)<page.indexOf('</head>'));
 if(page.includes('categories-v4.css'))assert.ok(page.indexOf(link)>page.lastIndexOf('categories-v4.css'));
}
const runtime=read('public/adventure-crafted/home-v3/runtime.mjs');
assert.ok(runtime.includes("face.addColorStop(.42,'#3f6881')")&&runtime.includes("face.addColorStop(.58,'#96bbca')")&&runtime.includes("rim.addColorStop(.24,'#7297ac')"));
const start=runtime.indexOf('function paintTop('),end=runtime.indexOf('\n}',start);
const draw=runtime.slice(start,end);
for(const token of ['paintPortrait(c,l,profile)','paintProfileBanner(c,profile.banner,l)','l.coinWell','l.lifeWell','paintHudRim(c,b,u*.032,u)'])assert.ok(draw.includes(token),token);
console.log('[Premium UI Refinement] '+pairs+' palette contrast pairs ≥4.5:1, state guards, responsive scope, stylesheet order and HUD paint contract passed'+(parser?' (PostCSS parsed)':' (static syntax check)'));


const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require(process.env.TYPESCRIPT_PATH||'typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText,f);
const {premiumText,premiumFont,badgeTextScale}=require('../src/ui/GameTypography.ts');
let n=0;function check(v,m){assert.ok(v,m);n++;}
for(const role of ['heading','button','number','badge','hint','body'])for(const size of [11,15,19,24,30,40]){
    const s=premiumText(role,size,0xffffff,0x102452);
    check(s.fontFamily===premiumFont,'one font');check(s.fontWeight==='900','bold 900');check(s.align==='center','centered');check(s.fontSize===size,'preserves size');
    if(role==='body'){check(!s.stroke&&!s.dropShadow,'clean secondary text');check(s.lineHeight>=size,'legible lines');}
    else{check(s.stroke.color===0x102452&&s.stroke.width>0,'contrast outline');check(s.dropShadow.blur>0,'soft shadow');}
}
for(const count of [0,1,3,9,10,99,100,999,10000])check(badgeTextScale(count)>0&&badgeTextScale(count)<=1,'bounded counter');
check(badgeTextScale(9)===1&&badgeTextScale(99)<1&&badgeTextScale(999)<badgeTextScale(99),'fit longer counts');
for(const [file,pattern] of [['src/ui/PremiumHud.ts',/premiumText\(["']badge/],['src/ui/MakarWindow.ts',/premiumText\(["']body/],['src/screens/HomeScreen.ts',/premiumText\(["']button/]])check(pattern.test(fs.readFileSync(file,'utf8')),'role connected: '+file);
console.log(n+' stage 2 typography checks passed (style model, not device rendering).');

import fs from 'node:fs';
const root='puzzling-potions/';
function change(path, fn) {
    const file=root+path, before=fs.readFileSync(file,'utf8');
    const after=fn(before);
    if(after===before) throw new Error('No BETA 7.2 changes: '+path);
    fs.writeFileSync(file,after);
}
function replace(s,a,b) {
    if(s.split(a).length!==2) throw new Error('BETA 7.2 source mismatch: '+a);
    return s.replace(a,b);
}
function section(s,a,b,next) {
    const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
    if(i<0||j<0) throw new Error('BETA 7.2 section mismatch: '+a);
    return s.slice(0,i)+next+s.slice(j);
}
const hudPath='src/ui/PremiumHud.ts';
change(hudPath,s=>{
    s=replace(s,"const storageKey = 'makar.tools.beta508';","const storageKey = 'makar.tools.beta508';\nconst activeTools = [4, 5, 6, 7] as const;");
    for(const line of [
        '    private readonly drawer = new Container();\n',
        '    private readonly toggle = new Container();\n',
        "    private readonly launcherArt = Sprite.from('premium64-tool-hammer');\n",
        "    private readonly cancelMark = new Label('×', gameTypography(28));\n",
        '    private readonly buttons: Container[] = [];\n',
        '    private readonly plates: Graphics[] = [];\n',
        '    private readonly counts: Label[] = [];\n',
        '        this.bindCircle(this.toggle, () => this.toggleTools());\n',
        '        const toolX = right - 48 * scale;\n',
        '        this.toggle.position.set(toolX, toolsY-63*scale);\n',
        '        this.toggle.scale.set(scale);\n',
        '        this.drawer.position.set(toolX, toolsY-63*scale);\n',
        '        this.drawer.scale.set(columnScale);\n',
        '        this.counts.forEach((label,i)=>label.text=this.inventory[i]);\n'
    ]) s=replace(s,line,'');
    s=section(s,'        const toolBase = new Graphics();','        const gearArt = this.gearArt;','');
    s=replace(s,'this.addChild(this.boardDim, this.meter, this.quickTools, this.hint, this.drawer, this.settings, this.toggle, this.gear);','this.addChild(this.boardDim, this.meter, this.quickTools, this.hint, this.settings, this.gear);');
    s=section(s,'        for (let i = 0; i < names.length; i++) {','        // Bottom to top: music, effects, vibration, exit.',[
        '        // Four super tools use the same toolbar positions and original inventory IDs.',
        '        activeTools.forEach((kind, i) => {',
        '            const button=new Container();',
        '            const base=new Graphics();',
        '            base.roundRect(-32,-30,64,64,17).fill(0x39265a)',
        '                .roundRect(-32,-32,64,62,17).fill(0xc9c4ef)',
        '                .roundRect(-29,-29,58,56,15).fill(0xf5d69b)',
        '                .roundRect(-27,-27,54,52,13).fill(0x43388e)',
        '                .roundRect(-25,-25,50,48,12).fill(0x087ebc)',
        '                .roundRect(-23,-23,46,44,11).fill(0x129bd1)',
        '                .roundRect(-21,-21,42,21,8).fill({color:0x64d8f5,alpha:.35});',
        '            const plate=new Graphics();',
        '            const art=Sprite.from(textures[kind]);',
        '            art.anchor.set(.5); art.scale.set(Math.min(47/art.width,47/art.height)); art.y=-2;',
        "            const badge=Sprite.from('premium64-badge'); badge.anchor.set(.5); badge.width=25; badge.height=25; badge.position.set(21,21);",
        '            const count=new Label(this.inventory[kind],gameTypography(15,0xffffff,0x631126));',
        '            count.position.set(21,21);',
        '            button.addChild(base,art,plate,badge,count);',
        '            button.position.set(-122+i*65,0);',
        '            this.bindCircle(button,()=>{',
        "                if(!this.quickTools.visible||this.menuOpen||!this.interactiveChildren||this.canOpen?.()===false)return;",
        "                if(this.inventory[kind]<=0&&this.selected!==kind){this.hint.text='Нет инструментов';return;}",
        '                this.onSelect?.(kind);',
        '            });',
        '            button.hitArea=new Rectangle(-30,-30,60,60);',
        '            this.quickButtons.push(button); this.quickPlates.push(plate); this.quickCounts.push(count); this.quickTools.addChild(button);',
        '        });',
        ''
    ].join('\n'));
    s=replace(s,'    public get toolsOpen() { return this.drawer.visible; }\n    public get menuOpen() { return this.drawer.visible || this.settings.visible; }','    public get menuOpen() { return this.settings.visible; }');
    s=replace(s,'const alpha = column === this.drawer && this.inventory[i] <= 0 ? .55 : 1;','const alpha = 1;');
    s=section(s,'    private toggleTools() {','    private toggleSettings() {','');
    s=replace(s,'for (const column of [this.drawer, this.settings])','for (const column of [this.settings])');
    s=replace(s,'        this.toggle.visible = open || this.selected >= 0;\n','');
    s=replace(s,'        const toolCancel = this.toolsOpen || this.selected >= 0;\n        this.switchIcon(this.launcherArt, this.cancelMark, toolCancel);\n','');
    s=replace(s,'(toolsY-75*scale)/365','(toolsY-40*scale)/193');
    // Keep existing scale for settings, including on shorter displays.
    s=replace(s,'this.settings.scale.set(columnScale);','this.settings.scale.set(Math.min(columnScale, Math.max(.1, (toolsY-75*scale)/365)));');
    s=section(s,'        this.quickPlates.forEach((plate, i) => {','    public setTestMode(value: boolean) {',[
        '        this.quickPlates.forEach((plate, i) => {',
        '            const kind = activeTools[i];',
        '            plate.clear();',
        '            if (index === kind) plate.roundRect(-30,-30,58,58,14).stroke({ color: 0xfff6bc, width: 3 });',
        '            this.quickButtons[i].alpha = this.inventory[kind] > 0 ? 1 : .55;',
        '            this.quickCounts[i].text = this.inventory[kind];',
        '        });',
        '    }',
        '',
        ''
    ].join('\n'));
    s=section(s,'        this.counts[index].text = this.inventory[index];','        try { if(!this.testMode) localStorage.setItem',[
        '        const slot = activeTools.findIndex(kind=>kind===index);',
        '        if (slot >= 0) {',
        '            this.quickCounts[slot].text = this.inventory[index];',
        '            this.quickButtons[slot].alpha = this.inventory[index] > 0 ? 1 : .55;',
        '        }',
        ''
    ].join('\n'));
    return s;
});
// Replace outdated drawer-specific assertions with equivalent checks for the four
// direct abilities. Retain the original geometry, atmosphere and gameplay checks.
change('scripts/premium653-regression.cjs',s=>{
    s=replace(s,'[3,0,3,3,3,3,3,3]','[3,0,3,3,3,0,3,3]');
    s=section(s,"check(!hud.toolsOpen", "for(const [w,h]", [
        "check(!hud.menuOpen&&hud.quickButtons.length===4,'four permanent abilities');",
        "check(!hud.children.some(c=>c===hud.drawer||c===hud.toggle),'no auxiliary launcher');",
        "allow=false;hud.quickButtons[0].emit('pointertap');check(selected===-1,'busy guard');allow=true;",
        "hud.quickButtons[1].emit('pointertap');check(selected===-1&&hud.hint.text==='Нет инструментов','zero warning');",
        "hud.quickButtons[3].emit('pointertap');check(selected===7&&!hud.menuOpen,'super glove chosen');",
        "check(hud.hint.text.includes('Суперперчатка'),'target hint');check(JSON.parse(saved)[7]===3,'selection does not charge');",
        "hud.consume(4);check(JSON.parse(saved)[4]===2&&hud.quickCounts[0].text===2,'consume updates inventory');",
        "hud.setTestMode(true);hud.consume(4);check(JSON.parse(saved)[4]===2,'test inventory not persisted');",
        "hud.setTestMode(false);check(hud.quickCounts[0].text===2,'normal restored');",
        "hud.interactiveChildren=false;hud.gear.emit('pointertap');check(!hud.menuOpen,'disabled HUD cannot open');hud.interactiveChildren=true;",
        ""
    ].join('\n'));
    s=replace(s,"check(hud.drawer.position.x===hud.toggle.position.x&&hud.drawer.position.y===p.toolsY-63*p.hudScale,'drawer anchored to launcher');","check(hud.quickTools.position.y===p.toolsY,'abilities anchored at bottom');");
    s=replace(s,"check(hud.drawer.position.y-365*hud.drawer.scale.y>=0,'drawer vertical fit');","check(hud.settings.position.y-193*hud.settings.scale.y>=0,'settings vertical fit');");
    s=replace(s,"hud.settings.visible&&hud.menuOpen&&!hud.toolsOpen","hud.settings.visible&&hud.menuOpen");
    s=replace(s,"hud.toggle.emit('pointertap');check(hud.toolsOpen&&!hud.settings.visible,'switch to tools');","hud.gear.emit('pointertap');check(!hud.menuOpen&&hud.quickTools.visible,'gear closes settings');");
    return s;
});
change('scripts/premium674-regression.cjs',s=>section(s,"hud.toggle.emit('pointertap');","let reduced=true;",[
    "hud.gear.emit('pointertap');check(hud.menuOpen,'opening blocks board');",
    "hud.settingButtons[0].emit('pointertap');check(setting===-1,'opening cannot select');",
    "hud.quickButtons[0].emit('pointertap');check(selected===-1,'ability blocked during settings');",
    "complete();hud.settingButtons[0].emit('pointertap');check(setting===0,'ready settings action');",
    "hud.gear.emit('pointertap');check(hud.menuOpen&&!hud.settings.interactiveChildren,'closing still blocks board');",
    "hud.settingButtons[1].emit('pointertap');check(setting===0,'closing cannot select');complete();",
    "check(!hud.menuOpen&&hud.quickTools.visible,'closed releases board');",
    "hud.quickButtons[2].emit('pointertap');check(selected===6,'direct freeze action');",
    "hud.gear.emit('pointertap');complete();hud.closeTools();complete();check(!hud.menuOpen,'forced close cancels tween');",
    ""
].join('\n')));
change('scripts/premium677-regression.cjs',s=>section(s,'hud.closeTools();complete();check(hud.boardDim.alpha===0','console.log(',[
    "hud.closeTools();complete();check(hud.boardDim.alpha===0&&hud.gearArt.visible&&hud.quickTools.visible,'closed icons and no dim');",
    "hud.gear.emit('pointertap');complete();check(hud.gearCancel.visible&&!hud.gearArt.visible&&!hud.quickTools.visible,'settings cross');check(hud.boardDim.alpha===.25,'settings dim');",
    "hud.gear.emit('pointertap');complete();complete();check(!hud.menuOpen&&hud.boardDim.alpha===0&&hud.gearArt.visible&&hud.quickTools.visible,'close restores visuals');",
    "hud.gear.emit('pointertap');hud.closeTools();complete();check(!hud.menuOpen&&hud.boardDim.alpha===0,'forced close clears overlay');",
    "hud.select(6);complete();check(hud.quickTools.visible&&hud.boardDim.alpha===0,'targeting without launcher or dim');hud.select(-1);complete();",
    "global.window={matchMedia(){return {matches:true};}};hud.gear.emit('pointertap');check(hud.boardDim.alpha===.25&&hud.gearCancel.visible,'reduced motion instant');hud.closeTools();check(hud.boardDim.alpha===0&&hud.gearArt.visible,'reduced instant restore');",
    ""
].join('\n')));
change('scripts/premium681-regression.cjs',s=>{
    return section(s,'check(hud.quickButtons.length===4','check(!hud.meter.visible',[
        "check(hud.quickButtons.length===4&&hud.quickTools.visible,'four permanent super tools');",
        "for(let i=0;i<4;i++){hud.quickButtons[i].emit('pointertap');check(selected===i+4,'correct ability ID');hud.quickButtons[i].emit('pointertap');check(selected===-1,'direct cancellation');}",
        "allowed=false;hud.quickButtons[1].emit('pointertap');check(selected===-1,'busy guard');allowed=true;",
        "hud.consume(4);check(hud.quickCounts[0].text===2,'super tool inventory');hud.consume(0);check(hud.quickCounts[0].text===2,'legacy inventory remains separate');",
        "hud.consume(4);hud.consume(4);hud.quickButtons[0].emit('pointertap');check(selected===-1,'empty inventory blocked');",
        "hud.gear.emit('pointertap');complete();check(hud.menuOpen&&!hud.quickTools.visible,'settings hide direct tools');hud.quickButtons[2].emit('pointertap');check(selected===-1,'hidden tools blocked');hud.closeTools();complete();check(hud.quickTools.visible,'toolbar restored');",
        "hud.setTestMode(true);check(hud.quickCounts[0].text===99,'test inventory reflected');hud.setTestMode(false);check(hud.quickCounts[0].text===0,'restore inventory');",
        ""
    ].join('\n'));
});
console.log('BETA 7.2 four direct super abilities applied');

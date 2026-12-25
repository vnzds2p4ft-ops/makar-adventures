// Sapphire gameplay visual material. Existing item textures are never written to.
// No network requests, no frame-time image processing; paints the stationary UI only.
export const sapphireGameplay = Object.freeze({
    panelWidth: 354, panelHeight: 112,
    portraitX: 0, portraitY: 86, portraitScale: 0.93,
    // The medallion is centered at y=90-56+54=88. Its inner rim is 45.3.
    // Convert its opening into the animated portrait container coordinates.
    portraitClipCenter: (88 - 86) / 0.93, portraitClipRadius: 44.75 / 0.93,
    gearDiameter: 40, settingsDiameter: 46, settingsRailWidth: 56, settingsRailHeight: 224,
    goalsX: -115, movesX: 115,
    titleY: 68, movesY: 104,
    backing: 0x173e56, face: 0x285970, alternate: 0x245268,
    edge: 0x122f45, edgeAlpha: 0.23,
    footerWidth: 352, footerHeight: 84,
});
export function sapphireGoalSlot(index: number, count: number, obstacle: boolean) {
    const n = Math.min(4, Math.max(1, Math.floor(count) || 1));
    const i = Math.max(0, Math.min(n - 1, Math.floor(index) || 0));
    if (n <= 2) {
        const x = sapphireGameplay.goalsX + (i - (n - 1) / 2) * 48;
        return {
            x, countX: x, iconY: 92, size: (n === 1 ? 34 : 31) * (obstacle ? 0.94 : 1),
            countY: 119, countWidth: 40, countHeight: 16, fontSize: 15, checkSize: 15,
        };
    }
    // 3–4 real goals: two rows, with legible counts beside the smaller icons.
    const row = Math.floor(i / 2), col = i % 2, cols = Math.min(2, n - row * 2);
    const x = sapphireGameplay.goalsX - 12 + (col - (cols - 1) / 2) * 52;
    const y = 88 + row * 28;
    return {
        x, countX: x + 20, iconY: y, size: 22 * (obstacle ? 0.94 : 1),
        countY: y, countWidth: 25, countHeight: 15, fontSize: 13, checkSize: 13,
    };
}
export type CanvasFactory = (w: number, h: number) => HTMLCanvasElement;
function path(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
}
function grad(c: CanvasRenderingContext2D, y: number, h: number, stops: readonly (readonly [number, string])[]) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    for (const [a, b] of stops) g.addColorStop(a, b);
    return g;
}
function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, stroke?: string, line = 1) {
    path(c,x,y,w,h,r); c.fillStyle=fill; c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}
function circle(c: CanvasRenderingContext2D,x:number,y:number,r:number,fill:string|CanvasGradient,stroke?:string,line=1){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke();}
}
const bevel = [[0,'#a2c0cf'],[0.12,'#769fb5'],[0.52,'#4e839e'],[0.86,'#37657e'],[1,'#224a64']] as const;
const panel = [[0,'#608eaa'],[0.22,'#487b97'],[0.64,'#325b76'],[1,'#274b65']] as const;
const inset = [[0,'#244b65'],[0.18,'#2c5873'],[0.75,'#376984'],[1,'#254d67']] as const;
function shell(c: CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    rr(c,x,y+2,w,h,r,'#17374ebc');
    rr(c,x,y,w,h,r,grad(c,y,h,bevel),'#b4ced77d',.7);
    rr(c,x+2.7,y+2.7,w-5.4,h-6.1,r-2.7,grad(c,y+2,h-5,panel),'#345b74',.9);
    c.save();path(c,x+3.5,y+3.5,w-7,h-8,r-3.5);c.clip();
    const g=c.createRadialGradient(x+w*.23,y+h*.08,0,x+w*.23,y+h*.08,w*.74);
    g.addColorStop(0,'#d0e4e71c');g.addColorStop(1,'#d0e4e700');
    c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
}
function well(c:CanvasRenderingContext2D,x:number,y:number,w:number,h:number,r:number){
    rr(c,x,y,w,h,r,'#23475f','#90b2c278',1.1);
    rr(c,x+1.5,y+1.4,w-3,h-3.1,r-1.5,grad(c,y,h,inset),'#19394f99',.65);
}
export function sapphireHudCanvas(make:CanvasFactory){
    const W=sapphireGameplay.panelWidth,H=sapphireGameplay.panelHeight;
    const canvas=make(W*3,H*3),c=canvas.getContext('2d')!;
    c.scale(3,3);
    shell(c,2,9,W-4,H-18,22);
    well(c,7,14,145,83,18);
    well(c,W-152,14,145,83,18);
    // Integrated, raised circular medallion. Makar's existing animated face
    // sits on top and retains its exact mask and reaction textures.
    const cx=W/2,cy=54;
    circle(c,cx,cy+3,51,'#15384fba');
    circle(c,cx,cy,52,grad(c,cy-52,104,bevel),'#aecbd5',.75);
    circle(c,cx,cy,46.8,grad(c,cy-47,94,[[0,'#24465f'],[0.48,'#315d78'],[1,'#163d59']]),'#1b3c55',1.35);
    circle(c,cx,cy,45.3,grad(c,cy-45,90,[[0,'#416b86'],[1,'#234a64']]),'#86a8b8a0',.75);
    return canvas;
}
export function sapphireTrayCanvas(make:CanvasFactory){
    const W=sapphireGameplay.footerWidth,H=sapphireGameplay.footerHeight;
    const canvas=make(W*3,H*3),c=canvas.getContext('2d')!;
    c.scale(3,3);
    shell(c,3,3,W-6,H-8,22);
    // Fine recessed continuous channel, leaving the icon sockets free.
    well(c,8,8,W-16,H-17,17);
    return canvas;
}
/** Extract only the icon from the game's existing baked tool tile. We never
 * replace, repaint or grade its RGB. This local alpha matte rejects brown
 * background and the outer gold frame. Small enclosed detail gaps are preserved
 * as original pixels, while larger actual openings stay transparent. */
export function sapphireIconAlpha(data:Uint8ClampedArray,w:number,h:number,gear=false,slot=-1){
    const n=w*h,seed=new Uint8Array(n),q=new Int32Array(n),seen=new Uint8Array(n),solid=new Uint8Array(n);
    const inner=(x:number,y:number)=>gear
        ? ((x-w*.50)/(w*.305))**2+((y-h*.50)/(h*.305))**2<=1
        : x>=w*.132&&x<=w*.868&&y>=h*.142&&y<=h*.868;
    // Saturated gold, cyan and purple highlights identify the actual icon.
    // Constrain the search to the inside of the frame; reject detached trim.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(!inner(x,y))continue;const i=y*w+x,k=i*4;
        const r=data[k],g=data[k+1],b=data[k+2];
        if(data[k+3]>20&&(g>=63||b>=38||(r>=143&&g>=54)))seed[i]=1;
    }
    let best:number[]=[];
    for(let i=0;i<n;i++){
        if(!seed[i]||seen[i])continue;let a=0,b=0;q[b++]=i;seen[i]=1;
        while(a<b){const p=q[a++],x=p%w,y=(p/w)|0;
            for(const k of [x? p-1:-1,x<w-1?p+1:-1,y?p-w:-1,y<h-1?p+w:-1]){
                if(k>=0&&seed[k]&&!seen[k]){seen[k]=1;q[b++]=k;}
            }
        }
        if(b>best.length)best=Array.from(q.subarray(0,b));
    }
    for(const i of best)solid[i]=1;
    // Two dark details were baked onto the brown original plate. Their
    // registered silhouettes are inside the icon, so keep those RGB pixels
    // rather than discarding the wooden handle end or the telescope tassels.
    const details: readonly (readonly (readonly [number,number])[])[] = slot===0
        ? [[[218,205],[257,230],[247,249],[232,274],[217,301],[199,329],[184,354],[177,366],[171,371],[159,371],[143,368],[130,359],[122,350],[120,341],[124,333],[139,313],[154,290],[170,267],[187,241],[201,220]]]
        : slot===1 ? [
          [[215,278],[237,279],[237,295],[231,311],[230,320],[228,334],[220,343],[209,346],[200,338],[198,330],[203,322],[211,313],[212,300]],
          [[235,278],[248,281],[249,297],[252,310],[258,317],[262,326],[260,333],[253,338],[244,336],[238,331],[235,318],[239,310],[237,296]]
        ] : [];
    function inDetail(x:number,y:number){
        const px=x/w*480,py=y/h*(slot===0?464:456);
        for(const poly of details){let inside=false;for(let j=0,k=poly.length-1;j<poly.length;k=j++){
            const [a,b]=poly[j],[d,e]=poly[k];
            if((b>py)!==(e>py)&&px<(d-a)*(py-b)/(e-b)+a)inside=!inside;
        }if(inside)return true;}return false;
    }
    if(details.length)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(inDetail(x,y))solid[y*w+x]=1;
    // Retain small dark interior features, not the holes of the portal/gear.
    seen.fill(0);
    for(let i=0;i<n;i++){
        if(solid[i]||seen[i])continue;let a=0,b=0;q[b++]=i;seen[i]=1;let border=false;
        while(a<b){const p=q[a++],x=p%w,y=(p/w)|0;if(!inner(x,y)||x===0||y===0||x===w-1||y===h-1)border=true;
            for(const k of [x?p-1:-1,x<w-1?p+1:-1,y?p-w:-1,y<h-1?p+w:-1]){
                if(k>=0&&!solid[k]&&!seen[k]){seen[k]=1;q[b++]=k;}
            }
        }
        if(!border&&b<Math.max(60,n*.008))for(let j=0;j<b;j++)solid[q[j]]=1;
    }
    const alpha=new Uint8Array(n);
    // The original RGB is unchanged. At the silhouette only, keep dark
    // edge detail next to the detected icon with a subpixel feather.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=y*w+x,k=i*4;if(solid[i]){alpha[i]=data[k+3];continue;}if(!inner(x,y))continue;
        let nearest=9;
        for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
            const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
            if(solid[yy*w+xx])nearest=Math.min(nearest,dx*dx+dy*dy);
        }
        if(nearest<=4){
            const r=data[k],g=data[k+1],b=data[k+2];
            const chroma=Math.max(0,Math.min(1,(Math.max(g,b,r*.53)-53)/40));
            alpha[i]=Math.round(data[k+3]*chroma*(nearest===1?.95:nearest===2?.72:.30));
        }
    }
    return alpha;
}
export function sapphireToolCanvas(make:CanvasFactory,source:CanvasImageSource,w:number,h:number,gear=false,slot=-1){
    // Same registered size/aspect as the supplied sprite keeps existing hit
    // boxes, counter position and animation behavior exactly as before.
    const icon=make(w,h),ic=icon.getContext('2d')!;
    ic.drawImage(source,0,0,w,h);
    const pixels=ic.getImageData(0,0,w,h);
    const alpha=sapphireIconAlpha(pixels.data,w,h,gear,slot);
    if(!alpha.some(a=>a>200))return undefined;
    for(let i=0;i<alpha.length;i++)pixels.data[i*4+3]=alpha[i];
    ic.putImageData(pixels,0,0);
    const canvas=make(w,h),c=canvas.getContext('2d')!,s=w/68;
    c.scale(s,s);const H=h/s;
    if(gear){
        const R=Math.min(33,H/2-1.5),cy=H/2;
        circle(c,34,cy+1,R,'#15364fbb');
        circle(c,34,cy,R,grad(c,cy-R,2*R,bevel),'#bcdae2',.6);
        circle(c,34,cy,R-3,grad(c,cy-R,2*R,inset),'#183a54',1);
    }else{
        shell(c,1.6,1.6,64.8,H-3.8,14);
        well(c,5,5,58,H-10.2,10);
    }
    c.save();c.shadowColor='#112a3d99';c.shadowBlur=1.45*s;c.shadowOffsetY=1.2*s;
    c.drawImage(icon,0,0,68,H);c.restore();
    return canvas;
}


export type SapphireSettingKind = 'music' | 'sound' | 'vibration' | 'exit' | 'cancel';
export function sapphireSettingKind(index:number):SapphireSettingKind {
    return (['music','sound','vibration','exit'] as const)[index] ?? 'cancel';
}
export function sapphireSettingsRailCanvas(make:CanvasFactory) {
    const W=sapphireGameplay.settingsRailWidth,H=sapphireGameplay.settingsRailHeight;
    const canvas=make(W*3,H*3),c=canvas.getContext('2d')!;
    c.scale(3,3);
    shell(c,1.5,1.5,W-3,H-4.5,25);
    well(c,4.5,4.5,W-9,H-10.5,22);
    return canvas;
}
export function sapphireSettingCanvas(make:CanvasFactory,kind:SapphireSettingKind,enabled=true) {
    const D=48,canvas=make(D*3,D*3),c=canvas.getContext('2d')!;
    c.scale(3,3);
    circle(c,24,25.3,22,'#142e43b0');
    circle(c,24,23.5,22,grad(c,1.5,44,bevel),'#a9c7d3',.65);
    const face=kind==='exit'
        ? [[0,'#895f59'],[.55,'#704a49'],[1,'#4d3543']] as const
        : enabled ? [[0,'#4b7b95'],[.5,'#34627c'],[1,'#23475f']] as const
        : [[0,'#405a69'],[1,'#293e4d']] as const;
    circle(c,24,23.5,18.6,grad(c,5,37,face),'#19394fa8',1.2);
    circle(c,24,23.5,17.7,'#ffffff04','#b0c5d329',.55);
    const gold=grad(c,10,28,enabled?[[0,'#ffe5a1'],[.48,'#f0ca7e'],[1,'#ca984d']]:[[0,'#c3c6b8'],[1,'#8d9a93']]);
    c.save();c.translate(24,23.5);c.lineCap='round';c.lineJoin='round';
    c.fillStyle=gold;c.strokeStyle=gold;c.lineWidth=3;
    c.shadowColor='#142b3dac';c.shadowOffsetY=1;c.shadowBlur=1.4;
    const line=(points:number[][])=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    if(kind==='music'){
        line([[-5,8],[-5,-9],[11,-13],[11,4]]);
        c.beginPath();c.ellipse(-9,8,5.3,3.9,-.3,0,Math.PI*2);c.fill();
        c.beginPath();c.ellipse(7,4,5.3,3.9,-.3,0,Math.PI*2);c.fill();
        c.lineWidth=4;line([[-5,-6],[11,-10]]);
    }else if(kind==='sound'){
        c.beginPath();c.moveTo(-12,-4);c.lineTo(-6,-4);c.lineTo(2,-11);c.quadraticCurveTo(4,-12,4,-9);c.lineTo(4,9);c.quadraticCurveTo(4,12,2,11);c.lineTo(-6,4);c.lineTo(-12,4);c.closePath();c.fill();
        c.lineWidth=2.6;
        for(const r of [7,12]){c.beginPath();c.arc(1,0,r,-.8,.8);c.stroke();}
    }else if(kind==='vibration'){
        c.lineWidth=2.6;path(c,-6.4,-12,12.8,24,2.4);c.stroke();
        line([[-2,8],[2,8]]);c.lineWidth=2.4;
        line([[-11,-7],[-13,-4],[-11,0],[-13,4],[-11,7]]);
        line([[11,-7],[13,-4],[11,0],[13,4],[11,7]]);
    }else if(kind==='exit'){
        c.lineWidth=2.8;line([[1,-12],[11,-12],[11,12],[1,12]]);
        c.beginPath();c.moveTo(1,-10);c.lineTo(6,-8);c.lineTo(6,9);c.lineTo(1,12);c.closePath();c.fill();
        c.lineWidth=3.1;line([[2,0],[-12,0],[-6,-6]]);line([[-12,0],[-6,6]]);
    }else{
        c.lineWidth=4.5;line([[-8,-8],[8,8]]);line([[-8,8],[8,-8]]);
    }
    c.restore();return canvas;
}

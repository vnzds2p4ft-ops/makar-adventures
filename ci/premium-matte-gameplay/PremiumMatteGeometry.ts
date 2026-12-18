/** Closed grid contours with the active cells on the right. No game state mutation. */
export const matteDirections = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
type Edge = { x: number; y: number; d: number; ex: number; ey: number; used: boolean };
export type MatteCorner = Edge & { incoming: number; turn: number };
export function matteContours(rows: number, columns: number, mask?: readonly string[]) {
    const active = (r: number, c: number) => r >= 0 && r < rows && c >= 0 && c < columns && mask?.[r]?.[c] !== '0';
    const edges: Edge[] = [];
    const starts = new Map<string, Edge[]>();
    const add = (x: number, y: number, d: number) => {
        const key = x+','+y, e = { x, y, d, ex: x + matteDirections[d][0], ey: y + matteDirections[d][1], used: false };
        edges.push(e);
        starts.set(key, [...(starts.get(key) ?? []), e]);
    };
    for(let r=0;r<rows;r++) for(let c=0;c<columns;c++) if(active(r,c)) {
        if(!active(r-1,c)) add(c,r,0);
        if(!active(r,c+1)) add(c+1,r,1);
        if(!active(r+1,c)) add(c+1,r+1,2);
        if(!active(r,c-1)) add(c,r+1,3);
    }
    const paths: MatteCorner[][]=[];
    for(const start of edges) {
        if(start.used) continue;
        const path: Edge[]=[];
        let edge=start;
        do {
            if(edge.used) throw Error('Invalid matte contour');
            edge.used=true; path.push(edge);
            const candidates=starts.get(edge.ex+','+edge.ey) ?? [];
            let next: Edge | undefined;
            for(const turn of [1,0,3,2]) {
                next=candidates.find(e=>e.d===(edge.d+turn)%4&&(!e.used||e===start));
                if(next) break;
            }
            if(!next) throw Error('Open matte contour');
            edge=next;
        } while(edge!==start);
        const corners=path.filter((e,i)=>e.d!==path[(i+path.length-1)%path.length].d);
        paths.push(corners.map((e,i)=>{
            const incoming=corners[(i+corners.length-1)%corners.length].d,turn=(e.d-incoming+4)%4;
            if(turn!==1&&turn!==3) throw Error('Unsupported matte corner');
            return {...e,incoming,turn};
        }));
    }
    return {active,paths};
}
export function matteToolAction(index: number): number {
    // Preserve the live tool action and inventory IDs 0, 1, 2 and 3.
    return index;
}
/** Preserve short one-cell channels: two concave trims must fit one cell. */
export const matteBorderRatio = .245;
export function matteGameplayLayout(width: number, height: number, boardWidth: number, boardHeight: number, padding?: {horizontal: number; vertical: number}) {
    const wide=width/height>.85;
    const hudScale=Math.min(width/375,height/650,1.45);
    const sceneWidth=wide?Math.min(width,375*hudScale):width;
    const centerX=width/2;
    const top=190*hudScale;
    const bottom=height-172*hudScale;
    const boardScale=Math.min((sceneWidth-25.5*hudScale)/(boardWidth+Math.max(1,padding?.horizontal??0)),Math.max(1,bottom-top)/(boardHeight+Math.max(1,padding?.vertical??0)),2);
    return {hudScale,wide,sceneWidth,centerX,top,bottom,boardScale,boardY:(top+bottom)/2,toolsY:height-61*hudScale,meterY:165*hudScale};
}

/** Footer overrides only visual positions after the legacy HUD layout completes. */
export function matteFooterLayout(x:number,width:number,height:number,scale:number,boardHeight:number,boardY:number,boardScale:number) {
    const bottom=boardHeight>0?boardY+boardHeight/2+14*boardScale:height-84*scale;
    const horizontalFit=Math.max(.1,(Math.min(x,width-x)-3*scale)/174);
    const footerScale=Math.min(1.06*scale,horizontalFit,Math.max(.1,(height-bottom-8*scale)/94));
    const footerY=Math.min(height-47*footerScale-3*scale,Math.max(bottom+47*footerScale+3*scale,height-61*scale));
    const hintY=footerY-47*footerScale-10*scale;
    return {footerScale,footerY,hintY};
}

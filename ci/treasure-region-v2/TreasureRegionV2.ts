import type { FieldCell, FieldObstacle, FieldColor } from './ObstacleField2508';

export type TreasureRegion = FieldObstacle & Readonly<{kind:'gemChest';color:FieldColor;zoneWidth:number;zoneHeight:number}>;
const key=(p:FieldCell)=>p.row+':'+p.column;
export function isTreasureRegion(o:FieldObstacle):o is TreasureRegion {
    return o.kind==='gemChest' && (o.zoneWidth!==undefined || o.zoneHeight!==undefined);
}
export function treasureQuota(width:number,height:number):number {
    if(width===3&&height===3)return 12;
    if((width===4&&height===3)||(width===3&&height===4))return 15;
    if(width===4&&height===4)return 18;
    throw Error('Invalid treasure region size');
}
export function treasureRegionCells(o:TreasureRegion):FieldCell[]{
    treasureQuota(o.zoneWidth,o.zoneHeight);
    return Array.from({length:o.zoneHeight*o.zoneWidth},(_,i)=>({row:o.row+Math.floor(i/o.zoneWidth),column:o.column+i%o.zoneWidth}));
}
export function treasureRegionContains(o:TreasureRegion,p:FieldCell):boolean{
    return p.row>=o.row&&p.row<o.row+o.zoneHeight&&p.column>=o.column&&p.column<o.column+o.zoneWidth;
}
export function makeTreasureRegion(row:number,column:number,width:number,height:number,color:FieldColor):TreasureRegion{
    return {row,column,kind:'gemChest',color,value:treasureQuota(width,height),zoneWidth:width,zoneHeight:height};
}
/** Independent temporary voids; static board holes are never owned or opened by a chest. */
export class TreasureGridReserve {
    private readonly cells=new Set<string>();
    public reset(){this.cells.clear();}
    public reserve(grid:number[][],positions:readonly FieldCell[]){
        this.reset();
        for(const p of positions){
            if(grid[p.row]?.[p.column]===undefined||grid[p.row][p.column]<0)throw Error('Treasure region overlaps permanent board hole');
        }
        for(const p of positions){grid[p.row][p.column]=-1;this.cells.add(key(p));}
    }
    public release(grid:number[][],positions:readonly FieldCell[]){
        let n=0;
        for(const p of positions){
            if(!this.cells.delete(key(p)))continue;
            if(grid[p.row]?.[p.column]===-1){grid[p.row][p.column]=0;n++;}
        }
        return n;
    }
}

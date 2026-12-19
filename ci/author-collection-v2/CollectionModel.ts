export const collectionWorlds=[
    {name:'Атлантида',asset:'atlantis'},
    {name:'Таинственные джунгли',asset:'jungle'},
    {name:'Дикое сафари',asset:'safari'},
    {name:'Затерянный мир динозавров',asset:null},
    {name:'Тайны Древнего Египта',asset:null},
    {name:'Ледяное королевство',asset:null},
] as const;
const limit=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,Number.isFinite(n)?Math.trunc(n):a));
export function collectionCards(completed:number,campaignSize:number,claimed:readonly string[]){
    const total=limit(campaignSize,0,180),progress=limit(completed,0,total);
    return collectionWorlds.map((world,index)=>{
        const first=index*30+1,last=first+29,levels=limit(progress-first+1,0,30),playable=limit(total-first+1,0,30);
        const complete=levels===30,available=progress>=first-1&&playable>0;
        return {...world,chapter:index+1,first,last,levels,playable,complete,available,
            claimed:claimed.includes('painting'+(index+1)),rewardable:complete&&index<3,
            pieces:index===0?Math.min(levels,25):levels,pieceTotal:index===0?25:30,
            status:complete?'Картина в коллекции':!playable?'Мир готовится':!available?'Мир закрыт':levels?'Собирается':'Готов к приключению'};
    });
}

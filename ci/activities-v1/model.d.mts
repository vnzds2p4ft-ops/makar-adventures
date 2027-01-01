export type Route = 'daily'|'weekly'|'treasures'|'gift'|'race'|'challenges'|'team';
export type HubSection = 'tasks'|'events';
export type MenuRoute = Route|'wheel'|'puzzle'|'island';
export type Source = 'tasks'|'treasures'|'tournament'|'events';
export type Tab = 'chests'|'daily';
export const destinations: Readonly<Record<Route,{title:string;sources:readonly (readonly [Source,Tab,string?])[]}>>;
export const menus: Readonly<Record<HubSection,readonly (readonly [MenuRoute,string,string])[]>>;
export function routeRows<T extends {id:string;period:number;pending?:boolean}>(route:Route,read:(section:Source,tab:Tab)=>readonly T[]):{section:Source;tab:Tab;row:T}[];
export function placeMenu(anchor:{x:number;y:number},vw:number,vh:number,width:number,height:number,side:HubSection):{x:number;top:number;width:number;height:number;arrow:number;point:boolean};

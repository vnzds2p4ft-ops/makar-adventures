// Shared with the existing AdventureCraftedProfile store; no second profile
// record or economy state is created by the visual renderer.
export const AVATARS=Object.freeze(['papa','mama','marsya','emma','makar','mimi']);
export const BANNERS=Object.freeze(['atlantis','jungle','safari','egypt','dinosaurs','ice']);
export const PROFILE_KEY='makar.profile.appearance.ac.v1';
export function cleanAppearance(avatar,banner){
 return {avatar:AVATARS.includes(avatar)?avatar:'makar',banner:BANNERS.includes(banner)?banner:'atlantis'};
}
export function readAppearance(){
 try{const p=JSON.parse(localStorage.getItem(PROFILE_KEY)||'{}');return cleanAppearance(p?.avatarId,p?.bannerId);}
 catch{return cleanAppearance();}
}
export function appearanceUrl(kind,id){
 const items=kind==='avatar'?AVATARS:BANNERS;
 if(!items.includes(id))throw Error('Unknown profile appearance');
 return new URL('assets/'+(kind==='avatar'?'avatars':'banners')+'/'+id+'.webp'+(kind==='avatar'?'?v=2':'?v=3'),import.meta.url).href;
}

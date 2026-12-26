// Cosmetic collection: a single atomic local wallet owns both coin debit and receipt.
// All historical avatars, banners, free progress and shop prices remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const root=process.env.LEVEL_BALANCE_ROOT||path.resolve(here,'../../puzzling-potions');
const mark='// MAKAR_ECONOMY_BALANCE_13';
const catalog=JSON.parse(fs.readFileSync(path.join(here,'catalog.json'),'utf8'));
assert.equal(catalog.length,6);
assert.equal(new Set(catalog.map(x=>x.id)).size,6);
assert.equal(catalog.reduce((s,x)=>s+x.price,0),18000);
assert.ok(catalog.every(x=>/^[a-z]+$/.test(x.id)&&x.id!=='classic'&&Number.isSafeInteger(x.price)&&x.price>0&&typeof x.name==='string'&&x.name.length>0));
const rows=catalog.map(({id,name,price})=>({id,name,price}));
function once(s,a,b,label){
 const n=typeof a==='string'?s.split(a).length-1:[...s.matchAll(new RegExp(a.source,a.flags.replace('g','')+'g'))].length;
 assert.equal(n,1,'Economy Balance 1.3 contract: '+label);
 return s.replace(a,b);
}
export function patchEconomy(s){
 if(s.includes(mark))return s;
 s=once(s,'export interface EconomyState {',m=>`
/** Permanent, cosmetic-only profile frames; no board or reward effects. */
export const PROFILE_FRAMES = ${JSON.stringify(rows,null,4)} as const;
export type PurchasedFrameId = (typeof PROFILE_FRAMES)[number]['id'];
export type ProfileFrameId = 'classic' | PurchasedFrameId;
export type ProfileCosmetics = { owned: PurchasedFrameId[]; equipped: ProfileFrameId };
export type ProfileFrameStatus = 'available' | 'owned' | 'invalid' | 'busy' | 'unavailable' | 'funds';
export function profileFrameDefinition(id: unknown) {
    return PROFILE_FRAMES.find((frame) => frame.id === id);
}
function restoreProfileCosmetics(input: unknown): ProfileCosmetics | undefined {
    if (!input || typeof input !== 'object') return;
    const data = input as Partial<ProfileCosmetics>;
    const raw = data.owned;
    if (!Array.isArray(raw)) return;
    const owned = PROFILE_FRAMES.filter((frame) => raw.includes(frame.id)).map((frame) => frame.id);
    if (!owned.length) return;
    const equipped = data.equipped !== undefined && data.equipped !== 'classic' && owned.includes(data.equipped)
        ? data.equipped
        : 'classic';
    return { owned, equipped };
}
`+m+'\n    cosmetics?: ProfileCosmetics;','optional wallet receipt');
 s=once(s,'    const pending = restorePendingRewards(r.pendingRewards, rewards.day, events);',
  m=>m+'\n    const cosmetics = restoreProfileCosmetics(r.cosmetics);','restore purchase ownership');
 s=once(s,'            ...(pending.length ? { pendingRewards: pending } : {}),',
  m=>m+'\n            ...(cosmetics ? { cosmetics } : {}),','old saves stay byte-compatible');
 s=once(s,'            ...this.state,',m=>m+"\n            ...(this.state.cosmetics ? { cosmetics: { owned: [...this.state.cosmetics.owned], equipped: this.state.cosmetics.equipped } } : {}),",'clone cosmetic receipts');
 s=once(s,'    private shopStatus(',m=>`
    private frameStatus(id: unknown, state: EconomyState): ProfileFrameStatus {
        const item = profileFrameDefinition(id);
        if (!item) return 'invalid';
        if (state.cosmetics?.owned.includes(item.id)) return 'owned';
        if (this.attempt) return 'busy';
        if (!this.storage) return 'unavailable';
        return state.coins < item.price ? 'funds' : 'available';
    }
    profileFrameStatus(id: PurchasedFrameId): ProfileFrameStatus {
        return this.frameStatus(id, this.snapshot());
    }
    /** Permanent ownership and coin debit are committed together exactly once. */
    buyProfileFrame(id: PurchasedFrameId): boolean {
        const s = this.snapshot(), item = profileFrameDefinition(id);
        if (!item || this.frameStatus(id, s) !== 'available') return false;
        s.coins -= item.price;
        const owned = new Set([...(s.cosmetics?.owned ?? []), item.id]);
        s.cosmetics = {
            owned: PROFILE_FRAMES.filter((frame) => owned.has(frame.id)).map((frame) => frame.id),
            equipped: s.cosmetics?.equipped ?? 'classic',
        };
        return this.commitWallet(s);
    }
    /** Changing or removing an owned frame is always free. */
    equipProfileFrame(id: ProfileFrameId): boolean {
        if (this.attempt || !this.storage) return false;
        const s = this.snapshot();
        if (id !== 'classic' && !s.cosmetics?.owned.includes(id)) return false;
        if ((s.cosmetics?.equipped ?? 'classic') === id) return true;
        if (!s.cosmetics) return false;
        s.cosmetics = { owned: [...s.cosmetics.owned], equipped: id };
        return this.commitWallet(s);
    }
`+m,'atomic buy/equip API');
 return mark+'\n'+s;
}
export function patchProfile(s){
 if(s.includes(mark))return s;
 s=once(s,"import { economy } from '../utils/economy';",m=>m+"\nimport { PROFILE_FRAMES, profileFrameDefinition, type ProfileFrameId, type PurchasedFrameId } from '../match3/Economy';",'canonical catalog import');
 s=once(s,"type Tab = 'avatars' | 'banners' | 'stats' | 'achievements';","type Tab = 'avatars' | 'banners' | 'stats' | 'achievements' | 'frames';",'nested frame page');
 s=once(s,"    private avatar = element('img', 'ac-profile-current');",m=>m+`
    private avatarFrame = element('img', 'ac-profile-current-frame');
    private pendingFrame?: { id: PurchasedFrameId; started: number };
    private frameEpoch = 0;`,'owned frame and confirmation fields');
 s=once(s,"ROOT + 'profile.css?v=3'","ROOT + 'profile.css?v=4'",'profile stylesheet cache');
 s=once(s,'        card.append(bannerWrap, this.avatar, identity, this.team);',`
        const avatarWrap = element('div', 'ac-profile-avatar-wrap');
        this.avatarFrame.alt = '';
        this.avatarFrame.setAttribute('aria-hidden', 'true');
        avatarWrap.append(this.avatar, this.avatarFrame);
        card.append(bannerWrap, avatarWrap, identity, this.team);`.replace(/^\n/,''),'preserve original avatar slot');
 s=once(s,"        this.avatar.src = art('avatar', this.appearance.avatarId);",m=>m+`
        const equipped = economy.snapshot().cosmetics?.equipped;
        const frame = profileFrameDefinition(equipped);
        this.avatarFrame.hidden = !frame;
        if (frame) this.avatarFrame.src = new URL(ROOT + 'frames/' + frame.id + '.png?v=1', document.baseURI).href;`,'selected frame in profile');
 s=once(s,'    private render() {',m=>`
    private activateFrame(id: ProfileFrameId, epoch: number) {
        if (!this.alive || this.tab !== 'frames' || epoch !== this.frameEpoch) return;
        const wallet = economy.snapshot();
        if (id === 'classic' || wallet.cosmetics?.owned.includes(id)) {
            this.pendingFrame = undefined;
            const ok = economy.equipProfileFrame(id);
            this.note.textContent = ok ? '' : 'Не удалось сохранить рамку';
            this.updateAppearance();
            this.render();
            return;
        }
        if (economy.profileFrameStatus(id) !== 'available') {
            this.pendingFrame = undefined;
            this.note.textContent = 'Покупка сейчас недоступна';
            this.render();
            return;
        }
        const now = performance.now();
        if (this.pendingFrame?.id !== id) {
            this.pendingFrame = { id, started: now };
            this.note.textContent = 'Подтверди покупку рамки';
            this.render();
            return;
        }
        if (now - this.pendingFrame.started < 450) return;
        this.pendingFrame = undefined;
        const ok = economy.buyProfileFrame(id);
        this.note.textContent = ok ? 'Рамка куплена. Теперь её можно надеть.' : 'Покупка не выполнена';
        this.render();
    }
    private renderFrames() {
        const wallet = economy.snapshot(), equipped = wallet.cosmetics?.equipped ?? 'classic';
        const owned = wallet.cosmetics?.owned ?? [];
        const epoch = this.frameEpoch;
        const header = element('div', 'ac-frame-heading');
        const back = button('Назад', () => {
            if (!this.alive || epoch !== this.frameEpoch) return;
            this.pendingFrame = undefined;
            this.tab = 'avatars';
            this.note.textContent = '';
            this.render();
        }, 'ac-frame-back');
        header.append(back, element('h2', '', 'Рамки профиля'));
        const balance = element('div', 'ac-frame-balance');
        balance.append(element('span', '', 'Коллекция ' + owned.length + ' / ' + PROFILE_FRAMES.length),
            element('strong', '', wallet.coins.toLocaleString('ru-RU') + ' монет'));
        this.body.append(header, balance);
        const grid = element('div', 'ac-frame-grid');
        const items = [{ id: 'classic', name: 'Классическая', price: 0 } as const, ...PROFILE_FRAMES];
        for (const item of items) {
            const row = element('article', 'ac-frame-card');
            row.dataset.frameOption = item.id;
            const selected = equipped === item.id;
            const has = item.id === 'classic' || owned.includes(item.id);
            row.dataset.equipped = String(selected);
            const preview = element('div', 'ac-frame-preview');
            const portrait = element('img');
            portrait.alt = '';
            portrait.src = art('avatar', this.appearance.avatarId);
            preview.append(portrait);
            if (item.id !== 'classic') {
                const rim = element('img', 'ac-frame-rim');
                rim.alt = '';
                rim.src = new URL(ROOT + 'frames/' + item.id + '.png?v=1', document.baseURI).href;
                preview.append(rim);
            }
            row.append(preview, element('h3', '', item.name));
            const status = item.id === 'classic' || has ? 'owned' : economy.profileFrameStatus(item.id);
            const pending = this.pendingFrame?.id === item.id && status === 'available';
            const subtitle = selected ? 'Надета' : has ? 'В коллекции' : item.price.toLocaleString('ru-RU') + ' монет';
            row.append(element('p', 'ac-frame-price', subtitle));
            const caption = selected ? 'Выбрано' : has ? 'Надеть' : status === 'funds' ? 'Мало монет' :
                status !== 'available' ? 'Недоступно' : pending ? 'Подтвердить' : 'Купить';
            const action = button(caption, () => this.activateFrame(item.id, epoch), 'ac-frame-action');
            action.disabled = selected || (!has && status !== 'available');
            action.setAttribute('aria-pressed', String(selected));
            action.setAttribute('aria-label', item.name + ' — ' + caption + (!has && status === 'available' ? ' ' + item.price + ' монет' : ''));
            row.append(action);
            if (pending) row.append(button('Отмена', () => {
                if (!this.alive || epoch !== this.frameEpoch) return;
                this.pendingFrame = undefined;
                this.note.textContent = '';
                this.render();
            }, 'ac-frame-cancel'));
            grid.append(row);
        }
        this.body.append(grid);
    }
`+m+'\n        this.frameEpoch++;','real frame view and purchase confirmation');
 s=once(s,"                this.tab = id;","                this.pendingFrame = undefined;\n                this.tab = id;",'cancel on tab change');
 s=once(s,"b.setAttribute('aria-pressed', String(id === this.tab));","b.setAttribute('aria-pressed', String(id === this.tab || (id === 'avatars' && this.tab === 'frames')));",'avatar parent stays active');
 s=once(s,"        if (this.tab === 'avatars' || this.tab === 'banners') {","        if (this.tab === 'frames') {\n            this.renderFrames();\n            return;\n        }\n        if (this.tab === 'avatars' || this.tab === 'banners') {",'route frame browser');
 s=once(s,'            this.body.append(grid);\n            return;',`            this.body.append(grid);
            if (isAvatar) {
                const footer = element('div', 'ac-profile-actions');
                footer.append(button('Рамки профиля', () => {
                    if (!this.alive) return;
                    this.pendingFrame = undefined;
                    this.tab = 'frames';
                    this.note.textContent = '';
                    this.render();
                }));
                this.body.append(footer);
            }
            return;`,'entry under existing avatars');
 return mark+'\n'+s;
}
export function patchHome(s){
 if(s.includes(mark))return s;
 s=once(s,'    eventRewardReady: boolean;',m=>m+"\n    frameId: ProfileFrameId;",'live state carries equipped cosmetic');
 s=once(s,'            ...readCraftedProfileAppearance(),',m=>m+"\n            frameId: wallet.cosmetics?.equipped ?? 'classic',",'wallet is source of equipped frame');
 s=once(s,/adventure-crafted\/home-v3\/runtime\.mjs\?v=\d+/,'adventure-crafted/home-v3/runtime.mjs?v=28','fresh cosmetic runtime');
 return mark+"\nimport type { ProfileFrameId } from '../match3/Economy';\n"+s;
}
export function patchRuntime(s){
 if(s.includes(mark))return s;
 s=once(s,'function paintTop(c,a,l,state,profile,view){',m=>`const cosmeticFrameIds=new Set(${JSON.stringify(rows.map(x=>x.id))});\n`+m,'known asset IDs only');
 s=once(s,' masked(c,profile.avatar,l.avatar,110,110,20);',m=>m+'\n if(profile.frame)draw(c,profile.frame,l.avatar);','frame never changes avatar or hit box');
 s=once(s,' function syncAppearance(){',m=>m+`
  const frameId=cosmeticFrameIds.has(state?.frameId)?state.frameId:'classic';
  if(loaded.frame!==frameId){
   loaded.frame=frameId;profile.frame=undefined;
   if(frameId!=='classic')image(new URL('../profile/frames/'+frameId+'.png?v=1',import.meta.url).href).then(im=>{
    if(!disposed&&loaded.frame===frameId){profile.frame=im;dirty=true;}
   }).catch(()=>{/* Optional cosmetic never blocks Home. */});
  }`,'load only equipped frame, guard stale asynchronous load');
 return mark+'\n'+s;
}
if(!process.argv.includes('--self-test')){
 const patches=[
  ['src/match3/Economy.ts',patchEconomy],
  ['src/ui/AdventureCraftedProfileView.ts',patchProfile],
  ['src/ui/AdventureCraftedHome.ts',patchHome],
  ['public/adventure-crafted/home-v3/runtime.mjs',patchRuntime]
 ];
 const outputs=patches.map(([name,fn])=>{const p=path.join(root,name),s=fn(fs.readFileSync(p,'utf8'));assert.equal(fn(s),s);return [p,s];});
 const css=path.join(root,'public/adventure-crafted/profile/profile.css'),s=fs.readFileSync(css,'utf8');
 const assets=JSON.parse(fs.readFileSync(path.join(here,'frames-manifest.json'),'utf8'));
 assert.deepEqual(assets.map(x=>x.id),rows.map(x=>x.id));
 const files=assets.map(a=>{
  const bytes=fs.readFileSync(path.join(here,'frames',a.id+'.png'));
  assert.equal(bytes.length,a.bytes);assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);
  assert.equal(bytes.readUInt32BE(16),256);assert.equal(bytes.readUInt32BE(20),256);assert.equal(bytes[25],6,'RGBA');
  return [a.id,bytes];
 });
 for(const [p,t] of outputs)fs.writeFileSync(p,t);
 if(!s.includes('MAKAR_COSMETIC_FRAMES_13'))fs.appendFileSync(css,'\n'+fs.readFileSync(path.join(here,'frames.css'),'utf8'));
 const dest=path.join(root,'public/adventure-crafted/profile/frames');fs.mkdirSync(dest,{recursive:true});
 for(const [id,b] of files)fs.writeFileSync(path.join(dest,id+'.png'),b);
 const test='economy-balance-13-regression.cjs';
 fs.copyFileSync(path.join(here,test),path.join(root,'scripts',test));
 const pkg=path.join(root,'package.json'),p=fs.readFileSync(pkg,'utf8'),cmd='node scripts/'+test+' && ';
 if(!JSON.parse(p).scripts.prebuild.includes(cmd))fs.writeFileSync(pkg,once(p,/("prebuild"\s*:\s*")/,'$1'+cmd,'prebuild hook'));
 console.log('Economy Balance 1.3 installed: six original permanent cosmetic frames, free equip and classic option, atomic wallet, profile and Home rendering.');
}

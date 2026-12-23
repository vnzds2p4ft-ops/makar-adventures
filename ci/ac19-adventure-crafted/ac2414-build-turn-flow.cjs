// Offline motion-compensated interpolation of the project's own 192px authored views.
// The original atlas is never changed. Output: 32 intermediate frames per bonus, one cyclic atlas.
const {spawnSync}=require('node:child_process'),fs=require('node:fs');
const [input,derived,out]=process.argv.slice(2);if(!input||!derived||!out)throw Error('usage: node build-turn-flow.cjs atlas.webp birth-rotation.webp output-dir');
const W=192,H=192,S=124,STRIDE=S+4,SUB=5,N=16,ROWS=7,AW=STRIDE*N,AH=STRIDE*14;
const raw=spawnSync('magick',[input,'-depth','8','rgba:-'],{maxBuffer:16*1024*1024});if(raw.status!==0||raw.stdout.length!==1568*1372*4)throw Error('Wrong source atlas');
function frame(row,col){const f=new Float32Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=(y*W+x)*4,j=((row*196+2+y)*1568+col*196+2+x)*4,a=raw.stdout[j+3]/255;f[i+3]=a;for(let k=0;k<3;k++)f[i+k]=raw.stdout[j+k]/255*a;}return f}
function half(f,n){const m=n/2,g=new Float32Array(m*m*4);for(let y=0;y<m;y++)for(let x=0;x<m;x++){const b=((y*2)*n+x*2)*4,j=(y*m+x)*4;for(let k=0;k<4;k++)g[j+k]=(f[b+k]+f[b+4+k]+f[b+n*4+k]+f[b+n*4+4+k])/4;}return g}
function sample(f,n,x,y,k){if(x<0||x>n-1||y<0||y>n-1)return 0;const X=Math.floor(x),Y=Math.floor(y),u=x-X,v=y-Y,X1=Math.min(n-1,X+1),Y1=Math.min(n-1,Y+1);return (f[(Y*n+X)*4+k]*(1-u)+f[(Y*n+X1)*4+k]*u)*(1-v)+(f[(Y1*n+X)*4+k]*(1-u)+f[(Y1*n+X1)*4+k]*u)*v}
function flowSample(flow,x,y,k){const {v,n,step}=flow;const X=Math.max(0,Math.min(n-1,x/step)),Y=Math.max(0,Math.min(n-1,y/step)),i=Math.floor(X),j=Math.floor(Y),u=X-i,w=Y-j,i1=Math.min(n-1,i+1),j1=Math.min(n-1,j+1);return (v[(j*n+i)*2+k]*(1-u)+v[(j*n+i1)*2+k]*u)*(1-w)+(v[(j1*n+i)*2+k]*(1-u)+v[(j1*n+i1)*2+k]*u)*w}
// On flat metallic repetitions, pure block matching may pair the wrong
// feather or gem. A few authored feature tracks keep those details attached
// to the rotating surface while the dense field handles silhouettes.
const tracks={
 '0:0':[[98,106,0,-10,23]], '0:1':[[98,96,0,-15,21]],
 '1:0':[[86,97,15,0,24]], '1:1':[[101,97,15,0,19]],
 '2:0':[[135,105,-4,1,35],[125,146,0,0,24],[139,61,0,0,24]],
 '3:0':[[135,105,-4,1,35],[125,146,0,0,24],[139,61,0,0,24]],
 '2:1':[[143,84,-18,-2,27],[135,111,-28,0,31],[115,132,-48,0,25],[117,153,-43,0,21],[141,62,-41,0,26],[100,27,-12,0,25]],
 '3:1':[[143,84,-18,-2,27],[135,111,-28,0,31],[115,132,-48,0,25],[117,153,-43,0,21],[141,62,-41,0,26],[100,27,-12,0,25]],
 '2:2':[[99,42,-14,0,38],[111,104,-45,-3,36],[103,145,-40,-2,29]],
 '3:2':[[99,42,-14,0,38],[111,104,-45,-3,36],[103,145,-40,-2,29]],
 '2:3':[[82,41,8,-1,36],[62,105,-15,0,31],[63,137,-12,-2,25]],
 '3:3':[[82,41,8,-1,36],[62,105,-15,0,31],[63,137,-12,-2,25]],
 '2:5':[[105,39,0,0,36],[141,105,-35,0,36],[134,141,-33,2,27]],
 '3:5':[[105,39,0,0,36],[141,105,-35,0,36],[134,141,-33,2,27]],
 '2:6':[[100,48,20,1,35],[100,109,34,0,36],[98,140,35,-2,27]],
 '3:6':[[100,48,20,1,35],[100,109,34,0,36],[98,140,35,-2,27]],
 '2:7':[[125,45,-5,0,36],[135,110,16,0,34],[132,140,14,0,29]],
 '3:7':[[125,45,-5,0,36],[135,110,16,0,34],[132,140,14,0,29]],
 '6:2':[[127,32,-72,0,28],[108,43,-41,0,22],[97,57,-6,0,17]],
 '6:6':[[48,32,86,0,29],[68,43,46,0,23],[92,58,7,0,17]],
 '6:7':[[134,32,8,0,26],[119,45,4,0,18],[116,110,-10,0,25]],
 '4:0':[[102,115,-42,-2,26],[150,31,-6,0,19]],
 '4:1':[[60,113,-29,0,26],[145,29,-67,-1,21],[133,39,-44,-4,15]],
 '5:0':[[97,91,-9,0,32]], '5:1':[[88,90,41,0,33]],
 '6:0':[[72,112,-25,0,20],[95,113,-23,0,23],[128,113,-18,0,19]],
 '6:1':[[50,111,-30,0,24],[78,112,-49,0,27],[103,113,-58,0,22]],
};
function guide(points,x,y){let wx=0,wy=0,sum=0;for(const [a,b,dx,dy,r] of points){const w=Math.exp(-((x-a)**2+(y-b)**2)/(r*r*.60));wx+=dx*w;wy+=dy*w;sum+=w;}return [wx/Math.max(sum,.55),wy/Math.max(sum,.55),Math.min(1,sum)];}
// 48px -> 96px hierarchical matching. Alpha and premultiplied colors
// participate together, so transparent hidden RGB cannot pull the edges.
function level(a,b,n,prev,points){const step=4,gn=Math.ceil(n/step)+1,field={v:new Float32Array(gn*gn*2),n:gn,step};const radius=prev?3:8,patch=prev?4:3;
function pix(f,x,y,k){return x<0||y<0||x>=n||y>=n?0:f[(y*n+x)*4+k]}
for(let j=0;j<gn;j++)for(let i=0;i<gn;i++){
const x=Math.min(n-1,i*step),y=Math.min(n-1,j*step),idx=(j*gn+i)*2,[gx,gy,g]=guide(points,x*W/n,y*W/n),sx=gx*n/W,sy=gy*n/W;
const px=prev?2*flowSample(prev,x/2,y/2,0)*(1-g*.4)+sx*g*.4:sx;
const py=prev?2*flowSample(prev,x/2,y/2,1)*(1-g*.4)+sy*g*.4:sy;
let activity=0;for(let dy=-patch;dy<=patch;dy+=2)for(let dx=-patch;dx<=patch;dx+=2)activity+=pix(a,x+dx,y+dy,3);
if(activity<0.09){field.v[idx]=px;field.v[idx+1]=py;continue;}
let best=Infinity,bx=px,by=py;
for(let oy=-radius;oy<=radius;oy++)for(let ox=-radius;ox<=radius;ox++){const dx=Math.round(px)+ox,dy=Math.round(py)+oy;let score=0;
for(let qy=-patch;qy<=patch;qy+=2)for(let qx=-patch;qx<=patch;qx+=2){const xx=x+qx,yy=y+qy;for(let k=0;k<4;k++){const z=pix(a,xx,yy,k)-pix(b,xx+dx,yy+dy,k);score+=z*z*(k===3?1.8:1);}}
score+=0.019*((dx-px)**2+(dy-py)**2)+0.002*(dx*dx+dy*dy)+g*.075*((dx-sx)**2+(dy-sy)**2);
if(score<best){best=score;bx=dx;by=dy;}}
field.v[idx]=bx;field.v[idx+1]=by;}
for(let pass=0;pass<2;pass++){
const v=field.v.slice();for(let j=1;j<gn-1;j++)for(let i=1;i<gn-1;i++){let sumX=0,sumY=0,norm=0;let idx=(j*gn+i)*2;for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++){const z=((j+yy)*gn+i+xx)*2,w=(xx===0&&yy===0)?3:1;sumX+=v[z]*w;sumY+=v[z+1]*w;norm+=w;}field.v[idx]=sumX/norm;field.v[idx+1]=sumY/norm;}}
return field}
function flow(a,b,points){const a96=half(a,W),b96=half(b,W),a48=half(a96,96),b48=half(b96,96);return level(a96,b96,96,level(a48,b48,48,null,points),points);}

// Keep every frame at the same sampling resolution; no alternating sharp/soft keyframes.
// The mesh fields describe actual feature displacement between neighboring angular poses,
// not a sequence of opacity switches. Boundary verts remain fixed in transparent padding.
const decoded=spawnSync('magick',[derived,'-depth','8','rgba:-'],{maxBuffer:20*1024*1024});
if(decoded.status!==0||decoded.stdout.length!==2048*1792*4)throw Error('Wrong derived atlas');
const GRID=12,steps=40,size=128,pageW=2048,pageH=1152;
const pages=[Buffer.alloc(pageW*pageH*4),Buffer.alloc(pageW*pageH*4)];
const vectors=Buffer.alloc(7*steps*2*(GRID+1)**2*2);let cursor=0;
function baked(row,step){
 if(step%5===0)return frame(row,step/5);
 const ordinal=row*32+step-1-Math.floor(step/5),f=new Float32Array(S*S*4);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const j=((Math.floor(ordinal/16)*128+2+y)*2048+ordinal%16*128+2+x)*4,i=(y*S+x)*4,a=decoded.stdout[j+3]/255;f[i+3]=a;for(let k=0;k<3;k++)f[i+k]=decoded.stdout[j+k]*a/255;}
 const dst=new Float32Array(W*W*4);for(let y=0;y<W;y++)for(let x=0;x<W;x++){const j=(y*W+x)*4;for(let k=0;k<4;k++)dst[j+k]=sample(f,S,(x+.5)*S/W-.5,(y+.5)*S/W-.5,k);}return dst;
}
function pack(row,step,f){
 const q=row*steps+step,page=Math.floor(q/144),i=q%144;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){
 const xx=(x+.5)*W/S-.5,yy=(y+.5)*W/S-.5,a=sample(f,W,xx,yy,3),j=((Math.floor(i/16)*128+2+y)*pageW+i%16*128+2+x)*4;
 if(a<.004)continue;pages[page][j+3]=Math.round(a*255);
 for(let k=0;k<3;k++)pages[page][j+k]=Math.round(Math.max(0,Math.min(1,sample(f,W,xx,yy,k)/a))*255);
 }
}
function writeField(F,B){
 for(let y=0;y<=GRID;y++)for(let x=0;x<=GRID;x++){
 const xx=x*W/GRID,yy=y*W/GRID;
 let dx=2*flowSample(F,xx/2,yy/2,0),dy=2*flowSample(F,xx/2,yy/2,1);
 const rx=2*flowSample(B,(xx+dx)/2,(yy+dy)/2,0),ry=2*flowSample(B,(xx+dx)/2,(yy+dy)/2,1);
 const confidence=1/(1+Math.hypot(dx+rx,dy+ry)/9);
 // Protect the topology (grid cells are 16px) and discard ambiguous matches.
 const attenuation=Math.min(1,12/Math.max(12,Math.hypot(dx,dy)))*confidence*Math.min(1,x,y,GRID-x,GRID-y);
 vectors.writeInt8(Math.round(dx*attenuation*8),cursor++);vectors.writeInt8(Math.round(dy*attenuation*8),cursor++);
 }
}
for(let row=0;row<7;row++){
 const frames=Array.from({length:steps},(_,i)=>baked(row,i));
 for(let i=0;i<steps;i++){
 const a=frames[i],b=frames[(i+1)%steps],F=flow(a,b,[]),B=flow(b,a,[]);
 pack(row,i,a);writeField(F,B);writeField(B,F);
 }
 console.log('Motion fields and uniform poses:',row+1,'/ 7');
}
if(cursor!==vectors.length)throw Error('field size');
for(let page=0;page<2;page++){
 const target=out+'/birth-cycle-'+(page?'b':'a')+'.webp',p=spawnSync('magick',['-size',pageW+'x'+pageH,'-depth','8','rgba:-','-define','webp:alpha-quality=100','-quality','93',target],{input:pages[page],maxBuffer:2*1024*1024});
 if(p.status!==0)throw Error(p.stderr.toString());
}
fs.writeFileSync(out+'/birth-flow.json',JSON.stringify({version:1,steps,grid:GRID,data:vectors.toString('base64')}));

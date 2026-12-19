// Inserted into createAtlantisHome. Capture exactly the pre-overlay painting,
// using the existing 25 registered masks rather than synthetic jigsaw tiles.
 let requestedPiece=0,capturedPiece=null;
 function captureRegisteredPiece(geo){
   const id=requestedPiece;if(id<1||id>25)return;
   requestedPiece=0;
   const shape=canvasContext(pw,ph);
   shape.drawImage(images.get(pz.mask_paths[id-1]),0,0,pw,ph);
   const data=shape.getImageData(0,0,pw,ph).data;
   let lx=pw,ly=ph,rx=0,ry=0;
   for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){if(data[(y*pw+x)*4+3]>16){lx=Math.min(lx,x);ly=Math.min(ly,y);rx=Math.max(rx,x+1);ry=Math.max(ry,y+1);}}
   if(rx<=lx||ry<=ly)return;
   const bw=rx-lx,bh=ry-ly,pad=5,density=2,ss=geo.sceneScale;
   const dx=W*(1-ss)/2+(px+lx)*ss,dy=345*(1-ss)+(py+ly)*ss;
   const scale=geo.scale,canvasX=canvas.width/W,canvasY=canvas.height/geo.logicalHeight;
   const piece=canvasContext(bw*density,bh*density);
   piece.drawImage(canvas,dx*canvasX,dy*canvasY,bw*ss*canvasX,bh*ss*canvasY,0,0,piece.canvas.width,piece.canvas.height);
   piece.globalCompositeOperation='destination-in';
   piece.drawImage(shape.canvas,lx,ly,bw,bh,0,0,piece.canvas.width,piece.canvas.height);
   piece.globalCompositeOperation='source-over';
   const art=canvasContext((bw+pad*2)*density,(bh+pad*2)*density);
   // Warm gold rim and restrained shadow give the large piece physical depth.
   const inset=pad*density;
   const rim=3;
   for(let i=0;i<12;i++){
     const angle=i*Math.PI/6;
     art.drawImage(piece.canvas,inset+Math.round(Math.cos(angle)*rim),inset+Math.round(Math.sin(angle)*rim));
   }
   art.globalCompositeOperation='source-in';
   const gold=art.createLinearGradient(0,0,art.canvas.width*.4,art.canvas.height);
   gold.addColorStop(0,'#fff4ba');gold.addColorStop(.35,'#eab84e');gold.addColorStop(.72,'#ba7520');gold.addColorStop(1,'#fada82');
   art.fillStyle=gold;art.fillRect(0,0,art.canvas.width,art.canvas.height);
   art.globalCompositeOperation='source-over';
   art.drawImage(piece.canvas,inset,inset);
   capturedPiece={canvas:art.canvas,x:(dx+bw*ss/2)*scale,y:(dy+bh*ss/2)*scale,width:(bw+2*pad)*ss*scale,height:(bh+2*pad)*ss*scale};
   shape.canvas.width=piece.canvas.width=1;shape.canvas.height=piece.canvas.height=1;
 }
 function capturePuzzlePiece(id){
   if(disposed||!last||!Number.isInteger(id)||id<1||id>25)return null;
   capturedPiece=null;requestedPiece=id;
   try{paint();return capturedPiece;}finally{requestedPiece=0;capturedPiece=null;}
 }

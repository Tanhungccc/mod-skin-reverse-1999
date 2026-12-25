import * as sp from '@esotericsoftware/spine-core';
import {loadImage,createCanvas} from '@napi-rs/canvas'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='./',atlas=new sp.TextureAtlas(fs.readFileSync(dir+'sandrone.atlas','utf8')),json=new sp.SkeletonJson(new sp.AtlasAttachmentLoader(atlas))
const sks=['sandrone'].map(n=>new sp.Skeleton(json.readSkeletonData(JSON.parse(fs.readFileSync(dir+n+'.json')))))
let poses=await loadImage('steps.png');let im=await loadImage(dir+'sandrone.png'),m=createCanvas(2048,4096).getContext('2d');m.drawImage(im,0,0,1024,2048);let pix=m.getImageData(0,0,1024,2048).data
let w=1440,h=810,out=createCanvas(w,h),c=out.getContext('2d'),can=createCanvas(w,h),ctx=can.getContext('2d'),layer=createCanvas(w,h),lc=layer.getContext('2d')
function draw(sk,sc,X,Y){
 ctx.clearRect(0,0,w,h)
 for(let slot of sk.drawOrder){
 let a=slot.getAttachment(),alpha=slot.color.a
 if(alpha<.001)continue
 ctx.globalAlpha=alpha;ctx.globalCompositeOperation=slot.data.blendMode===sp.BlendMode.Additive?'lighter':'source-over'
 if(a instanceof sp.RegionAttachment){
 let b=slot.bone,r=a.region;
 ctx.save();ctx.setTransform(b.a*sc,-b.c*sc,-b.b*sc,b.d*sc,X+b.worldX*sc,Y-b.worldY*sc);ctx.translate(a.x,-a.y);ctx.rotate(-a.rotation*Math.PI/180);ctx.drawImage(r.page.name==="steps.png"?poses:im,r.x,r.y,r.width,r.height,-a.width/2,-a.height/2,a.width,a.height);ctx.restore();continue
 }
 let pts=new Float32Array(a.worldVerticesLength);a.computeWorldVertices(slot,0,pts.length,pts,0,2)
 let x0=w,x1=0,y0=h,y1=0
 for(let j=0;j<pts.length;j+=2){let x=pts[j]=X+sc*pts[j],y=pts[j+1]=Y-sc*pts[j+1];x0=Math.min(x0,Math.floor(x));x1=Math.max(x1,Math.ceil(x));y0=Math.min(y0,Math.floor(y));y1=Math.max(y1,Math.ceil(y))}
 let W=x1-x0,H=y1-y0,box=lc.createImageData(W,H),dst=box.data,tri=a.triangles,uv=a.uvs
 for(let j=0;j<tri.length;j+=3){
 let l=2*tri[j],r=2*tri[j+1],b=2*tri[j+2],x=pts[l],y=pts[l+1],ax=pts[r]-x,ay=pts[r+1]-y,bx=pts[b]-x,by=pts[b+1]-y,det=ax*by-ay*bx;
 let lo=Math.floor(Math.min(x,pts[r],pts[b])),hi=Math.ceil(Math.max(x,pts[r],pts[b])),bottom=Math.ceil(Math.max(y,pts[r+1],pts[b+1]))
 for(let yy=Math.floor(Math.min(y,pts[r+1],pts[b+1]));yy<bottom;yy++) for(let xx=lo;xx<hi;xx++){
 let dx=xx+.5-x,dy=yy+.5-y,q=(dx*by-dy*bx)/det,t=(ax*dy-ay*dx)/det,u=1-q-t;if(q<0||t<0||u<0)continue
 let sx=1024*(u*uv[l]+q*uv[r]+t*uv[b])-.5,sy=2048*(u*uv[l+1]+q*uv[r+1]+t*uv[b+1])-.5,ix=sx|0,iy=sy|0,P=(ix+iy*1024)*4,D=(xx-x0+(yy-y0)*W)*4
 if(!(pix[P+3]|pix[P+7]|pix[P+4099]|pix[P+4103]))continue
 let U=sx-ix,V=sy-iy,e=(1-U)*(1-V)*pix[P+3],f=U*(1-V)*pix[P+7],g=(1-U)*V*pix[P+4099],k=U*V*pix[P+4103],aa=e+f+g+k;dst[D+3]=aa
 for(let p=0;p<3;p++)dst[D+p]=(e*pix[P+p]+f*pix[P+4+p]+g*pix[P+4096+p]+k*pix[P+4100+p])/aa
 }}
 lc.putImageData(box,0,0);ctx.drawImage(layer,0,0,W,H,x0,y0,W,H)
 }}
const tau=2*Math.PI,stage=createCanvas(w,h),g=stage.getContext('2d')
let seed=906;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
function grad(x,y,X,Y,...cc){let a=g.createLinearGradient(x,y,X,Y);cc.forEach((v,i)=>a.addColorStop(i/(cc.length-1),v));return a}
function rect(x,y,W,H,f){g.fillStyle=f;g.fillRect(x,y,W,H)}
function rule(x,y,X,Y,f,width=1,d=g){d.strokeStyle=f;d.lineWidth=width;d.beginPath();d.moveTo(x,y);d.lineTo(X,Y);d.stroke()}
function ellipse(x,y,X,Y,col,width=1,d=g){d.beginPath();d.ellipse(x,y,X,Y,0,0,tau);d.strokeStyle=col;d.lineWidth=width;d.stroke()}
function disc(d,x,y,r,a,b){let f=d.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,a);f.addColorStop(1,b);d.fillStyle=f;d.fillRect(x-r,y-r,r*2,r*2)}
let bg=await loadImage("courtyard.png")
g.drawImage(bg,0,0,w,h)
function frame(key,t,progress,slow=false){
 const sk=sks[0],ani=sk.data.findAnimation(key);sk.setToSetupPose();ani.apply(sk,0,t,false,[],1,sp.MixBlend.setup,sp.MixDirection.mixIn);sk.updateWorldTransform(sp.Physics.update)
 let hit=key==='idle'?[]:[.7,.867,1.033,1.2],power=sk.findSlot('blue').color.a,flare=hit.reduce((a,u)=>a+Math.exp(-Math.pow((t-u)/.043,2)),0)
 let charge=sk.findSlot('flash').color.a,body=sk.findSlot('hull').color.a
 const sc=1.31,X=876,Y=734
 draw(sk,sc,X,Y)
 c.save()
 let focus=.061*(1-Math.sin(Math.PI*(key==='idle'?0:t)*.5)**2),zoom=1.028+focus
 if(slow){c.translate(w*.5,h*.5);c.scale(1.52,1.52);c.translate(-859,-507)}else{c.translate(w*.5+2.1*flare*Math.sin(t*101),h*.5+1.8*flare*Math.cos(t*101));c.scale(zoom,zoom);c.translate(-w*.5-300*focus,-h*.5-202*focus)}
 c.drawImage(stage,0,0)
 c.fillStyle='rgba(7,14,38,'+(.17+.26*charge+.11*power)+')';c.fillRect(0,0,w,h)
 function pos(n){let b=sk.findBone(n);return [X+sc*b.worldX,Y-sc*b.worldY]}
 let [gx,gy]=pos('gate'),[tx,ty]=pos('target')
 c.save();c.globalCompositeOperation='lighter'
 c.globalAlpha=.25*power;disc(c,tx,ty,334,'#167ffe','#009dff00')
 c.globalAlpha=.21*charge;disc(c,gx,gy,304,'#0669ff','#00cbff00')
 c.save();c.globalAlpha=.34*power+.12*flare;c.translate(441,665);c.scale(1.9,.27);disc(c,0,0,342,'#20c3ff','#27d8ff00');c.restore()
 c.globalAlpha=.58
 for(let i=0;i<96;i++){let x=(i*311+progress*88)%w,y=52+(i*791%671)-progress*72;c.fillStyle=i%3?'#f1e4ba':'#ccf9ff';c.fillRect(x,y,1.1+i%3*.41,1.1+i%3*.41)}
 c.restore()
 for(let [x,y,rad,alpha] of [[X,747,151,.89],[X+183,691,263,.72*body]]){
 c.save();c.translate(x,y);c.scale(1,.13);c.globalAlpha=alpha;disc(c,0,0,rad,'#01041c','#02041100');c.restore()}
 c.drawImage(can,0,0)
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=charge*.14;disc(c,gx,gy,152,'#25cdff','#027df500');c.globalAlpha=.09*power;disc(c,tx,ty,195,'#2ccfff','#017df500')
 c.restore();c.restore()
 return out.toBuffer('image/jpeg',96)
}
if(process.argv.includes('--samples')){for(let t of [0,.17,.32,.52,.7,.92,1.21,1.58,1.74,2])fs.writeFileSync('t'+t+'.jpg',frame('skill3_2',t,.51,true));process.exit(0)}

const fps=60
if(process.argv.includes('--poses')){
 let d=createCanvas(1440,1470),g=d.getContext('2d')
 let i=0;for(let t of [0,5/60,7/60,10/60,14/60,18/60,20/60,24/60,28/60,33/60,40/60,1.96]){
 frame('skill3_2',t,t/2);g.drawImage(out,667,263,360,490,i%4*360,Math.floor(i/4)*490,360,490);i++
 }
 fs.writeFileSync('poses.jpg',d.toBuffer('image/jpeg',96));process.exit(0)
}
if(process.argv.includes('--details')){
 let plate=createCanvas(1856,952),d=plate.getContext('2d')
 d.fillStyle='#080f21';d.fillRect(0,0,1856,952)
 d.fillStyle='#efe0bd';d.font='27px "DejaVu Serif"';d.fillText('SANDRONE    ×    FAGIO     /     VII',36,49)
 d.font='16px "DejaVu Sans"';d.fillStyle='#90cfea';d.textAlign='right';d.fillText('SKILL  3     •     60 FPS',1822,48)
 d.textAlign='left'
 let shots=[[0,30,76,619,360,455,249,855,497],[.137,663,76,619,360,455,249,855,497],[.393,30,506,619,360,417,249,855,497],[1.045,663,506,619,360,30,33,858,499],[.96,1296,76,530,790,733,333,312,465]]
 for(let [t,x,y,W,H,l,u,L,U] of shots){
 frame('skill3_2',t,t/2)
 d.drawImage(out,l,u,L,U,x,y,W,H)
 d.strokeStyle='#758aaa';d.strokeRect(x+.5,y+.5,W-1,H-1)
 d.fillStyle='#deeaff';d.font='19px "DejaVu Sans"';d.fillText(['Đứng','Triệu hồi ghế','Đá chân','Khai hỏa','Ngồi vắt chân'][shots.findIndex(q=>q[0]===t)],x+3,y+H+32)
 d.textAlign='right';d.fillStyle='#82c8f0';d.font='16px "DejaVu Sans Mono"';d.fillText(t.toFixed(3)+' s',x+W-2,y+H+32);d.textAlign='left'
 }
 fs.writeFileSync('Detail_V7.jpg',plate.toBuffer('image/jpeg',97));process.exit(0)
}
if(process.argv.includes('--still')){fs.writeFileSync('Sandrone_Fagio_V7.jpg',frame('skill3_2',1.045,.51,true));process.exit(0)}
let ff=spawn('ffmpeg','-loglevel error -threads 2 -n -f image2pipe -vcodec mjpeg -r 60 -i - -c:v libx264 -threads 4 -preset veryfast -pix_fmt yuv420p -crf 15 -movflags +faststart Sandrone_Fagio_V7.mp4'.split(' '),{stdio:['pipe','inherit','inherit']})
for(let i=0;i<420;i++){
 let t=i<180?(i-30)/60:(i-180)/120
 let idle=t<0||t>2
 if(!ff.stdin.write(frame(idle?'idle':'skill3_2',t<0?t+2.7:t>2?t-2:t,(i<180?i/180:(i-180)/240),i>=180)))await once(ff.stdin,'drain')
 if(i%60===0)console.log(i)
}
ff.stdin.end();let [code]=await once(ff,'exit');process.exitCode=code

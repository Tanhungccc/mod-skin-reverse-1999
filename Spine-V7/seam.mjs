import * as sp from '@esotericsoftware/spine-core'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {loadImage,createCanvas} from '@napi-rs/canvas'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const atlas=new sp.TextureAtlas(fs.readFileSync('sandrone.atlas','utf8')),sk=new sp.Skeleton(new sp.SkeletonJson(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(JSON.parse(fs.readFileSync('sandrone.json'))))
let texture=await loadImage('sandrone.png'),surf=createCanvas(420,400),g=surf.getContext('2d')
let canvas=createCanvas(2048,4096),sampler=canvas.getContext("2d");sampler.drawImage(texture,0,0);let px=sampler.getImageData(0,0,2048,4096).data
let frames=0,disconnected=[],total=0
for(let name of ['skill3','skill3_1','skill3_2'])for(let i=0;i<=120;i++){
 let a=sk.data.findAnimation(name)
 sk.setToSetupPose();a.apply(sk,0,i/60,false,[],1,sp.MixBlend.setup,sp.MixDirection.mixIn);sk.updateWorldTransform(sp.Physics.update)
 if(sk.findSlot('hull').color.a<.02)continue
 const sh=sk.findBone('joint'),x0=240-sh.worldX,y0=200+sh.worldY
 g.resetTransform();g.clearRect(0,0,420,400)
 let mask=new Uint8Array(420*400); for(let n of ['hull','joint','elbow','palm','hinge','wristBolt']){
 let slot=sk.findSlot(n),b=slot.bone,att=slot.getAttachment(),r=att.region
 if(att instanceof sp.RegionAttachment){
 g.setTransform(b.a,-b.c,-b.b,b.d,x0+b.worldX,y0-b.worldY)
 g.drawImage(texture,r.x,r.y,r.width,r.height,att.x-att.width/2,-att.y-att.height/2,att.width,att.height)
 }else{
 let vs=new Float32Array(att.worldVerticesLength);att.computeWorldVertices(slot,0,vs.length,vs,0,2);let uv=att.regionUVs
 g.resetTransform()
 for(let l=0;l<att.triangles.length;l+=3){
 let [p,q,z]=att.triangles.slice(l,l+3).map(v=>v*2)
 const point=k=>[vs[k]+x0,y0-vs[k+1]]
 let [x,y]=point(p),[X,Y]=point(q),[U,V]=point(z)
 if(Math.min(x,X,U)>328||Math.max(x,X,U)<0||Math.min(y,Y,V)>370||Math.max(y,Y,V)<0)continue
 let ax=X-x,ay=Y-y,bx=U-x,by=V-y,d=ax*by-ay*bx
 for(let j=Math.floor(Math.min(y,Y,V));j<=Math.ceil(Math.max(y,Y,V));j++){
 for(let k=Math.floor(Math.min(x,X,U));k<=Math.ceil(Math.max(x,X,U));k++){
 let e=((k+.5-x)*by-(j+.5-y)*bx)/d,f=(ax*(j+.5-y)-ay*(k+.5-x))/d,m=1-e-f
 if(m<0||e<0||f<0)continue
 let sx=Math.floor(r.x+r.width*(uv[p]*m+uv[q]*e+uv[z]*f)),sy=Math.floor(r.y+r.height*(uv[p+1]*m+uv[q+1]*e+uv[z+1]*f))
 if(px[(sy*2048+sx)*4+3]>115)if(k>=0&&k<420&&j>=0&&j<400)mask[j*420+k]=1
 }
 }
 }
 }
 }
 let data=g.getImageData(0,0,420,400).data,queue=[],mark=new Uint8Array(420*400)
 const project=p=>Math.round(p.x+x0)+420*Math.round(y0-p.y)
 let start=project(sk.findBone('hull').localToWorld({x:0,y:70})),end=project(sk.findBone('palm').localToWorld({x:-9,y:16}))
 queue.push(start);mark[start]=1
 for(let j=0;j<queue.length&&!mark[end];j++)for(let l of [-420,420,-1,1]){
 let u=queue[j]+l;if(!mark[u]&&(mask[u]||data[u*4+3]>115)){queue.push(u);mark[u]=1}
 }
 if(!mark[end])disconnected.push([name,i]);frames++
}
console.log(JSON.stringify({frames,disconnected},null,2))
if(disconnected.length)process.exitCode=1

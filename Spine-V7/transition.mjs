import {createCanvas,loadImage,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const base=process.argv[2]||'../v6'
const data=JSON.parse(fs.readFileSync(base+'/sandrone.json')),S=data.skins[0].attachments
let atlas=fs.readFileSync(base+'/sandrone.atlas','utf8').trimEnd()+'\n\nsteps.png\nsize: 2048,1024\nfilter: Linear,Linear\npma: false\n'
const sheet=await loadImage('cels.png'),page=createCanvas(2048,1024),ctx=page.getContext('2d')
const bone=(name,parent,x=0,y=0)=>data.bones.push({name,parent,x,y})
const slot=(name,parent,att,anchor='twirl')=>{
 data.slots.splice(data.slots.findIndex(s=>s.name===anchor),0,{name,bone:parent,attachment:name,color:'ffffff00'})
 S[name]={[name]:att}
}
const nu=z=>+z.toFixed(6)
const pose=(i)=>'approach'+i
bone('balance','root')
const held=[0,1,2,3,4,5,6,7]
const scale=[.899,.899,.898,.893,.808,.808,.808,.808]
const landmarks=[[206,84],[191,85],[189,95],[172,110],[190,100],[193,102],[194,101],[185,104]]
// Cut a cavity in the rear lining only. The stool remains separate from the actor.
const openings=['M197 327Q215 333 241 330L244 357L248 395L236 410H199Z','M176 329L230 330L235 360L246 404L170 412Z','M180 330H230L232 356L256 419H159Z','M157 336L236 338L235 363L258 432H132Z']
const shinCut='M0 394 L109 273 L139 286 Q150 295 144 316 L108 363 L86 435 H0Z'
let parts=[]
for(let i of held){
 let c=createCanvas(384,512),b=c.getContext('2d')
 b.drawImage(sheet,(i%4)*384,Math.floor(i/4)*512,384,512,0,0,384,512)
 let a=b.getImageData(0,0,384,512)
 for(let k=3;k<a.data.length;k+=4)a.data[k]=Math.min(255,Math.max(0,(a.data[k]-16)*1.09))
 b.putImageData(a,0,0)
 if(i<2){
  let p=i===0?'M51 178 H117 Q147 175 158 209 L147 224 L134 259 L104 279 H55Z':'M60 133 H132 L143 177 L144 201 L128 218 H60Z'
  let wrist=createCanvas(132,164),d=wrist.getContext('2d')
  d.translate(-45,-124);d.clip(new Path2D(p));d.drawImage(c,0,0)
  let tx=1552+143*i;ctx.drawImage(wrist,tx,210)
  atlas+='sleeve'+i+'\n  bounds: '+[tx,210,132,164]+'\n'
  b.save();b.globalCompositeOperation='destination-out'
  b.fill(new Path2D(i===0?'M51 173H109L140 225L134 250L109 277H55Z':'M50 119H114L123 202L111 227H50Z'));b.restore()
 }
 if(i===5){
  let f=createCanvas(170,179),d=f.getContext('2d')
  d.translate(0,-260);d.clip(new Path2D('M0 394L104 283Q129 255 159 277L160 302Q138 333 114 345L78 373L65 434H0Z'));d.drawImage(c,0,0)
  ctx.drawImage(f,1552,4);atlas+='ankleCel\n  bounds: 1552,4,170,179\n'
  b.save();b.globalCompositeOperation='destination-out';b.fill(new Path2D(shinCut));b.restore()
  // Rounded cap underneath the moving leg
  b.save();b.fillStyle='#ffe6d7';b.beginPath();b.ellipse(145,289,16,16,0,0,Math.PI*2);b.fill();b.restore()
 }
 if(i>=4){b.save();b.globalCompositeOperation='destination-out';b.fill(new Path2D(openings[i-4]));b.restore()}
 const n=pose(i),u=i%4*384,v=(i>>2)*512
 ctx.drawImage(c,u,v)
 atlas+=n+'\n  bounds: '+[u+2,v+2,380,508]+'\n'
 let [x,y]=landmarks[i],q=scale[i]
 // Intrinsic dimensions only. No per-frame x/y scaling of the character.
 parts.push({path:n,width:380*q,height:508*q,x:(192-x)*q,y:(y-256)*q})
}
slot('pass','balance',parts[0])
for(let i=1;i<8;i++)S.pass[pose(i)]=parts[i]
const k=scale[5]
bone('swing','balance',(143-193)*k,(102-290)*k)
slot('swing','swing',{path:'ankleCel',x:(85-143)*k,y:(290-349.5)*k,width:170*k,height:179*k})
for(let i=0;i<2;i++){
 let x=i?134:141,y=i?192:207
 bone('pour'+i,'balance',(x-landmarks[i][0])*scale[i],(landmarks[i][1]-y)*scale[i])
 slot('pour'+i,'pour'+i,{path:'sleeve'+i,width:132*scale[i],height:164*scale[i],x:(111-x)*scale[i],y:(y-206)*scale[i]})
}
bone('porcelainLight','balance',-78,-69)
slot('china','porcelainLight',{path:'star',width:39,height:47})
slot('gleam','porcelainLight',{path:'veil',width:83,height:74})
for(let s of data.slots)if(['china','gleam'].includes(s.name))s.blend='additive'
const idle=data.slots.slice(data.slots.findIndex(s=>s.name==='headwear_back'),data.slots.findIndex(s=>s.name==='front_hair')+1).map(s=>s.name)
const original=JSON.parse(fs.readFileSync(base+'/sandrone.json'))
const remove=['turn','lining','foldNear','foldFar','shinNear','shinFar','twirl']
data.slots=data.slots.filter(s=>!remove.includes(s.name))
for(let n of remove)delete S[n]
const ease=(t,a,b)=>{let u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const interpolate=(t,l)=>{let p=l[0];for(let q of l.slice(1)){if(q[0]>=t){let u=Math.min(1,Math.max(0,(t-p[0])/(q[0]-p[0])));return p[1]+(q[1]-p[1])*u}p=q}return p[1]}
const xTrack=[[0,-17],[3,-15],[6,-15],[9,-18],[12,-21],[15,-24],[18,-20],[21,-14],[26,-11],[33,-12],[37,-13]]
const yTrack=[[0,371],[3,369],[6,369],[8,369],[10,361],[12,353],[15,351],[17,343],[19,338],[21,340],[26,344],[31,343],[35,341]]
const timeline=[3,6,9,12,16,20,27,31,35]
for(let [key,anim] of Object.entries(data.animations)){
 if(!key.startsWith('skill3'))continue
 let {slots:s,bones:b}=anim
 for(let n of remove)delete s[n]
 for(let n of ['hip','chest','head','arm_L','arm_R','elbow_L','elbow_R','tail_L','tail_R',...remove])delete b[n]
 b.sit=structuredClone(original.animations[key].bones.sit)
 // The seated stance after weight transfer stays the original V5.
 
 let t=0
 let put=(n,type,x,y,stepped=false)=>{
  let q=type==='alpha'?s:b;q[n]??={}
  if(!t)q[n][type]=[]
  const v={time:nu(stepped&&t>0?t-1/120:t),...(y==null?{value:nu(x)}:{x:nu(x),y:nu(y)})}
  if(stepped)v.curve='stepped'
  q[n][type].push(v)
 }
 const alpha=(n,z,step=false)=>put(n,'alpha',z,null,step),move=(n,x,y)=>put(n,'translate',x,y),rot=(n,z)=>put(n,'rotate',z)
 let prev=-3,swaps=[]
 for(let frame=0;frame<=120;frame++){
  t=frame/60
  const out=frame>80,u=out?(120-frame)*1.06:frame
  let i=timeline.filter(z=>u>=z).length-1,stand=i<0,sit=i===8,cel=!stand&&!sit
  const e=(l,h)=>ease(u,l,h),g=(p,w)=>Math.exp(-(((u-p)/w)**2))
  for(let n of idle)alpha(n,+stand,true)
  alpha('seat',+sit,true);alpha('pass',+cel,true);alpha('swing',+(i===5),true)
  if(cel&&i!==prev)swaps.push({time:nu(t-1/120),name:i===0?'pass':pose(i)})
  prev=i
  move('balance',interpolate(u,xTrack),interpolate(u,yTrack))
  // Small anticipation in real joints before the first breakdown
  rot('head',-1.9*e(0,4));rot('arm_L',-4*e(0,4));rot('arm_R',4*e(0,4))
  let swing=out?interpolate(u,[[19,37],[21,28],[24,14],[27,17]]):interpolate(u,[[19,39],[20,30],[21,17],[22,6],[23,-2],[24,-4],[25,-2],[26,4],[27,11]])
  rot('swing',swing)
  alpha('pour0',+(i===0),true);alpha('pour1',+(i===1),true)
  rot('pour0',-49*e(2.8,6.1));rot('pour1',30-45*e(5,9))
  alpha('gleam',.65*g(8.6,1.45));alpha('china',.97*g(8.7,1.12))
  move('porcelainLight',-9+18*e(6,9),-8+13*e(6,10))
  rot('porcelainLight',-26+43*e(6,11))
  let seatX=interpolate(u,[[1,132],[7,122],[11,84],[14,36],[17,-9],[20,-7],[27,-6],[34,-4]])
  let seatY=interpolate(u,[[1,-27],[8,2],[12,10],[15,8],[18,3],[20,2],[24,8],[34,7]])
  move('summon',seatX,seatY)
  alpha('ottoman',sit?0:e(2,8),true)
  let sz=.1+.9*e(1,9)+.035*g(10,2)
  put('summon','scale',sz,sz)
  rot('summon',-4*(1-e(2,15)))
  alpha('ripple',.33*e(1,8)*(1-e(9,18)));rot('ripple',6-11*e(1,18))
  move('ripple',15-20*e(1,16),-86+134*e(1,20))
 }
 s.pass.attachment=swaps
}
fs.writeFileSync('steps.png',page.toBuffer('image/png'))
fs.writeFileSync('sandrone.json',JSON.stringify(data))
fs.writeFileSync('sandrone.atlas',atlas)

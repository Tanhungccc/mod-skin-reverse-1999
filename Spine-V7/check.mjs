import * as sp from '@esotericsoftware/spine-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read=n=>JSON.parse(fs.readFileSync(n,'utf8'))
let atlas=new sp.TextureAtlas(fs.readFileSync('sandrone.atlas','utf8')),png=fs.readFileSync('sandrone.png')
let json=new sp.SkeletonJson(new sp.AtlasAttachmentLoader(atlas)),d=json.readSkeletonData(read('sandrone.json')),sk=new sp.Skeleton(d)
assert.equal(png.readUInt32BE(16),2048);assert.equal(png.readUInt32BE(20),4096)
for(let [idx,r] of atlas.regions.entries()){
 assert(r.x>=0&&r.y>=0&&r.x+r.width<=2048&&r.y+r.height<=r.page.height)
 for(let a of atlas.regions.slice(0,idx))assert(a.page!==r.page||a.x+a.width<=r.x||a.y+a.height<=r.y||r.x+r.width<=a.x||r.y+r.height<=a.y)
}
const ref=read('reference.json'),timeline=read('timing.json')
sk.setToSetupPose();sk.updateWorldTransform(sp.Physics.update)
let err=0
for(const [name,w] of Object.entries(ref.setup)){
 const b=sk.findBone(name);assert(b,name)
 const target=[w.x,w.y,w.scaleX,w.scaleY,w.rotation]
 const vals=[b.worldX,b.worldY,Math.hypot(b.a,b.c),Math.hypot(b.b,b.d),Math.atan2(b.c,b.a)*180/Math.PI]
 let delta=vals.map((v,i)=>Math.abs(i===4?((v-target[i]+1260)%360)-180:v-target[i]))
 err=Math.max(err,...delta);assert(err<.001,name)
}
for(const n of ['scope','mark'])assert.equal(sk.findSlot(n),null)
assert.equal(atlas.findRegion('bracket'),null)
let stands=0,turns=0,seated=0,maxClockError=0;assert(!sk.findSlot('lock'));let errTarget=0,errArc=0,paths=0,flipped={},jointChecks=0
let coupled=0,helix=new Set(),drift=0, count=0,flips=0,tris=0,beams=0,tests={}
for(let a of d.animations){
 let k=a.name;assert(ref.clips.includes(k))
 if(timeline[k])assert(Math.abs(timeline[k].motion-a.duration)<.0001,k)
 let frames=0
 for(let i=0;i<=Math.ceil(a.duration*60);i++){
  let t=Math.min(i/60,a.duration)
  sk.setToSetupPose();a.apply(sk,0,t,false,[],1,sp.MixBlend.setup,sp.MixDirection.mixIn);sk.updateWorldTransform(sp.Physics.update)
  for(let s of sk.slots){
   const att=s.getAttachment(),mesh=att instanceof sp.MeshAttachment,v=new Float32Array(mesh?att.worldVerticesLength:8)
   if(mesh)att.computeWorldVertices(s,0,v.length,v,0,2);else att.computeWorldVertices(s,v,0,2)
   assert(v.every(Number.isFinite)&&att.uvs.every(Number.isFinite)&&Number.isFinite(s.color.a)&&s.color.a>=-1e-5&&s.color.a<=1.00001,k)
   if(mesh)for(let l=0;l<att.triangles.length;l+=3){
    let p=2*att.triangles[l],q=2*att.triangles[l+1],r=2*att.triangles[l+2],det=x=>(x[q]-x[p])*(x[r+1]-x[p+1])-(x[q+1]-x[p+1])*(x[r]-x[p])
    if(det(v)*det(att.regionUVs)>=0){flips++;flipped[s.data.name]=(flipped[s.data.name]||0)+1}
    tris++
   }
  }
  if(!k.startsWith('skill3'))for(let n of ['hull','joint','elbow','blue','flash','seat','hinge','wristBolt','helix'])assert(sk.findSlot(n).color.a<.00001,k+n)
  if(k.startsWith('skill3')){
   const alpha=n=>sk.findSlot(n).color.a
   let standing=alpha('face')>.999,posing=alpha('pass')>.999,sitting=alpha('seat')>.999
   assert(standing+posing+sitting===1,'one pose '+t)
   if(standing)stands++;if(posing)turns++;if(sitting)seated++
   if(t===0||t>=1.97)assert(standing&&alpha('ottoman')<.001)
   if(posing){assert.equal(sk.findSlot('pass').getAttachment().region.page.name,'steps.png');assert.equal(alpha('swing')>.5,sk.findSlot('pass').getAttachment().region.name==='approach5')}
   for(let n of ['hip','balance','swing','pour0','pour1']){let p=sk.findBone(n);assert(p.scaleX===1&&p.scaleY===1,n)}
   if(t>=.618&&t<=1.415)assert(sitting&&sk.findSlot('seat').getAttachment().region.name==='azur','seated pose')
   let wheel=sk.findBone('clock'),origin=sk.findBone('gate')
   maxClockError=Math.max(maxClockError,Math.hypot(wheel.worldX-origin.worldX,wheel.worldY-origin.worldY));assert(maxClockError<.001)
   if(t>=1.96)for(let n of ['hull','joint','elbow','blue','flash','helix','gate_gold','strike'])assert(alpha(n)<.0001,n)
   for(let n=0;n<5;n++)for(let p=0;p<2;p++)assert(sk.findBone('digit'+n+'_'+p))

   for(let [part,n] of [['hinge','elbow'],['wristBolt','palm']]){
    let s=sk.findSlot(part);assert.equal(s.bone,sk.findBone(n));assert(Math.abs(alpha(part)-alpha(n))<.0001);jointChecks++
   }
   if(alpha('helix')>.01)helix.add(sk.findSlot('helix').getAttachment().region.name)
   if(t>=.7&&t<=1.39){
    // Check that the two ends of the rendered beam meet the physical anchors.
    const slot=sk.findSlot('blue'),beam=slot.getAttachment(),v=new Float32Array(8)
    beam.computeWorldVertices(slot,v,0,2)
    const ends=[0,1,2,3].map(i=>[v[2*i],v[2*i+1]]).sort((a,b)=>a[0]-b[0])
    for(const [name,q] of [['target',0],['gate',2]]){
     let b=sk.findBone(name)
     drift=Math.max(drift,Math.hypot((ends[q][0]+ends[q+1][0])/2-b.worldX,(ends[q][1]+ends[q+1][1])/2-b.worldY))
    }
    assert(drift<.001,'beam offset '+drift)
    assert(sk.findBone('emitter').parent.data.name==='palm')
    let end=sk.findBone('target')
    errTarget=Math.max(errTarget,Math.hypot(end.worldX+750*.72,end.worldY-386*.72))
    assert(errTarget<.003,String(errTarget))
    if(t>=.7&&t<1.28)for(let n=0;n<4;n++){
     let p=sk.findSlot('petal'+n),b=sk.findSlot('arc'+n),a=p.getAttachment(),r=b.bone,tip={x:a.x-a.width*(305/314-.5),y:0}
     assert(b.color.a>.4)
     p.bone.localToWorld(tip)
     let src=r.localToWorld({x:480,y:80}),dest=r.localToWorld({x:-480,y:-187})
     errArc=Math.max(errArc,Math.hypot(src.x-tip.x,src.y-tip.y),Math.hypot(dest.x-end.worldX,dest.y-end.worldY))
     assert(errArc<.02,'arc '+errArc)
     paths++
    }
    coupled++
   }
  }
  count++;frames++
 }
 if(k.startsWith('skill3'))for(let t of timeline[k].hits){
  sk.setToSetupPose();a.apply(sk,0,t,false,[],1,sp.MixBlend.setup,sp.MixDirection.mixIn);sk.updateWorldTransform(sp.Physics.update)
  assert(sk.findSlot('blue').color.a>.98&&sk.findBone('emitter').a>0&&sk.findSlot('hull').color.a>.98,k);beams++
 }
 tests[k]={duration:+a.duration.toFixed(4),frames}
}
const missing=ref.clips.filter(n=>!d.findAnimation(n))
console.log(JSON.stringify({testedRuntime:'Spine Core 4.2.121 JS',liveClientTested:false,release:'OFFLINE_ONLY',bones:d.bones.length,slots:d.slots.length,regions:atlas.regions.length,setupAnchors:Object.keys(ref.setup).length,maxWorldSetupError:err,stands,turns,seated,maxClockError,frames:count,triangles:tris,meshFlipsOrCollapsed:flips,laserPeaks:beams,beamEndpointSamples:coupled,flipped,paths,errArc,jointChecks,maxBeamOffset:drift,maxTargetDrift:errTarget,chargeBar:false,helixFrames:helix.size,tests,missing},null,2))
assert.equal(flips,0);assert.equal(beams,12);assert.equal(helix.size,16)

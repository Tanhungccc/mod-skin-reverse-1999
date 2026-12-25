import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as sp from '@esotericsoftware/spine-core'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const other=process.argv[2]||'../v6'
const read=d=>JSON.parse(fs.readFileSync(d+'/sandrone.json'))
const j=read('.'),prev=read(other)
const atlas=new sp.TextureAtlas(fs.readFileSync('sandrone.atlas','utf8')),sk=new sp.Skeleton(new sp.SkeletonJson(new sp.AtlasAttachmentLoader(atlas)).readSkeletonData(j))
const hash=d=>createHash('sha256').update(fs.readFileSync(d+'/sandrone.png')).digest('hex')
assert.equal(hash('.'),hash(other))
assert.equal(atlas.pages.length,2)
for(let p of atlas.pages){
 const bytes=fs.readFileSync(p.name);assert.equal(bytes.readUInt32BE(16),p.width);assert.equal(bytes.readUInt32BE(20),p.height)
}
let samples=0,unchanged=0,poses=new Set(),controls=['hip','balance','pour0','pour1','swing']
for(let [name,a] of Object.entries(j.animations)){
 let b=prev.animations[name]
 if(!name.startsWith('skill3')){assert.deepEqual(a,b);unchanged++;continue}
 for(let n of ['seat','legs','tea','hood','silk','sit','guardian','elbow','wristBolt','tails','joint','palm','emitter','gate','line','spiral'])assert.deepEqual(a.bones[n],b.bones[n])
 for(let n of ['gate_gold','helix','blue','strike','arc0','arc1','arc2','arc3'])assert.deepEqual(a.slots[n],b.slots[n])
 const alpha=n=>sk.findSlot(n).color.a
 for(let i=0;i<=240;i++){
  const t=i/120
  sk.setToSetupPose();sk.data.findAnimation(name).apply(sk,0,t,false,[],1,sp.MixBlend.setup,sp.MixDirection.mixIn)
  sk.updateWorldTransform(sp.Physics.update)
  const on=n=>alpha(n)>.999
  assert.equal(+on('face')+on('seat')+on('pass'),1)
  const cel=on('pass')?sk.findSlot('pass').getAttachment().region.name:''
  if(cel)poses.add(cel)
  for(let [n,k] of [['swing',5],['pour0',0],['pour1',1]])assert.equal(on(n),cel==='approach'+k)
  for(let n of controls){const b=sk.findBone(n);assert.equal(b.scaleX,1);assert.equal(b.scaleY,1)}
  assert.equal(sk.findBone('balance').rotation,0)
  if(t===0||t===2)assert(on('face')&&alpha('ottoman')===0)
  if(t>=.6&&t<=1.433)assert(on('seat')&&alpha('ottoman')===0)
  samples++
 }
}
assert.equal(poses.size,8)
console.log(JSON.stringify({originalAtlasPageSHA256:hash('.'),unmodifiedOtherClips:unchanged,poses:[...poses],samples,samplingHz:120,singleVisiblePose:true,scaleXY:[1,1],controls,wholeBodyTurnDegrees:0,liveTest:false},null,2))

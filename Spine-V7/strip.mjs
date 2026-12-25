import fs from 'node:fs'
import {createCanvas,loadImage} from '@napi-rs/canvas'
const base=await loadImage('poses.jpg'),plate=createCanvas(1608,490),d=plate.getContext('2d')
d.fillStyle='#ac986d';d.fillRect(0,0,1608,490)
for(let [n,k] of [0,2,4,7,10].entries()){
 d.drawImage(base,(k%4)*360+20,Math.floor(k/4)*490,320,490,n*322,0,320,490)
}
fs.writeFileSync('Sandrone_Transition_V7.jpg',plate.toBuffer('image/jpeg',96))

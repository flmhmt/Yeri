t.set_default_timeout(25000)
synth="""async (vertical=false)=>{
const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),c=make(vertical?500:1300,vertical?1300:500),d=c.getContext('2d')
let seed=73,r=()=> (seed=seed*16807%2147483647)/2147483647
for(let i=0;i<4400;i++){d.fillStyle='#'+Math.floor(r()*16777216).toString(16).padStart(6,'0');d.fillRect(r()*c.width,r()*c.height,5+r()*33,4+r()*32)}
let files=[]
for(let i=0;i<3;i++){let q=make(vertical?500:600,vertical?600:500);q.getContext('2d').drawImage(c,vertical?0:-350*i,vertical?-350*i:0);files.push(await new Promise(a=>q.toBlob(a,'image/jpeg',.95)))}
window.synth=files
return new Promise(yes=>{let w=new Worker('stitch8.js');w.onmessage=e=>{if(e.data.progress)return;let z=e.data.result;yes(z?[z.scores,z.weak,z.gaps,z.mats[1]]:e.data.error);w.terminate()};w.onerror=e=>yes(String(e.message));w.postMessage({seq:1,files,axis:vertical?'down':'right',changes:[]})})
}"""
for vertical in [False,True]:
 result=t.evaluate(synth,vertical)
 print(result)
 assert not result[1] and min(result[0][1:])>14

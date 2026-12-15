import struct,base64,json,math
t.set_default_timeout(26000)
def lab(a):t.locator('[data-lab="'+a+'"]:visible').first.click()
def sample(mode,i):
 raw=t.evaluate("""([mode,i])=>{
 let c=document.createElement('canvas');c.width=600;c.height=i>=2?600:800
 let d=c.getContext('2d')
 function ellipse(x,y,a,b,r,color){d.fillStyle=color;d.beginPath();d.ellipse(x,y,a,b,r,0,7);d.fill()}
 function grad(a,b,cols){let g=d.createLinearGradient(a,0,b,0);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g}
 const dark=grad(80,520,['#041b1f','#387571','#9ab2a1','#316b62','#194441','#0d3730','#092020'])
 const brass=grad(273,323,['#a56224','#ecc56b','#ffefb2','#966729','#b4793f'])
 const clay=grad(155,445,['#a75b37','#de916d','#f6ad83','#cc7953','#853b26'])
 if(mode==='lamp'){
 if(i>=2)ellipse(300,300,250,250,0,dark)
 else {
 d.fillStyle=brass;d.fillRect(291,85,18,650);d.fillRect(274,278,52,58)
 d.fillStyle=dark;d.beginPath();d.roundRect(118,703,364,54,[44,44,8,8]);d.fill()
 d.fillStyle=brass;d.fillRect(118,741,364,10)
 d.fillStyle=dark;d.beginPath();d.moveTo(70,293+i*7);d.bezierCurveTo(73,14,527,14,530,293+i*7);d.closePath();d.fill()
 d.fillStyle='#b48942';d.fillRect(70,284+i*7,460,9)
 }
 }else{
 for(let j=0;j<8;j++){
 let x=300+(j%2?1:-1)*(130-10*j)*(i?.76:1),y=510-60*j
 d.strokeStyle='#2f5330';d.lineWidth=5;d.beginPath();d.moveTo(300,623);d.quadraticCurveTo(310,y+30,x,y);d.stroke()
 ellipse(x,y,116-j*4,42,j%2?-.57:.57,grad(x-85,x+85,['#153722','#5a873a','#1b5732']))
 }
 d.fillStyle=clay;d.beginPath();d.moveTo(156,580);d.lineTo(444,580);d.lineTo(405,780);d.lineTo(195,780);d.fill()
 d.fillRect(142,556,316,42)
 }
 return c.toDataURL().split(',')[1]}""",[mode,i])
 return dict(name=mode+str(i)+'.png',mimeType='image/png',buffer=base64.b64decode(raw))
for mode in ('lamp','plant'):
 press('atelier')
 t.locator('#shots').set_input_files([sample(mode,i) for i in range(4 if mode=='lamp' else 2)])
 if mode=='lamp':
  t.select_option('#side2','4');t.select_option('#side3','5')
 t.select_option('#shape',mode)
 if mode=='plant':
  t.fill('#pot','30');t.locator('#pot').scroll_into_view_if_needed();snap('pot6')
 t.fill('#modelName','Masa lambası' if mode=='lamp' else 'Saksılı bitki')
 t.fill('#dim0','32');t.fill('#dim1','50');t.fill('#dim2','32')
 lab('make');t.wait_for_selector('#modelview');snap(mode+'6')
 with t.expect_download() as dl:lab('export')
 data=dl.value.path().read_bytes()
 size=struct.unpack_from('<I',data,12)[0]
 meta=json.loads(data[20:20+size]);blob=memoryview(data)[28+size:]
 mesh=meta['meshes'][0]['primitives'][0]
 extra=meta['nodes'][0]['extras']
 assert extra['mode']==mode
 p=meta['accessors'][mesh['attributes']['POSITION']]
 v=meta['bufferViews'][p['bufferView']];offset=v.get('byteOffset',0)
 points=list(struct.iter_unpack('<fff',blob[offset:offset+v['byteLength']]))
 assert all(math.isfinite(x) for pt in points for x in pt)
 for a,b,cm in zip(p['min'],p['max'],[32,50,32]):assert abs((b-a)*100-cm)<.005
 print(mode, len(data),p['count'],'verts',meta['accessors'][mesh['indices']]['count']//3,'triangles')
 rows={round((y+.25)*200) for x,y,z in points}
 assert len(rows)==101
 if mode=='lamp':
  stem=[math.hypot(x,z) for x,y,z in points if -.13<y<.02]
  assert min(stem)>.005 and max(stem)<.008
  assert max(stem)-min(stem)<.0009
 else:
  assert not any(.108<x<.13 and -.09<y<-.081 for x,y,z in points)
  assert max(z for x,y,z in points if y<-.17)-min(z for x,y,z in points if y<-.17)>.18
 t.mouse.move(195,275);t.mouse.down();t.mouse.move(101,260,steps=5);t.mouse.up();snap(mode+'Turn6')
 lab('end')

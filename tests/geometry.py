# Distinct orthographic product photos on a uniform background, in cm at 10 px/cm.
import base64,json,struct
def lab(action):
 t.locator('[data-lab="'+action+'"]:visible').first.click()
def synth(w,h,color):
 data=t.evaluate("""([w,h,color])=>{
 const canvas=document.createElement('canvas')
 canvas.width=w+80;canvas.height=h+80
 const g=canvas.getContext('2d')
 g.fillStyle='#fff';g.fillRect(0,0,w+80,h+80)
 g.fillStyle=color;g.fillRect(40,40,w,h)
 return canvas.toDataURL()
 }""",[w,h,color])
 return dict(name=color[1:]+'.png',mimeType='image/png',buffer=base64.b64decode(data.split(',')[1]))
t.set_default_timeout(18000)
photos=[synth(400,300,'#c86131'),synth(55,300,'#8a3019'),synth(400,300,'#37634c'),synth(55,300,'#7d6141'),synth(400,55,'#5d7752'),synth(400,55,'#ce8845')]
for count in (2,6):
 press('atelier')
 t.locator('#shots').set_input_files(photos[:count])
 t.wait_for_selector('.shot')
 assert [float(t.input_value('#dim'+str(i))) for i in range(3)]==[40,30,5.5]
 assert t.locator('#lab').inner_text().find('otomatik silindi')>=0
 t.select_option('#shape','box' if count==2 else 'hull')
 lab('make');t.wait_for_selector('#modelview')
 snap('solid'+str(count))
 with t.expect_download() as dl:lab('export')
 data=dl.value.path().read_bytes()
 assert struct.unpack_from('<4sII',data)==(b'glTF',2,len(data))
 header=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
 pos=header['accessors'][header['meshes'][0]['primitives'][0]['attributes']['POSITION']]
 assert all(abs((b-a)*100-size)<.001 for a,b,size in zip(pos['min'],pos['max'],[40,30,5.5]))
 assert len(header['nodes'][0]['extras']['estimated'])==6-count
 assert 'bufferView' in header['images'][0]
 print(count, 'views OK', pos['count']//3 if 'indices' not in header['meshes'][0]['primitives'][0] else header['accessors'][header['meshes'][0]['primitives'][0]['indices']]['count']//3,'triangles')
 lab('end')

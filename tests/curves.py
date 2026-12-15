import json,struct,math
t.set_default_timeout(25000)
def lab(a):t.locator('[data-lab="'+a+'"]:visible').first.click()
for mode,photo,quality in [('cloth','tisort','high'),('watch','saat','high'),('cloth','tisort','balanced')]:
 press('atelier')
 t.locator('#shots').set_input_files(['assets/'+photo+'.png']*2)
 t.select_option('#side1','2')
 t.select_option('#shape',mode)
 t.select_option('#meshQuality',quality)
 assert t.locator('#relief').is_visible()
 t.fill('#modelName','Kumaş örneği' if mode=='cloth' else 'Oval saat')
 t.fill('#relief','85')
 if mode=='watch':t.fill('#dim0','7');t.fill('#dim1','4.4');t.fill('#dim2','1.3')
 snap('form'+mode)
 lab('make');t.wait_for_selector('#modelview');snap(mode+quality)
 with t.expect_download() as dl:lab('export')
 data=dl.value.path().read_bytes()
 assert len(data)<25000000
 n=struct.unpack_from('<I',data,12)[0]
 meta=json.loads(data[20:20+n]);blob=memoryview(data)[28+n:]
 mesh=meta['meshes'][0]['primitives'][0]
 extra=meta['nodes'][0]['extras']
 assert extra['quality']==quality and extra['mode']==mode
 def buf(idx):
  v=meta['bufferViews'][idx];i=v.get('byteOffset',0)
  return blob[i:i+v['byteLength']]
 texture=buf(meta['images'][0]['bufferView'])
 assert struct.unpack_from('>II',texture,16)==((3072,2304) if quality=='high' else (2048,1536))
 idx=meta['accessors'][mesh['indices']]
 p=meta['accessors'][mesh['attributes']['POSITION']]
 assert idx['count']>20000 and p['count']>10000
 points=list(struct.iter_unpack('<fff',buf(p['bufferView'])))
 assert all(math.isfinite(v) for pt in points for v in pt)
 assert len(set(round(pt[2],5) for pt in points))>50
 for a,b,size in zip(p['min'],p['max'],extra['sizeCm']):assert abs((b-a)*100-size)<.005
 print(mode,quality,len(data),'bytes',idx['count']//3,'triangles',p['count'],'vertices',extra['sizeCm'])
 lab('keep');t.wait_for_selector('[data-lab="delete"]');lab('end');press('models')
 t.locator('.saved').first.click();t.wait_for_selector('#modelview')
 snap(mode+quality+'load')
 if mode=='watch':
  t.mouse.move(180,255);t.mouse.down();t.mouse.move(132,225,steps=6);t.mouse.up();snap('watchTurn')
 lab('end')

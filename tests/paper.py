t.set_default_timeout(18000)
def rr(a):t.locator('[data-r="'+a+'"]:visible').first.click()
def first(a):t.locator('[data-r^="'+a+'"]:visible').first.click()
def wait():
 t.locator('#labwait').wait_for(state='hidden');t.wait_for_timeout(200)
def fill(a,v):t.fill('#r'+a,str(v))
def upload(a,f):
 with t.expect_file_chooser() as fc:rr(a)
 fc.value.set_files('assets/'+f)
 wait()
def saved():
 rr('save');rr('copy');wait()
def exitDesign():
 rr('back');t.wait_for_selector('[data-r=base]')
import base64
press('rooms');rr('new');fill('s0',425);fill('s2',425);rr('create');wait();rr('view:0')
raw=t.evaluate("""()=>{
let c=document.createElement('canvas');c.width=c.height=200;let d=c.getContext('2d')
for(let x=0;x<200;x++){d.fillStyle='rgb('+x+',125,110)';d.fillRect(x,0,1,200)}
return c.toDataURL().split(',')[1]}""")
rr('paint')
with t.expect_file_chooser() as fc:rr('paper')
fc.value.set_files(dict(name='pattern.png',mimeType='image/png',buffer=base64.b64decode(raw)))
wait();fill('Tile',100);rr('coat');wait();rr('view:1');rr('paint');rr('continuePaper');wait()
assert t.input_value('#rTile')=='100'
rr('coat');wait()
def edge(face,x):
 rr('view:'+str(face));rr('extract')
 p=t.locator('#rPreview').evaluate('(c)=>c.getContext("2d").getImageData('+x+',Math.floor(c.height/2),1,1).data[0]')
 rr('dismiss');return p
def seam():
 a=edge(0,'c.width-1');b=edge(1,'0')
 print('Corner alignment',a,b);assert abs(a-b)<4 and 45<=a<=55
seam()
rr('view:4');rr('add');upload('glb','WaterBottle.glb');wait()
rr('adjust');assert float(t.input_value('#rH'))>0;rr('duplicate');wait();rr('layers');assert t.locator('.rLayer').count()==4;rr('dismiss')
saved();t.reload();press('rooms');first('open:');first('plan:');wait()
seam()
rr('layers');assert t.locator('.rLayer').count()==4;rr('dismiss')
rr('view:0');rr('add');upload('addPhoto','saat.png');rr('usePicture');wait()
rr('adjust');fill('W',35);fill('H',35);rr('applyObject');rr('save');rr('update');wait();exitDesign()
assert t.locator('.rCard').count()==1;first('plan:');wait();rr('layers');assert t.locator('.rLayer').count()==5
print('Wallpaper, GLB and picture persisted')

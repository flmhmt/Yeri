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
import base64,math
press('rooms');rr('new');fill('Name','Salon')
rr('shot:0');rr('camera')
t.wait_for_timeout(1400)
assert t.evaluate('document.querySelector("#rVideo")?.videoWidth>0')
t.evaluate('window.track=document.querySelector("#rVideo").srcObject.getVideoTracks()[0]')
rr('snap');t.wait_for_selector('#rPins')
assert t.evaluate('window.track.readyState')=='ended'
rr('useShot')
for i in range(4):
 raw=t.evaluate("""i=>{
 let c=document.createElement('canvas');c.width=800;c.height=600;let d=c.getContext('2d')
 d.fillStyle='rgb('+(60+i*35)+',90,80)';d.fillRect(0,0,400,600)
 d.fillStyle='rgb('+(60+i*35)+',150,90)';d.fillRect(400,0,400,600)
 return c.toDataURL().split(',')[1]}""",i)
 rr('shot:'+str(i))
 with t.expect_file_chooser() as fc:rr('album')
 fc.value.set_files(dict(name='corner.png',mimeType='image/png',buffer=base64.b64decode(raw)))
 wait();rr('useShot')
fill('Diag',850);rr('create');wait()
assert 'kapanmıyor' in t.inner_text('#toast')
fill('Diag',500);rr('create');wait();t.wait_for_selector('#rScene')
def colors():return t.locator('#rPreview').evaluate("""c=>{let d=c.getContext('2d'),pixel=t=>Array.from(d.getImageData(t*c.width,c.height/2,1,1).data).slice(0,3);return [pixel(.2),pixel(.8)]}""")
for i in range(4):
 rr('view:'+str(i));rr('extract')
 c=colors();print('corner',i,c)
 assert c==[[60+i*35,150,90],[60+(i+1)%4*35,90,80]]
 rr('dismiss')
rr('view:0');rr('paint');rr('tone:#ede6d6');t.select_option('#rWrap','4');t.wait_for_timeout(200);rr('coat');wait()
for i in range(4):
 rr('view:'+str(i));rr('extract');assert colors()==[[237,230,214]]*2;rr('dismiss')
rr('view:0');rr('add');rr('product:shelf');wait();rr('add');rr('product:lamba');wait();rr('layers');t.locator('[data-r^="choose:"]').last.click()
rr('adjust');fill('U',175);fill('V',140);rr('applyObject');rr('release')
rr('view:4');rr('add');rr('product:SheenChair');wait();rr('release')
rr('view:outside');snap('gallery7')
saved();rr('back');rr('clone');rr('back');rr('resumeForm');rr('back');rr('discard');first('open:');assert t.locator('.rCard').count()==1
print('four corners, camera, 4 walls, support, clone cancelled')

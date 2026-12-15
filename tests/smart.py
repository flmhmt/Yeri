# Two independent objects. Ask the local interactive model to remove only one.
import base64
t.set_default_timeout(20000)
def lab(a):t.locator('[data-lab="'+a+'"]:visible').first.click()
def cut(a):t.locator('[data-cut="'+a+'"]:visible').first.click()
raw=t.evaluate("""async()=>{
 let c=document.createElement('canvas');c.width=800;c.height=520
 let d=c.getContext('2d')
 d.fillStyle='#eee7dc';d.fillRect(0,0,800,520)
 for(let [i,n] of ['vazo','lamba'].entries()){let img=new Image();img.src=n+'.png';await img.decode();d.drawImage(img,20+400*i,80,360,360)}
 return c.toDataURL().split(',')[1]}""")
press('atelier')
t.locator('#shots').set_input_files([dict(name='objects.png',mimeType='image/png',buffer=base64.b64decode(raw))]*2)
lab('edit0');lab('contour');cut('reset');cut('smart');snap('smartBefore')
b=t.locator('#traceView').bounding_box()
tap(b['x']+b['width']/2-(b['width']-22)/4,b['y']+b['height']/2)
t.wait_for_selector('#labwait',state='hidden')
snap('smartAfter');print(t.inner_text('#toast'))
assert t.inner_text('[data-cut=preview]')=='Düzenle'
def rgb():
 return t.locator('#traceView').evaluate("""c=>{let d=c.getContext('2d'),q=(x)=>Array.from(d.getImageData(c.width/2+(c.width-22)*x,c.height/2,1,1).data);return [q(-.25),q(.25)]}""")
print(rgb())
assert rgb()[0][3]==0 and rgb()[1][3]==255
cut('undo');cut('preview');assert rgb()[0][3]==255

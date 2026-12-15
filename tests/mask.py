import base64
t.set_default_timeout(13000)
def lab(a):t.locator('[data-lab="'+a+'"]:visible').first.click()
def cut(a):t.locator('[data-cut="'+a+'"]:visible').first.click();t.wait_for_timeout(50)
im=t.evaluate("""()=>{let c=document.createElement('canvas');c.width=c.height=500;let d=c.getContext('2d');d.fillStyle='#d9cdbd';d.fillRect(0,0,500,500);d.fillStyle='#176c61';d.beginPath();d.arc(250,250,200,0,7);d.fill();d.fillStyle='#d9cdbd';d.fillRect(220,220,60,60);return c.toDataURL().split(',')[1]}""")
press('atelier')
t.locator('#shots').set_input_files([dict(name='disk.png',mimeType='image/png',buffer=base64.b64decode(im))]*2)
lab('edit0');lab('contour');t.wait_for_timeout(220)
b=t.locator('#traceView').bounding_box()
cx=b['x']+b['width']/2;cy=b['y']+b['height']/2;r=min(b['width']-22,b['height']-22)*.4
import math
for i in range(10):
 a=i*math.pi/5;tap(cx+r*math.cos(a),cy+r*math.sin(a))
snap('mask6')
cut('keep');cut('fill');tap(cx,cy);cut('preview');snap('cut6');cut('preview')
cut('erase');tap(cx,cy-r*.6);cut('paint');tap(cx,cy-r*.6);cut('undo')
cut('path')
for x,y in [(.31,.25),(.58,.25),(.58,.5),(.31,.5)]:tap(cx+x*r,cy+y*r)
cut('hole')
t.fill('#traceZoom','3');cut('pan')
t.mouse.move(cx,cy);t.mouse.down();t.mouse.move(cx-39,cy+14,steps=3);t.mouse.up();snap('zoom6');cut('fit');cut('done')
def result():
 return t.locator('#cutout canvas').evaluate("""e=>{let d=e.getContext('2d'),a=(x,y)=>d.getImageData(e.width*x,e.height*y,1,1).data[3];return [e.width,e.height,a(.5,.5),a(.5,.2),a(.5,.8),a(.72,.69)]}""")
v=result();print(v);assert abs(v[0]-400)<6 and v[2:]==[0,0,255,0]
lab('useMask');lab('edit0');assert result()==v
lab('contour');cut('reset');cut('cancel');assert result()==v
lab('contour');cut('paint');tap(cx,cy-r*.6);cut('done');assert result()[3]==255

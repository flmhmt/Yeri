t.set_default_timeout(10000)
def lab(name):t.locator('[data-lab="'+name+'"]:visible').first.click()
def drag(x,y,a,b):
 t.mouse.move(x,y);t.mouse.down();t.mouse.move(a,b,steps=10);t.mouse.up()
def pixels():
 return t.evaluate("""()=>{let view=document.querySelector('#view'),c=document.createElement('canvas'); c.width=view.width;c.height=view.height;let d=c.getContext('2d');d.drawImage(view,0,0);let a=d.getImageData(0,0,c.width,c.height).data;let n=0,x=0,y=0;for(let i=0;i<a.length;i+=4){if(a[i+3]>40){n++;x+=(i/4)%c.width;y+=Math.floor(i/4/c.width)}}return [n,Math.round(x/n),Math.round(y/n)]}""")
def expectWatch():
 n,x,y=pixels();print(n,x,y);assert n>700 and abs(x-181)<10 and abs(y-389)<10
press('atelier');t.locator('#shots').set_input_files(['assets/tablo.png','assets/vazo.png']);lab('edit0');lab('crop')
v=t.locator('#maskView');b=v.bounding_box();x,y,w,h=[b[k] for k in ('x','y','width','height')]
def size():return t.locator('#cutout canvas').evaluate('e=>[e.width,e.height]')
old=size();snap('crop1')
cdp=t.context.new_cdp_session(t)
def touch(action,dx,dy):
 cdp.send('Input.dispatchTouchEvent',dict(type=action,touchPoints=[] if action=='touchEnd' else [dict(x=x+w*dx,y=y+h*dy)]))
touch('touchStart',.09,.09);touch('touchMove',.2,.16);touch('touchMove',.31,.23);touch('touchEnd',0,0)
new=size();print('crop',old,new);assert new[0]<old[0] and new[1]<old[1]
drag(x+w*.58,y+h*.54,x+w*.48,y+h*.46)
snap('crop2');lab('useMask');lab('end')
press('watch');t.wait_for_timeout(1700);snap('w0')
press('fitWrist');assert pixels()[0]>400;snap('w1');tap(114,385);tap(248,393);t.wait_for_timeout(800);expectWatch();snap('w2')
assert t.evaluate('!document.querySelector("#live").paused')
press('clearWear');assert pixels()[0]==0;press('clearWear');expectWatch()
press('wearitem');press('dismiss');expectWatch();press('wearitem');press('standard');expectWatch()
press('fitWrist');tap(151,398);press('cancel');expectWatch()
press('back');press('exit')
press('shirt');t.wait_for_timeout(1600);snap('g0')
press('fitBody')
for pt in [(116,220),(270,219),(130,413),(256,416),(194,202),(196,164)]:tap(*pt)
snap('g1');drag(116,220,114,214);press('undoFit');tap(196,164);press('applyBody');snap('g2');assert pixels()[0]>15000
press('lower');press('fitBody')
for pt in [(130,410),(256,414),(148,558),(240,550),(140,700),(247,705)]:tap(*pt)
snap('p1');press('applyBody');snap('p2');n=pixels()[0];assert n>12000
press('both');snap('combo');assert pixels()[0]>n+9000
press('upper');press('lining');press('details');press('apply');snap('combo2')
press('lower');press('wearitem')
with t.expect_file_chooser() as fc:press('image')
fc.value.set_files('assets/tisort.png');press('accept');assert t.locator('#mode').inner_text()=='Alt giyim'
press('back');press('exit')

press('shirt');t.wait_for_timeout(1400);press('startLower')
for pt in [(120,340),(255,340),(134,502),(248,508),(138,660),(250,660)]:tap(*pt)
press('applyBody');assert t.locator('#mode').inner_text()=='Alt giyim'
assert pixels()[0]>10000

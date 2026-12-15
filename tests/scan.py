t.set_default_timeout(12000)
t.add_init_script("""window.log=[];window.Yeri={startAR(){},stopAR(){},options(){},surfaceHit(...args){window.log.push(args)},hit(){throw Error('unexpected fallback')},remove(){},leave(){}}""")
t.reload();t.evaluate("document.body.style.background='#3c4743'")
def frame(phase=0):
 t.evaluate('''phase=>{
 let a=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],p=[3.5,0,0,0,0,1.6,0,0,0,0,-1.0006,-1,0,0,-.05,0];
 const wall={id:phase===2?13:7,wall:true,merged:phase===2?[7]:[],points:[[-.285,.56,-1.3],[.315,.56,-1.3],[.315,-.42,-1.3],[-.285,-.42,-1.3]]}
 const table={id:3,wall:false,points:[[-.24,-.24,-1.7],[.24,-.24,-1.7],[.24,-.24,-.64],[-.24,-.24,-.64]]}
 const anchor=[1,0,0,0,0,0,1,0,0,-1,0,0,0,0,-1.3,1]
 window.frameAR(true,p,a,phase===3?{1:anchor}:{},phase===3?1:0,1,null,1,phase===1?[table]:[wall,table])
 }''',phase)
press('place');press('ar');press('scan');frame();snap('surfaces')
press('zoneFocus');t.mouse.move(52,206);t.mouse.down();t.mouse.move(328,570,steps=8);t.mouse.up();frame();snap('scanbox')
tap(44,340);assert not t.locator('[data-act=zoneUse]').count()
press('zoneWall');tap(160,322);frame();press('zoneDraw')
for xy in [(106,291),(285,287),(278,479),(119,482)]: tap(*xy)
frame();snap('scanpoly');press('zoneUse');press('objLantern');t.wait_for_selector('[data-act=pin]')
frame();tap(142,371);frame();snap('scanpoint')
frame(1);press('pin');assert not t.evaluate('window.log')
frame(2);tap(318,505);press('pin');assert not t.evaluate('window.log');tap(142,371);press('pin')
args=t.evaluate('window.log');print(args)
assert len(args)==1 and args[0][1]==13 and abs(args[0][2]+.101)<.005 and abs(args[0][4]+1.3)<.005
frame(3);press('precision')
def val():return int(t.inner_text('#fineVal0').split()[0])
press('fineMore0');assert val()==5
b=t.locator('[data-act=fineMore0]').bounding_box()
cdp=t.context.new_cdp_session(t)
def touch(event,b):
 cdp.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=[] if event in ['touchEnd','touchCancel'] else [dict(x=b['x']+16,y=b['y']+20)]))
touch('touchStart',b);t.wait_for_timeout(955);touch('touchEnd',b)
n=val();print('held',n);assert n>=20 and n%5==0
t.wait_for_timeout(400);assert val()==n
press('fineUndo');print('undo',val());assert val()==5
b=t.locator('[data-act=fineLess0]').bounding_box()
touch('touchStart',b);t.wait_for_timeout(720);touch('touchCancel',b);n=val();assert n<0
t.wait_for_timeout(300);assert val()==n
press('fineCancel');press('precision');assert val()==0
press('fineCancel')
press('back');press('exit')
t.reload()
press('place');press('ar');press('scan');frame()
press('zoneFlat');tap(275,290);assert not t.locator('[data-act=zoneUse]').count()
tap(190,565);press('zoneDraw')
for xy in [(100,541),(280,635),(280,541),(100,635)]:tap(*xy)
press('zoneUse');assert t.locator('[data-act=zoneFull]').count()
press('zoneFull');press('zoneUse');press('objLantern');t.wait_for_selector('[data-act=pin]')
frame();tap(190,565);frame();press('pin')
args=t.evaluate('window.log')
print('floor',args);assert len(args)==1 and args[0][1]==3 and abs(args[0][3]+.24)<.001

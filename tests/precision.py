t.set_default_timeout(13000)
t.add_init_script("""window.log=[];window.Yeri={startAR(){},stopAR(){},options(){},hit(...a){window.log.push(a)},manual(){},remove(){throw Error('anchor removed')},leave(){}}""")
t.reload();t.evaluate("document.body.style.background='#898682'")
def frame(hit=0,x=0,ok=True):
 t.evaluate('''([hit,x,ok])=>{let a=[1,0,0,0,0,1,0,0,0,0,1,0,x,0,0,1],b=[1,0,0,0,0,1,0,0,0,0,1,0,0,-.048,-.88,1],p=[3.5,0,0,0,0,1.6,0,0,0,0,-1.0006,-1,0,0,-.05,0];
 window.frameAR(ok,p,a,ok?{1:b}:{},hit,1,null,1,[]) }''',[hit,x,ok])
def center():
 return t.evaluate("""()=>{let view=document.querySelector('#view'),c=document.createElement('canvas'); c.width=view.width;c.height=view.height;let d=c.getContext('2d');d.drawImage(view,0,0);let a=d.getImageData(0,0,c.width,c.height).data;let n=0,x=0,y=0;for(let i=0;i<a.length;i+=4){if(a[i+3]>180){n++;x+=(i/4)%c.width;y+=Math.floor(i/4/c.width)}}return n?[x/n,y/n]:null}""")
def val(i):return t.inner_text('#fineVal'+str(i))
press('place');press('prepare');press('objLantern');t.wait_for_selector('[data-act=pin]');frame();press('pin');frame(1);snap('f0')
start=center();print('start',start)
press('precision');press('fineMore0');assert val(0)=='+5 mm'
press('fineStep0');press('fineLess1');assert val(1)=='-5 mm'
frame();after=center();print('after',after)
assert abs(after[0]-start[0]-3.88)<.85 and abs(after[1]-start[1]-3.84)<.85
press('fineMore2');snap('f1');press('fineDock');assert t.locator('.fine').bounding_box()['y']<110;press('fineDock');press('fineUndo');assert val(2)=='0 mm'
press('fineAngle');press('fineStep0');press('fineMore5');assert val(5)=='+0,1°'
press('fineStep3');press('fineMore3');press('fineLess4');snap('f2')
press('fineLevel');assert val(4)=='0°' and val(5)=='0°' and val(3)=='+5°'
press('fineReset');press('fineDone');frame(0,.06);frame(0,0,False);frame()
undo=center();print('return',undo);assert max(abs(a-b) for a,b in zip(undo,after))<.6
press('adjust');press('precision');press('fineZero');press('fineCancel');assert abs(center()[0]-after[0])<.6
press('replace');press('objWaterBottle');press('precision');assert val(0)=='+5 mm' and val(1)=='-5 mm'
assert len(t.evaluate("window.log"))==1
press('fineDone');press('back');press('exit')
press('demo');press('view4');tap(196,464);press('objWaterBottle');press('precision');press('fineMore1');snap('fineRoom');press('fineDone')

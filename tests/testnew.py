t.add_init_script("""window.log=[];window.Yeri={startAR(){},stopAR(){},options(){},hit(...args){window.log.push(args)},manual(...args){window.log.push(args)},remove(){},leave(){},save(raw,ar){window.snapshot=[raw.length,ar]}}""")
t.reload();t.evaluate("document.body.style.background='#898682'")
def frame(hit=0,point=0,source=1):
 t.evaluate('''([hit,count,source])=>{let a=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],b=[1,0,0,0,0,1,0,0,0,0,1,0,0,-.15,-1.15,1],p=[3.5,0,0,0,0,1.6,0,0,0,0,-1.0006,-1,0,0,-.05,0],l=b.slice(),r=b.slice();l[12]=-.22;r[12]=.23;let anchors={1:b};if(count>0)anchors[2]=l;if(count>1)anchors[3]=r;
 window.frameAR(true,p,a,anchors,hit,1,null,source,[[[-.21,0,-1],[.24,0,-1],[.22,-.25,-.9],[-.2,-.23,-.9]]])}''',[hit,point,source])
press('place');press('prepare');snap('newproducts');press('objLantern');t.wait_for_selector('[data-act=pin]');frame();snap('newpreview')
press('pin');print('pin',t.evaluate('window.log'));frame(1);snap('locked');tap(142,300);assert len(t.evaluate('window.log'))==1
press('measure');tap(70,500);frame(2,1);snap('first');tap(330,490);frame(3,2);snap('measured');press('measured')
press('scan');frame();snap('scan');press('done');press('unlock');frame();press('pin');frame(-1);t.locator('#rangeCM').fill('87');frame();snap('manual');press('pin');print('manual',t.evaluate('window.log'));frame(1,0,4)
press('replace');press('objSheenChair');t.wait_for_timeout(500);frame();snap('armchair');press('adjust');snap('newadjust');press('done')
press('back');press('exit');press('watch');t.wait_for_timeout(1700);press('fitWrist');tap(110,370);tap(270,380);snap('fitwatch');press('clearWear');snap('nowatch');press('wearitem');press('standard');snap('standard');press('back');press('exit')

exec(open('tests/panorama.py').read().split("rr('tour')")[0])
t.evaluate(synth.replace('let files=[]','window.scene=c;let files=[]'))
t.evaluate("""()=>{
 const q=Object.assign(document.createElement('canvas'),{width:600,height:500}),d=q.getContext('2d')
 window.advance=(x,ang=0)=>{d.save();d.translate(300,250);d.rotate(ang);d.drawImage(scene,-300-x,-250);d.restore()}
 advance(0);const s=q.captureStream(18)
 navigator.mediaDevices.getUserMedia=async()=>s
}""")
rr('tour');t.wait_for_timeout(600);pan('auto');pan('snap')
for i in [1,2]:
 t.wait_for_timeout(1400);t.evaluate('x=>advance(x)',i*310)
 for j in range(35):
  t.wait_for_timeout(200)
  if t.inner_text('#pCount')==str(i+1)+' kare':break
 print('live',t.inner_text('#pCount'),t.inner_text('#pTip'))
 assert t.inner_text('#pCount')==str(i+1)+' kare'
pan('auto');t.evaluate('advance(685,.08)');t.wait_for_timeout(450);pan('snap')
pan('join');t.wait_for_selector('#pView')
print('rotation',t.inner_text('#pInfo'))
assert t.locator('[data-pan=save]').is_enabled()
pan('more');t.evaluate('advance(685,.08)');t.wait_for_timeout(450);pan('snap');pan('join')
t.wait_for_selector('#pView')
print('duplicate',t.inner_text('#pInfo'))
assert not t.locator('[data-pan=save]').is_enabled()
pan('straight')
t.locator('#pano aside').wait_for(state='hidden')
pan('approve')
t.locator('#pano aside').wait_for(state='hidden')
assert t.locator('[data-pan=save]').is_enabled()
pan('more');pan('undo');pan('back');pan('quit')
assert t.evaluate('document.querySelector("#pano")===null')


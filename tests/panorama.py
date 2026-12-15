exec(open('tests/capture.py').read().split("rr('shot:0')")[0])
exec(open('tests/worker.py').read().split('for vertical in')[0])
def pan(k):t.locator('[data-pan="'+k+'"]:visible').first.click()
def load3(v=False):
 assert not t.evaluate(synth,v)[1]
 t.locator('#pano input[type=file]').evaluate("""async input=>{
 const data=new DataTransfer()
 for(const [i,x] of synth.entries())data.items.add(new File([x],'i'+i+'.jpg',{type:'image/jpeg'}))
 input.files=data.files;input.dispatchEvent(new Event('change'))}""")
 t.get_by_text('3 kare',exact=True).first.wait_for()
 t.locator('#pano aside').wait_for(state='hidden')
rr('tour');t.wait_for_timeout(1200)
snap('pStart')
t.evaluate('window.track=document.querySelector("#pano video").srcObject.getVideoTracks()[0]')
pan('snap');pan('snap')
assert t.inner_text('#pCount')=='2 kare'
pan('undo');pan('undo')
load3();pan('join')
t.wait_for_selector('#pView');snap('pReview')
print(t.inner_text('#pInfo'))
assert t.locator('[data-pan=save]').is_enabled()
pan('save')
for i in range(1,4):
 t.get_by_text('ABCD'[i]+' duvarı · '+str(i+1)+'/4',exact=True).wait_for()
 t.wait_for_timeout(450)
 assert t.evaluate('window.track.readyState')=='live'
 pan('snap');pan('join');pan('save')
t.wait_for_selector('[data-r=create]')
assert t.evaluate('window.track.readyState')=='ended'
for i in [4,5]:
 rr('shot:'+str(i));rr('parts')
 t.set_viewport_size({'width':844,'height':390})
 t.select_option('#pAxis','down')
 load3(True)
 snap('pSide')
 pan('join');pan('save')
 t.wait_for_selector('[data-r=create]');t.set_viewport_size({'width':390,'height':844})
snap('pDone')
rr('create');wait();t.wait_for_selector('#rScene');rr('view:0')
print('All 6 sides created')
rr('back');rr('clone');rr('shot:0');rr('parts')
assert t.inner_text('#pCount')=='3 kare'
pan('join');t.wait_for_selector('#pView')
print('reopened')


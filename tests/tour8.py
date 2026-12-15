exec(open('tests/panorama.py').read().split("rr('tour')")[0])
rr('tour')
t.wait_for_timeout(1000)
t.evaluate('window.track=document.querySelector("#pano video").srcObject.getVideoTracks()[0]')
for i in range(4):
 assert t.evaluate('window.track.readyState')=='live'
 assert t.inner_text('#pCount')=='0 kare'
 pan('snap')
 if i==0:snap('pTour')
 if i<3:pan('next')
pan('join')
for i in range(4):
 t.wait_for_selector('#pView')
 t.locator('#pano aside').wait_for(state='hidden')
 print('review',t.inner_text('#pano strong'))
 assert t.inner_text('#pano strong').startswith('ABCD'[i])
 pan('save')
t.wait_for_selector('[data-r=create]')
assert t.evaluate('window.track.readyState')=='ended'
assert t.locator('.rShot img').count()==4
rr('create');wait();rr('view:0');rr('detect');t.wait_for_selector('#dList')
t.select_option('#dList','-1');t.select_option('#dKind','tv')
v=t.locator('#dView');v.scroll_into_view_if_needed();q=v.bounding_box()
t.mouse.move(q['x']+q['width']*.2,q['y']+q['height']*.2);t.mouse.down()
t.mouse.move(q['x']+q['width']*.56,q['y']+q['height']*(.2+81/280),steps=7);t.mouse.up()
print('TV',t.inner_text('#dScale'),t.inner_text('#dSuggest'))
assert '65″' in t.inner_text('#dSuggest')
t.click('#dSuggest');t.click('#dSave')
rr('dismiss');saved();exitDesign()
first('plan:');wait();rr('view:0');rr('detect');t.wait_for_selector('#dList')
assert t.input_value('#d0')=='144'
t.click('#dRemove');rr('dismiss');rr('undo');wait();rr('detect');t.wait_for_selector('#dList');assert t.input_value('#d0')=='144'
print('kayıt geri geldi')

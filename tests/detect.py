exec(open('tests/panorama.py').read().split("rr('tour')")[0])
fill('s0',650);fill('s2',650)
for i in range(4): fill('h'+str(i),250)
rr('walls');rr('shot:0');rr('parts')
t.set_default_timeout(30000)
synth=synth.replace('let files=[]',"""let im=new Image;im.src='SheenChair.png';await im.decode()
 d.fillStyle='#e9e7db';d.fillRect(440,30,420,440);d.drawImage(im,475,75,350,350)
 let files=[]""")
load3()
pan('join');t.wait_for_selector('#pView');snap('dJoin')
pan('save');rr('create');wait();rr('view:0');rr('detect')
t.wait_for_selector('#dList')
print(t.inner_text('#dStatus'),t.inner_text('#dList'),t.inner_text('#dScale'))
snap('dScan')
assert '2. kare' in t.inner_text('#dList')
assert 'Sandalye' in t.inner_text('#dList')
assert 90<float(t.input_value('#d0'))<200
t.select_option('#dKind','tv75');t.click('#dPreset')
assert t.input_value('#d0')=='166'
t.select_option('#dKind','coffee');t.click('#dPreset')
assert t.input_value('#d0')=='70'
t.click('#dSave');rr('dismiss');saved()
rr('detect');t.wait_for_selector('#dList')
assert t.input_value('#d0')=='70'
t.click('#dCut');rr('repair');assert 'Sehpa' in t.input_value('#rPart')
rr('cutMove');wait();rr('adjust');snap('dCut')
print('size transfer',t.inner_text('#rSheet')[:120])


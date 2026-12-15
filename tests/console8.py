exec(open('tests/panorama.py').read().split("rr('tour')")[0])
rr('walls');rr('shot:0');rr('parts')
t.set_default_timeout(30000)
fillwall="""let c=Object.assign(document.createElement('canvas'),{width:800,height:560})
let d=c.getContext('2d');d.fillStyle='#e8e3d9';d.fillRect(0,0,800,560)
d.fillStyle='#1a2429';d.fillRect(160,112,288,162)
d.fillStyle='#573d29';d.fillRect(124,320,360,100)
d.fillStyle='#8f6747';d.fillRect(130,328,169,84);d.fillRect(307,328,169,84)
const transfer=new DataTransfer();transfer.items.add(new File([await new Promise(r=>c.toBlob(r))],'demo.png',{type:'image/png'}))
input.files=transfer.files;input.dispatchEvent(new Event('change'))"""
t.locator('#pano input[type=file]').evaluate('async input=>{'+fillwall+'}')
t.get_by_text('1 kare',exact=True).first.wait_for()
pan('join');pan('save');rr('create');wait();rr('view:0');rr('detect');t.wait_for_selector('#dList')
exec(open('tests/tour8.py').read().split("t.wait_for_selector('#dList')")[1].split("rr('dismiss')")[0])
t.click('#dStand');snap('tvStand')
print(t.inner_text('#dStatus'),t.inner_text('#dScale'))
assert t.input_value('#dName')=='TV ünitesi'
assert abs(float(t.input_value('#d0'))-180)<6
assert abs(float(t.input_value('#d1'))-50)<6


t.set_default_timeout(18000)
def rr(a):t.locator('[data-r="'+a+'"]:visible').first.click()
def first(a):t.locator('[data-r^="'+a+'"]:visible').first.click()
def wait():
 t.locator('#labwait').wait_for(state='hidden');t.wait_for_timeout(200)
def fill(a,v):t.fill('#r'+a,str(v))
def upload(a,f):
 with t.expect_file_chooser() as fc:rr(a)
 fc.value.set_files('assets/'+f)
 wait()
def saved():
 rr('save');rr('copy');wait()
def exitDesign():
 rr('back');t.wait_for_selector('[data-r=base]')
snap('home7');press('rooms');rr('new');snap('measure7')
fill('Name','Salon');fill('s0',430);fill('s1',360);fill('h0',300);rr('equal')
assert t.input_value('#rs2')=='430'
rr('shot:0');upload('album','oda.jpg');snap('corners7');rr('useShot')
rr('walls');rr('create');wait()
t.wait_for_selector('#rScene')
snap('room7');rr('view:0');snap('side7');rr('add');snap('products7');rr('product:shelf');wait();snap('shelf7')
rr('add');rr('product:vazo');wait();rr('adjust');assert 'üstü' in t.locator('#rAttach option:checked').inner_text()
fill('Object','Yeşil vazo');fill('U',38)
t.locator('[data-nudge="1"]').click()
assert float(t.input_value('#rU'))==38.5
bb=t.locator('[data-nudge="0"]').bounding_box();t.mouse.move(bb['x']+15,bb['y']+12);t.mouse.down();t.wait_for_timeout(780);t.mouse.up()
held=float(t.input_value('#rU'));t.wait_for_timeout(300)
print('Held',held);assert held<=37 and held==float(t.input_value('#rU'))
rr('applyObject');snap('vase7');rr('release');rr('paint');snap('paint7')
upload('paper','tablo.png');fill('Tile',100);t.select_option('#rWrap','2')
t.wait_for_timeout(240);rr('coat');wait();snap('wall7');rr('undo');wait();rr('redo');wait()
rr('layers');snap('layers7');assert t.locator('.rLayer').count()==3
rr('dismiss');saved();assert t.inner_text('#rTop strong')=='Salon tasarım 1'
rr('view:5');rr('paint');rr('tone:#c67551');rr('coat');wait();snap('ceiling7');rr('save');rr('asNew');rr('copy');wait();exitDesign()
snap('designs7');assert t.locator('.rCard').count()==2
t.reload();press('rooms');first('open:');first('plan:');wait()
rr('layers');assert t.locator('.rLayer').count()==4;rr('dismiss');exitDesign()
rr('base');wait();rr('layers');assert t.locator('.rLayer').count()==0;rr('dismiss');exitDesign()
t.locator('[data-r^="plan:"]').last.click();wait();rr('layers');assert t.locator('.rLayer').count()==3;rr('dismiss');snap('restored7')
print('Stored two independent designs, shelf support and coatings.')

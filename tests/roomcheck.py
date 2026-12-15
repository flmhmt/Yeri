t.set_default_timeout(25000)
press('demo')
snap('r0')
for i in [1,2,3,4,5,6]:
 press('view'+str(i));snap('r'+str(i))
press('view4');tap(196,464);snap('rselect');press('objWaterBottle');t.wait_for_timeout(750);snap('rbottle')

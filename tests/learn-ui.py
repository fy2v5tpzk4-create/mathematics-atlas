from playwright.sync_api import sync_playwright as p
from pathlib import Path
import json
import shutil
import subprocess
bundle = subprocess.check_output([
 "node_modules/.bin/esbuild", "src/learn.js", "--bundle", "--global-name=learn", "--platform=browser"
], cwd=Path(__file__).resolve().parent.parent, text=True)
keys = json.loads(subprocess.check_output([
 "node","--input-type=module","-e",
 "import {bank} from './src/learnBank.js'; console.log(JSON.stringify(bank('en').map(q=>[q.answer,q.marks])))"
], cwd=Path(__file__).resolve().parent.parent))
with p() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 page=b.new_page(offline=True)
 page.set_default_timeout(4000)
 errors=[]
 page.on("pageerror",lambda error:errors.append(error))
 page.set_content('<aside id="left"></aside><main id="main"></main><aside id="right"></aside>')
 page.add_script_tag(content=bundle)
 page.evaluate("""()=>{
 window.s={}
 const esc = v=> String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
 window.cleanup=learn.mount({left, main, right, state:s,save(){}, t:(x,y)=>y,lang:'en',esc,toast:console.warn})
 }""")
 def click(c):page.locator('[data-lbtn="'+c+'"]').first.click()
 click('proof0')
 for i,correct in enumerate([1,0,1,0]):
  click('proof'+str(i))
  page.locator('[data-proof]').fill('A proof')
  page.locator('[data-reason]').nth(1-correct).click()
  assert 'Check the conditions' in page.locator('[data-step]').inner_text()
  assert not page.locator('main details[open]').count()
  page.locator('[data-reason]').nth(correct).click()
  assert 'Valid step' in page.locator('[data-step]').inner_text()
  assert page.locator('[data-score]').inner_text()=='Pending'
  page.locator('[data-criterion]').first.check()
  page.locator('[data-comments]').fill('More detail')
  page.locator('[data-assess]').click()
  assert page.locator('[data-score]').inner_text()=='1 / 3'
 click('proof0')
 assert page.locator('[data-score]').inner_text()=='1 / 3'
 page.locator('[data-proof]').fill('Revised proof')
 assert page.locator('[data-score]').inner_text()=='Pending'
 click('closeproof')
 answer=page.locator('[data-lanswer]')
 answer.fill('7/6');click('grade')
 assert page.locator('[data-lfeedback]').inner_text()=='Correct'
 click('next')
 answer.fill('55');click('grade')
 assert page.locator('[data-lfeedback]').inner_text()=='Incorrect value'
 click('errors')
 click('star')
 answer.fill('174');click('grade');click('next')
 click('stars')
 for i in range(30):
  page.locator('[data-lsel=paper]').select_option(str(i))
  click('paper')
  # Populate all 24 actual input controls through the input event. Every
  # third item deliberately uses a non-gradable zero denominator.
  ids=page.evaluate('s.exam.ids')
  rows=[keys[j] for j in ids]
  assert page.evaluate('''rows => {
    for (let i=0; i<rows.length; i++) {
        if (s.exam.i!==i || document.querySelector('.learn-solution,[data-lfeedback]')) return false
        const el=document.querySelector('[data-lanswer]')
        el.value=i%3===0?'1/0':rows[i][0]
        el.dispatchEvent(new Event('input',{bubbles:true}))
        if (i<rows.length-1) document.querySelector('main [data-lbtn=next]').click()
    }
    return !document.querySelector('.learn-solution,[data-lfeedback]')
  }''', rows)
  page.once("dialog", lambda dialog:dialog.accept())
  click('submit')
  assert page.evaluate('s.exam.done')
  total=sum(r[1] for r in rows)
  score=sum(r[1] for j,r in enumerate(rows) if j%3)
  assert page.inner_text('#right .learn-stat')==f'{score} / {total}'
  assert page.evaluate('s.exam.ids.every((id,i)=>s.records[id].ok===(i%3!==0))')
  assert not answer.is_editable() and page.is_visible('.learn-solution')
  click('exit')
 page.locator('[data-lsel=course]').select_option('9231')
 page.locator('[data-lsel=module]').select_option('P4')
 page.locator('[data-lsel=level]').select_option('3')
 click('custom')
 assert page.evaluate('s.exam.ids.every(id=>id>=1020)')
 page.evaluate('s.exam.end=0')
 page.wait_for_timeout(800)
 assert page.evaluate('s.exam.done')
 assert not errors, errors
 print('Learning UI passed: practice, errors, stars, 30 papers (720 scored entries), locked reviews and timeout submission')
 b.close()

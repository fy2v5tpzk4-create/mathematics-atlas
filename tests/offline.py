"""Read the built HTML verbatim without a web server. Real file openings remain a device gate."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, time, shutil, os

file=Path(os.environ.get('ATLAS_HTML','dist/Mathematics-Atlas.html')).resolve()
html=file.read_text('utf8')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 print(b.version)
 for width,height in [(1366,800),(820,1180),(390,844)]:
  ctx=b.new_context(offline=True,has_touch=width<900,viewport={'width':width,'height':height})
  p=ctx.new_page()
  errors=[];requests=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.on('request',lambda r:requests.append(r.url[:80]) if r.url.startswith(('http:','https:')) else None)
  p.set_default_timeout(5000)
  start=time.perf_counter()
  p.set_content(html)
  p.wait_for_selector('main canvas')
  def frame():
   p.evaluate("() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))")
  frame()
  print(width,'ms to graph + 2 frames',round(1000*(time.perf_counter()-start)))
  times=[]
  def click(x):
   if width<900:p.locator(x).first.tap()
   else:p.locator(x).first.click()
  for lang in ['zh','en']:
   for key in ['calc','graph','geo','advanced','stats','learn','teacher']:
    start=time.perf_counter()
    click('#mode-'+key)
    frame()
    times.append(round(1000*(time.perf_counter()-start)))
    assert p.locator('main').inner_html()
    assert p.locator('html').get_attribute('lang')==lang
    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors,errors
    if key=='calc':
     box=p.locator('main textarea')
     box.fill('(x^2-1)/(x-1)=2')
     box.press('Enter')
     assert p.inner_text('.answer')=='∅'
     box.fill('f(x) := x^2 + 1')
     box.press('Enter')
     box.fill('f(3)')
     box.press('Enter')
     assert p.inner_text('.answer')=='10'
     click('#kb');click('#hidepad')
    if key=='graph':
     click('#tl');click('#tl')
     click('#tr');click('#tr')
   click('#mode-graph')
   assert p.evaluate("Array.from(document.querySelectorAll('.tabs button')).every(b=>b.scrollWidth<=b.clientWidth+1)")
   for route in ['quad','prob']:
    click('[data-path='+route+']')
    frame()
    assert p.evaluate("document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1"),(width,lang,route)
    if route=='prob':
     assert p.evaluate("""() => {
       const edges=Array.from(document.querySelectorAll('[data-tree-branch]'),e=>e.getBoundingClientRect())
       return edges.length===4 && edges.every((e,i)=>!i || e.top>edges[i-1].bottom)
     }""")
    click('[data-home]')
   click('#lang');click('#theme')
  click('#course')
  for code,n in [('0580',125),('9709',38),('9231',24)]:
   p.select_option('#code',code)
   assert p.locator('#results details').count()==n
  click('#results summary')
  click('#results .row button')
  p.locator('#results input').first.fill('-1')
  p.locator('#results input').first.press('Enter')
  assert p.locator('#results output').first.inner_text()=='正确'
  assert '1 / 24' in p.inner_text('#summary')
  click('#close')
  click('#files')
  with p.expect_download() as event:
   click('#export')
  archive=event.value.path()
  data=json.loads(archive.read_text())
  assert data['all']['calc']['expr']=='f(3)'
  assert data['sectionChecks']['9231/1.1']['ok']
  assert data['bookmarks']['9231/1.1']
  p.locator('#import').set_input_files(archive)
  p.wait_for_selector('dialog',state='hidden')
  frame()
  assert not errors,errors
  assert not requests,requests
  print('click + two frames ms zh/en',times,'no HTTP requests, errors or CSP warnings')
  ctx.close()
 b.close()

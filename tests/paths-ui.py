"""Exercise the real standalone file with Firefox offline, including cold restarts."""
import json, os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

html = Path(os.getenv("ATLAS_HTML", "dist/Mathematics-Atlas.html")).resolve()
errors, network = [], []

def open_file(url=None):
    global ctx, page
    ctx = pw.firefox.launch_persistent_context(profile, offline=True, accept_downloads=True, timeout=20000)
    ctx.on("request", lambda r: network.append(r.url) if r.url.startswith(("http:", "https:")) else None)
    page = ctx.new_page()
    page.set_default_timeout(6000)
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url or html.as_uri())

def restart():
    page.wait_for_timeout(600)
    ctx.close()
    open_file()

def act(name):
    page.click('[data-action="'+name+'"]')

def fill_fields(fields, overrides={}):
    for f in fields:
        e = page.locator('[data-part="'+f['id']+'"]')
        (e.select_option if 'choices' in f else e.fill)(overrides.get(f['id'], f['answer']))

def no_review():
    assert not page.locator('[data-score],.path-result,#path-body details,[data-sheets]').count()

def run(key):
    page.click('[data-path="'+key+'"]')
    assert page.is_disabled('[data-action="practice"]')
    if key == 'quad':
        assert not page.locator('[data-q-results]').count()
        page.press('[data-q-param=h]', 'ArrowRight')
        page.fill('[data-q-guess=h]', '3')
        page.fill('[data-q-guess=k]', '-1')
        page.select_option('[data-q-guess=count]', '2')
        page.select_option('[data-q-guess=opening]', 'up')
        page.click('[data-q-reveal]')
        assert page.is_visible('[data-q-results]')
        page.click('[data-q-lab]')
        assert page.locator('main canvas').count()==1
        assert '1*(x-(3))^2+(-1)' in page.locator('#left').evaluate('e=>Array.from(e.querySelectorAll("input,textarea"),x=>x.value)')
    else:
        for line, value in zip(['RR','RB','BR','BB'], ['1/2','2/4','3/4','1/4']):
            page.fill('[data-tree-branch='+line+']',value)
        page.click('[data-tree-independent=no]')
        page.click('[data-tree-check]')
        assert page.is_enabled('[data-action="practice"]')
        page.click('[data-tree-group=R]')
        page.click('[data-tree-replace=yes]')
        page.click('[data-tree-lab]')
        for param,val in dict(N=5,K=3,n=2,k=2,u=1).items():
            assert page.input_value('[data-k='+param+']')==str(val)
    page.click('[data-return]')
    act('practice')
    page.wait_for_timeout(550)
    seed = page.evaluate("k=>JSON.parse(localStorage.getItem('mathematics.atlas.2')).paths[k].seed",key)
    practice, retry, quiz = json.loads(subprocess.check_output(['node','--input-type=module','-e',
        f"""import {{paper}} from './src/pathBank.js'
        console.log(JSON.stringify([0,1,2].map(i=>paper('{key}',{seed},i).fields)))"""]))
    fill_fields(practice[:1])
    restart()
    assert page.locator('[data-part]').first.input_value() == practice[0]['answer']
    print(key,seed,'practice draft survived cold restart')
    if key=='quad':
        bad = {'roots':practice[3]['answer'],'valid':practice[2]['answer']}
        expected = ['missing','excluded']
    else:
        bad = {'branch':practice[1]['mistake'][0],'group':practice[5]['mistake'][0]}
        expected = ['misconception','misconception']
    fill_fields(practice,bad)
    act('feedback')
    assert page.locator('[data-score="5"]').count()==1
    assert page.locator('[data-verdict]:not([data-verdict=ok])').evaluate_all('xs=>xs.map(x=>x.dataset.verdict)')==expected
    assert not page.locator('#path-body details[open]').count()
    page.locator('.path-result summary').first.click()
    assert page.locator('#path-body details[open]').count()==1
    act('lab')
    if key=='quad':
        assert page.inner_text('.answer')=='{'+practice[4]['answer']+'}'
    else:
        assert page.input_value('[data-k=u]')==('1' if practice[3]['answer']=='yes' else '0')
    page.click('[data-return]')
    act('retry')
    fill_fields(retry)
    act('recheck')
    assert page.locator('[data-score="7"]').count()==1
    act('quiz')
    no_review()
    page.click('[data-home]')
    page.click('[data-sheets]')
    page.select_option('#sheet-key',key)
    page.click('#sheet-teacher')
    assert '交卷' in page.inner_text('#sheet-note')
    page.keyboard.press('Escape')
    page.click('[data-path="'+key+'"]')
    fill_fields(quiz)
    no_review()
    restart()
    no_review()
    assert [e.input_value() for e in page.locator('[data-part]').all()] == [f['answer'] for f in quiz]
    act('submit')
    no_review()
    page.click('#path-submit')
    assert page.locator('[data-score="9"]').count()==1
    assert page.locator('[data-part]:disabled').count()==9
    act('finish')
    print(key,'feedback, retry, quiz cold restart, withheld key and locked 9/9 OK')

def sheets(key):
    page.click('#mode-teacher')
    page.click('[data-sheets]')
    page.select_option('#sheet-key',key)
    page.fill('#sheet-seed','5809231')
    for role in ['student','teacher']:
        with page.expect_download() as got:
            page.click('#sheet-'+role)
        doc = got.value.path().read_text()
        assert '<script' not in doc and '5809231' in doc
        assert doc.count('class="solution"') == (23 if role=='teacher' else 0)
        if role=='student':
            assert '答案' not in doc and '讲评' not in doc and doc.count('class="line"')==23
    page.once('dialog',lambda d:d.accept())
    page.click('#sheet-use')
    assert '5809231' in page.inner_text('.path-strip')
    page.click('[data-home]')
    print(key,'fixed seed & static student/teacher downloads OK')

with tempfile.TemporaryDirectory() as profile, sync_playwright() as pw:
    print('Running', html)
    open_file()
    print('Firefox',ctx.browser.version if ctx.browser else 'persistent')
    for k in ('quad','prob'):
        run(k)
    restart()
    for k in ('quad','prob'):
        page.click('[data-path="'+k+'"]')
        assert page.locator('[data-score="9"]').count()==1
        page.click('[data-home]')
    for k in ('quad','prob'):
        sheets(k)
    entry = html.with_name('Routes.html')
    for k,selector in [('quad','[data-q-param=h]'),('prob','[data-tree-check]')]:
        if entry.exists():
            page.goto(entry.as_uri())
            page.click('[href$="#'+k+'"]')
        else:
            page.goto('about:blank')
            page.goto(html.as_uri()+'#'+k)
        page.wait_for_selector(selector)
        page.wait_for_timeout(500)
    # Exercise real file-origin conflict notification and recovery with synthetic data.
    other=ctx.new_page()
    other.set_default_timeout(6000)
    other.goto(html.as_uri())
    other.wait_for_selector('[data-tree-check]')
    page.click('#theme')
    other.locator("#status").filter(has_text="冲突").wait_for(state="attached")
    other.click('#files')
    other.click('#reload')
    other.wait_for_selector('#dialog',state='hidden')
    assert other.locator('html').get_attribute('data-theme')==page.locator('html').get_attribute('data-theme')
    other.close()
    page.evaluate("""() => {
      const key='mathematics.atlas.2'
      localStorage.setItem(key+'.bak',localStorage.getItem(key))
      localStorage.setItem(key,'{')
    }""")
    page.reload()
    page.wait_for_selector('[data-tree-check]')
    assert '冲突' in page.inner_text('#status')
    page.click('#files')
    page.click('#overwrite')
    assert page.evaluate("JSON.parse(localStorage.getItem('mathematics.atlas.2')).paths.prob.seed")==5809231
    print('Separate tabs detected a conflict. Corrupt primary restored from backup with explicit confirmation.')
    ctx.close()
    assert not errors and not network, (errors,network)
    print('Both route links, saved scores, zero page errors and zero HTTP(S) requests OK')

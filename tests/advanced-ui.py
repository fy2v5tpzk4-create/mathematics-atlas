"""Offline Chromium smoke test for advanced lab controls, plots and CSV output."""
import shutil
import subprocess
from playwright.sync_api import sync_playwright

bundle = subprocess.check_output([
    'node_modules/.bin/esbuild', 'src/advanced.js', '--bundle',
    '--global-name=AtlasAdvanced', '--log-level=error'
], text=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':1024,'height':780},has_touch=True,offline=True)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith(('http:','https:')) else None)
    page.set_content('<nav></nav><main></main><aside></aside>')
    page.add_script_tag(content=bundle)
    page.evaluate("""() => {
        window.files = []
        window.state = {}
        AtlasAdvanced.mount({
            main:document.querySelector('main'), left:document.querySelector('nav'),
            right:document.querySelector('aside'), state, save:()=>{}, t:(z,e)=>e,
            download:(name,csv)=>files.push({name,csv})
        })
    }""")
    page.set_default_timeout(4500)
    page.locator('main svg').tap()
    assert page.evaluate('state.p[0]') != 1
    counts=page.evaluate("""() => {
       let changed=0
       const bad=/NaN|undefined|Infinity/
       for(let i=0;i<60;i++){
           document.querySelector('[data-id="'+i+'"]').click()
           const svg=document.querySelector('main svg')
           const controls=document.querySelectorAll('main input[type=range]')
           if(!controls.length || bad.test(svg.innerHTML)) throw Error('initial '+i)
           for(const slider of controls){
               const old=svg.innerHTML+document.querySelector('[data-values]').innerText
               slider.value=slider.value===slider.max ? slider.min : slider.max
               slider.dispatchEvent(new Event('input'))
               const now=svg.innerHTML+document.querySelector('[data-values]').innerText
               if (bad.test(now)) throw Error('parameter '+i)
               if (old!==now) changed++
           }
           document.querySelector('aside button:last-child').click()
           const file=files.at(-1)
           if(file.name!=='advanced-'+(i+1)+'.csv'||bad.test(file.csv)||!file.csv.includes('model,')) throw Error('csv '+i)
       }
       return [changed,files.length]
    }""")
    assert counts[0]>=60 and counts[1]==60,counts
    page.locator('[data-custom]').tap()
    assert 'Analytic check' in page.inner_text('[data-chart]')
    page.locator('aside button').tap()
    assert page.evaluate("files.at(-1).csv.startsWith('x,y_n,y_2n,reference,error_n,error_2n')")
    box=page.locator("main input").first
    box.fill('1/x')
    box.press('Enter')
    assert 'Unable' in page.inner_text('[data-chart]') and page.locator('aside button').is_disabled()
    box.fill('sin(x)')
    box.press('Enter')
    assert 'Numerical approximation only' in page.inner_text('[data-chart]')
    assert not errors,errors
    print('Advanced UI passed 60 models,',counts[0],'visible slider updates, 60 CSV callbacks and 3 IVP states')
    browser.close()

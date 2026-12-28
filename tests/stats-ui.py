"""Isolated browser smoke test for the statistics mode, run from the repo root."""
import subprocess
import shutil
from playwright.sync_api import sync_playwright

bundle = subprocess.check_output([
    'node_modules/.bin/esbuild', 'src/stats.js', '--bundle',
    '--global-name=AtlasStats', '--log-level=error'
], text=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':1200, 'height':740})
    errors = []
    page.on('pageerror', lambda e: errors.append(e))
    page.set_default_timeout(4000)
    page.set_content('<nav></nav><main></main><aside></aside>')
    page.add_script_tag(content=bundle)
    page.evaluate("""() => {
        window.exports = []
        AtlasStats.mount({
            main: document.querySelector('main'),
            left: document.querySelector('nav'),
            right: document.querySelector('aside'),
            state: {}, save: () => {}, toast: console.log,
            download: (name,content) => exports.push({name,content}),
            t: (x,y) => y, esc: String
        })
    }""")
    invalid = page.evaluate("""() => {
        const invalid = []
        for(let i=0; i<50; i++){
            document.querySelector('[data-model="'+i+'"]').click()
            const svg = document.querySelector('main svg')
            if (!svg || svg.innerHTML.match(/NaN|undefined|Infinity/)) invalid.push(i)
        }
        return invalid
    }""")
    assert invalid == [], invalid
    page.evaluate("""() => document.querySelector('[data-model="12"]').click()""")
    page.locator('#st-pin').click()
    page.locator('aside input[type=number]').first.fill('36')
    assert page.locator('main circle').count() == 13
    page.evaluate("""() => document.querySelector('[data-model="13"]').click()""")
    assert page.locator('main circle').count() == 13
    page.evaluate("""() => document.querySelector('[data-model="0"]').click()""")
    page.locator('textarea').fill('1,2\n3,4\n,5')
    page.locator('#st-table').click()
    page.locator('#st-grid input').first.fill('5')
    page.locator('#st-grid input').first.press('Tab')
    assert page.locator('textarea').input_value().startswith('5,2')
    for k in ['csv','report','svg']:
        page.locator('#st-'+k).click()
    assert page.evaluate("exports[0].content.includes('5,2')")
    assert page.evaluate("JSON.parse(exports[1].content).record.rows[1][1] === 4")
    assert page.evaluate("exports[2].content.startsWith('<svg')")
    page.evaluate("""() => document.querySelector('[data-model="15"]').click()""")
    page.locator('[data-k=z]').locator('..').locator('input[type=number]').fill('0')
    assert page.locator('#st-plot svg path[opacity=".32"]').count()==0
    page.locator('[data-k=z]').locator('..').locator('input[type=number]').fill('0.01')
    assert page.locator('#st-plot svg path[opacity=".32"]').count()==1
    assert not errors, errors
    print('Stats UI passed 50 charts, parameter overlay, missing values, table edits and 3 exports')
    browser.close()

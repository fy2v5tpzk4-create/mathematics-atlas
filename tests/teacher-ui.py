"""Exercise the teacher panel on the built offline document. No production user data."""
import io, json, os, shutil, zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

html=Path(os.getenv('ATLAS_HTML','dist/Mathematics-Atlas.html')).read_text()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page(offline=True,accept_downloads=True,viewport={'width':1400,'height':940})
    page.set_default_timeout(7000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith(('http:','https:')) else None)
    page.set_content(html)
    page.click('#mode-teacher')
    def te(name):return page.locator('[data-te="'+name+'"]')
    def get(name):
        # Pace consecutive local saves to respect Chromium's download burst limiter.
        page.wait_for_timeout(400)
        print("Checking generated",name)
        with page.expect_download() as got:te(name).click()
        return got.value.path().read_bytes()
    def blocks(n):assert page.locator('[data-block]').count()==n
    assert not page.locator('[data-te=answer]').count()
    assert all(item['type']!='q' for item in json.loads(get('project'))['items'])
    te('seed').fill('42')
    for label,n in [('build',5),('load',24),('del',23),('undo',24),('redo',23),('new',0)]:
        te(label).click()
        blocks(n)
    page.locator('#left summary').click()
    for i in range(3):
        te('tpl').select_option(str(i))
        te('generate').click()
    blocks(3)
    a,b,k=(int(page.locator('#left [data-te="'+p+'"]').input_value()) for p in 'abk')
    linear,quadratic,series=json.loads(get('project'))['items']
    assert linear['answer']==f'x = {k}' and int(linear['text'].split(' = ')[-1])==a*k+b
    roots=sorted([b,k])
    assert quadratic['answer']=='{'+', '.join(map(str, roots))+'}'
    assert int(series['answer'])==sum(a+i*b for i in range(k))
    page.locator('#right summary').last.click()
    te('award').fill('2')
    te('rubric').fill('InstructorOnly987')
    assert te('award').input_value()==''
    assert te('verified').is_visible()
    te('verified').click()
    page.locator('#right summary').last.click()
    te('award').fill('3')
    te('feedback').fill('PrivateNote123')
    for name in ['formula','table','geo','plot']:
        page.locator('main [data-te="'+name+'"]').click()
    blocks(7)
    assert get('svg').startswith(b'<svg')
    assert get('png')[:8]==b'\x89PNG\r\n\x1a\n'
    project=get('project')
    marked=json.loads(project)['items'][2]
    assert marked['award']==3 and marked['feedback']=='PrivateNote123'
    for key in [False,True]:
        te('key').set_checked(key)
        for fmt in ('html','csv','word'):
            raw=get(fmt)
            if fmt=='word':
                with zipfile.ZipFile(io.BytesIO(raw)) as z:
                    assert z.testzip() is None
                    assert len([n for n in z.namelist() if n.endswith('.png')])==2
                    document=z.read('word/document.xml')
                    assert len(ET.fromstring(document).findall('.//{*}tbl'))==1
                    raw=b''.join(z.read(n) for n in z.namelist() if n.endswith('.xml'))
            assert (b'InstructorOnly987' in raw)==key
            assert b'PrivateNote123' not in raw
    te('json').set_input_files({'name':'copy.json','mimeType':'application/json','buffer':project})
    te('docs').locator('option').nth(4).wait_for(state='attached')
    assert json.loads(get('project'))==json.loads(project)
    assert not errors, errors
    print('Teacher UI passed. Editing, 3 templates, grade reset, clone via JSON, HTML/CSV/DOCX keys and privacy, SVG/PNG downloads. No HTTP requests.')
    browser.close()

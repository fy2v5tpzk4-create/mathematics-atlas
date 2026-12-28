"""Black-box input, math and frame-timing checks for the built standalone app."""
from pathlib import Path
from statistics import median
from time import perf_counter
from math import isclose
from playwright.sync_api import sync_playwright
import json
import re
import os
import shutil

source = Path(os.getenv("ATLAS_HTML", "dist/Mathematics-Atlas.html")).resolve()
print("Verifying", source.name)


def frame():
    page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())) )")


def drag(center, delta, touch, steps=12):
    x, y = center
    def event(kind, point):
        cdp.send("Input.dispatchTouchEvent", {
            "type": "touch" + kind,
            "touchPoints": [] if point is None else [{"x":point[0], "y":point[1], "id":1}]
        })

    if touch:
        event("Start", center)
    else:
        page.mouse.move(x,y)
        page.mouse.down()
    times=[]
    for i in range(1,steps+1):
        pos=(x+delta[0]*i/steps, y+delta[1]*i/steps)
        t0=perf_counter()
        if touch:
            event("Move",pos)
        else:
            page.mouse.move(*pos)
        frame()
        times.append(round((perf_counter()-t0)*1000,1))
    if touch:
        event("End",None)
    else:
        page.mouse.up()
    frame()
    print("touch" if touch else "mouse", steps, "moves + two frames each, ms median/max",
          round(median(times),1), max(times))


def point(index):
    return page.locator(f'[data-obj="{index}"] circle').last.evaluate(
        "el=>[+el.getAttribute('cx'),+el.getAttribute('cy')]")


def center(target):
    box=target.bounding_box()
    return (box["x"] + box["width"]/2, box["y"] + box["height"]/2)


def graph_input():
    return page.locator("#left select").first


def change(key,value):
    page.locator(key).evaluate("""(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))}""",str(value))
    frame()


with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    print("Chromium",browser.version)
    ctx=browser.new_context(offline=True,has_touch=True,viewport={"width":1366,"height":880})
    page=ctx.new_page()
    page.set_default_timeout(6000)
    failed=[]
    page.on("pageerror",lambda e:failed.append(str(e)))
    page.on("request",lambda e:failed.append(e.url) if e.url.startswith(("http:","https:")) else None)
    page.set_content(source.read_text("utf8"))
    cdp=ctx.new_cdp_session(page)
    canvas=page.locator("main canvas")
    frame()
    assert graph_input().locator("option").count()==50
    # The two pieces of model 21 touch at x=0 from opposite domains.
    graph_input().select_option("20")
    frame()
    assert "∩ F1" in page.inner_text("#right") and "(0, 1)" in page.inner_text("#right")
    graph_input().select_option("3")
    frame()
    assert "垂直渐近线候选" in page.inner_text("#right")
    # Check coordinate readout at x=1 on y=2/x. Moving over a point must not pan.
    box=canvas.bounding_box()
    x,y=center(canvas)
    scale=min(box["width"],box["height"])/9
    page.mouse.move(x+scale,y)
    frame()
    tooltip=page.inner_text("main .tag")
    tx,ty=map(float,re.findall(r"≈ ([-.0-9]+)",tooltip))
    assert abs(tx-1)<0.03 and abs(ty*tx-2)<0.0001, tooltip
    # User can change the ratio and parameter without changing the underlying x coordinate.
    change("#right input[type=range] >> nth=2",1.5)
    change("#right input[type=range] >> nth=0",4)
    tx,ty=map(float,re.findall(r"≈ ([-.0-9]+)",page.inner_text("main .tag")))
    assert abs(ty*tx-4)<0.0001
    start=perf_counter()
    graph_input().select_option("44")
    frame()
    print("Two explicit 3D surfaces with circle overlay, first select + two frames ms",round((perf_counter()-start)*1000))
    assert "max |Δz|" in page.inner_text("#right")
    def signature():
        return canvas.evaluate("c=>c.toDataURL().slice(100,5100)+c.toDataURL().length")
    change("#right input[type=range] >> nth=1",-3)
    assert "未检出交线" in page.inner_text("#right")
    change("#right input[type=range] >> nth=1",0)
    for touch in [False,True]:
        before=signature()
        print("3D orbit")
        drag(center(canvas),(72,-48),touch)
        assert signature()!=before and "max |Δz|" in page.inner_text("#right")
    for idx in range(50):
        graph_input().select_option(str(idx))
        frame()
        assert graph_input().input_value()==str(idx)
        assert page.locator("#left textarea").count()>0
        assert not page.locator("#left textarea + small:visible").count()
        assert "未采到曲线" not in page.inner_text("#right"),idx
    print("All 50 graph presets loaded")
    page.click("#mode-geo")
    assert page.locator("#gAct option").count()==41 and page.locator("#gQuest option").count()==31
    for idx in range(40):
        page.select_option("#gAct",str(idx))
        assert page.locator("[data-obj]").count()>3
        assert "无定义" not in page.inner_text("#gList")
    for idx in range(30):
        page.select_option("#gQuest",str(idx))
        assert page.locator("[data-obj]").count()==3
        page.click("#gSolve")
        assert page.input_value("#gAct")==str(idx)
        assert page.locator("[data-obj]").count()>3
    print("All 40 geometry experiments and 30 challenge demos loaded")
    page.select_option("#gAct","0")
    for touch in [False,True]:
        orig=point(0)
        print("2D vertex + dependent medians")
        drag(center(page.locator('[data-obj="0"] circle').last),(55,16) if touch else (-27,-44),touch)
        a=point(0)
        assert abs(a[0]-orig[0])>10
        for dim in (0,1):
            assert isclose(point(4)[dim],(a[dim]+point(1)[dim])/2,abs_tol=1e-6)
            assert isclose(point(10)[dim],sum(point(i)[dim] for i in range(3))/3,abs_tol=1e-6)
        page.click("#gUndo")
        assert point(0)==orig
        page.click("#gRedo")
        assert point(0)==a
    # Set either transformed vertex, then inspect the common scale and the resulting area.
    page.select_option("#gAct","36")
    page.click('[data-i="4"]')
    page.fill('[data-prop="v"]',"1.5")
    page.press('[data-prop="v"]',"Tab")
    page.click('[data-i="5"]')
    assert page.input_value('[data-prop="v"]')=="1.5"
    def area(idx):
        return float(page.locator(f'#gList [data-measure="{idx}"]').inner_text().split()[1])
    assert abs(area(6)/area(3)-2.25)<1e-4
    page.select_option("#gQuest","28")
    assert "1.5" in page.inner_text("#gTask")
    page.click("#gCheck")
    assert "未匹配" in page.inner_text("#gFeedback")
    for key,idxs in [("M",[1,2]),("Z",[3,0])]:
        page.click(f'[data-tool="{key}"]')
        for idx in idxs:
            page.click(f'[data-i="{idx}"]')
    page.fill('[data-prop="v"]',"1.5")
    page.press('[data-prop="v"]',"Tab")
    page.click("#gCheck")
    assert "符合样本" in page.inner_text("#gFeedback")
    page.fill('[data-prop="v"]',"2")
    page.press('[data-prop="v"]',"Tab")
    assert page.inner_text("#gFeedback")==""
    page.click("#gCheck")
    assert "未匹配" in page.inner_text("#gFeedback")
    with page.expect_download() as dl:
        page.click("#gSVG")
    assert 'data-obj="4"' in dl.value.path().read_text()
    # Reopen a pre-change task 29 with a correct legacy factor of 2.
    page.click("#files")
    with page.expect_download() as dl:
        page.click("#export")
    archive=json.loads(dl.value.path().read_text())
    geo=archive["all"]["geo"]
    geo.pop("activityVersion")
    geo["nodes"][-1]["v"]=2
    page.set_input_files("#import",{
        "name":"legacy.json","mimeType":"application/json","buffer":json.dumps(archive).encode()
    })
    page.wait_for_selector("dialog",state="hidden")
    assert "旧版" in page.inner_text("#gTask")
    page.click("#gCheck")
    assert "符合样本" in page.inner_text("#gFeedback")
    page.select_option("#gAct","6")
    page.select_option("#gQuest","28")
    assert "1.5" in page.inner_text("#gTask")
    print("Legacy #29 and replacement task verified")
    page.click("#g3")
    shape=page.locator("#gStage polygon").first
    orig=shape.get_attribute("points")
    orig_metrics=page.inner_text("#right")
    print("3D cuboid")
    drag(center(page.locator("#gStage svg")),(48,20),True)
    assert shape.get_attribute("points")!=orig and page.inner_text("#right")==orig_metrics
    page.locator("#gSolid").select_option(index=2)
    change('[data-k="h"]',80)
    assert "r(Π)\n4" in page.inner_text("#right"),page.inner_text("#right")
    page.locator("#gSolid").select_option(index=3)
    assert "d = 3" in page.inner_text("#right")
    page.locator("#gDims select").first.select_option(index=3)
    page.locator("#gDims input").nth(2).fill("5")
    assert "d = 5" in page.inner_text("#right")
    assert not failed,failed
    print("2D, 3D, mouse, touch, domain, SVG, scale, undo, redo and challenge OK. No HTTP(S) or page errors.")
    ctx.close()
    browser.close()

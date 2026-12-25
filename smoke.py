"""Run with Python Playwright and Chrome or Chromium."""
from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    chrome = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    browser = pw.chromium.launch(executable_path=str(chrome) if chrome.exists() else shutil.which("chromium"))
    page = browser.new_page(has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(6000)
    page.goto(os.environ.get("GAME_URL",Path(__file__).resolve().with_name("public").joinpath("index.html").as_uri()))
    def click(name):
        page.get_by_text(name, exact=True).last.click()
    def check(name):
        page.wait_for_function("s => scene===s", arg=name, timeout=20000)
    def start():
        click("單關模式")
        click("進入練習室")
    def sync(position="C"):
        click("鏡牆")
        click("對鏡補練")
        click(position)
        click("開始 32 拍" if page.evaluate("state.campaign") else "開始八拍")
    def win(touch=False):
        sync("C" if touch else "4")
        assert page.locator(".choreo canvas").is_visible()
        target = page.locator("#tap").bounding_box()
        for j in range(8 if touch else 32):
            page.wait_for_function("j=>audio.currentTime*1000>=round.start+j*500-25",arg=j)
            if touch:
                page.touchscreen.tap(target["x"]+target["width"]/2, target["y"]+target["height"]/2)
            else:
                page.keyboard.press("Space")
        check("pass")
        assert page.evaluate("round.hits") == (8 if touch else 32)
        assert page.evaluate("state.assimilation") == (80 if touch else 24)
        click("返回練習室")
    def unlock(ending):
        click("逃生門")
        for digit in "245":
            click(digit)
        check("end")
        assert page.evaluate("state.ending")==ending
        if ending=="NORMAL":
            for item in ["前往更衣室","檢查通風口","翻開舞鞋","返回櫃前","C 位讀卡機","Ⅲ","Ⅰ","Ⅲ","Ⅱ","掃描照片","刷卡進入錄音室","主唱　關","修音　開","房間　關","匯出母帶"]:
                click(item)
            assert page.evaluate("state.master && state.card")
            click("重試混音")
            # Isolate the deleted-master path from the C-position cost.
            page.evaluate("change(-56)")
            click("依指示刪除原音")
            assert page.evaluate("!state.master && state.assimilation===44")
            sequence(["前往保安室","23:54","23:56","比對紀錄","只拿宿舍卡","拿歌詞本","備份影片","備份影片"]+["躲到床底"]*5)
            assert page.evaluate("state.assimilation===54 && !state.video")
            click("前往後台")
            click("開始直播")
            check("chapter")
            click("返回後台")
            perform()
            click("公開證據")
            assert page.evaluate("state.ending==='NORMAL'")
        click("回到主畫面")
    assert page.locator(".version").inner_text()=="v0.7"
    start()
    assert page.evaluate("bed.key==='L1'")
    page.locator("#settings").click()
    for intensity in [2,0,1]:
        page.locator("#dread").select_option(str(intensity))
        page.locator("#haunt").select_option(str(2-intensity))
        assert page.evaluate("bed.dread")==intensity
        assert page.locator("html").get_attribute("data-haunt")==str(2-intensity)
    click("繼續遊戲")
    sync()
    page.keyboard.press("Escape")
    page.wait_for_function("prefs.open && audio.state==='suspended'")
    assert page.evaluate("!bed")
    for key in ["music","ambient","effects","brightness"]:
        page.locator("#"+key).fill("75")
    click("監視器掃描線")
    click("減少動態效果")
    click("繼續遊戲")
    page.wait_for_function("audio.state==='running' && scene==='sync'")
    page.locator("#settings").click()
    page.locator("#home").click()
    click("確認返回")
    check("title")
    page.reload()
    assert page.evaluate("settings.calm && !settings.scan && settings.ambient===75 && settings.music===75 && settings.effects===75 && settings.brightness===75")
    page.locator("#settings").click()
    click("恢復預設")
    click("完成")
    start()
    page.keyboard.down("a")
    page.wait_for_function("state.walk.x < 35")
    page.keyboard.up("a")
    assert page.evaluate("state.walk.reflection > state.walk.x")
    page.mouse.click(580, 640)
    page.wait_for_function("state.walk.near===3")
    page.keyboard.press("e")
    check("inspect")
    click("離開")
    click("線索紀錄")
    assert "私人備忘" in page.locator("main").inner_text()
    page.reload()
    page.locator(".hero button").click()
    click("查看場景")
    assert page.locator(".panel").is_hidden()
    click("返回劇情")
    for item in ["查看空框","簽到・美羅","呼叫電梯","00","B1","進入練習室"]:
        click(item)
    sync()
    check("fail")
    click("離開")
    for s in ["音箱","茶水間","音箱","C 位","鏡牆"]:
        click(s)
        if s=="鏡牆":
            click("切換紅光")
        click("離開")
    click("置物櫃")
    click("翻面")
    click("看正面")
    click("放下照片")
    assert page.evaluate("state.evidence_flags.size")==6
    win()
    def sequence(items):
        for item in items:
            click(item)
    def perform():
        click("開始直播")
        assert page.locator(".echo").is_visible()
        for j in range(64):
            page.wait_for_function("j=>audio.currentTime*1000>=round.start+j*500-25",arg=j)
            page.keyboard.press("Space")
        check("chapter")
        assert page.evaluate("round.hits===64")
    sequence(["逃生門","2","4","5","檢查通風口","翻開舞鞋","返回櫃前","C 位讀卡機","Ⅲ","Ⅰ","Ⅲ","Ⅱ","掃描照片","刷卡進入錄音室","主唱　關","修音　開","房間　關","匯出母帶","前往保安室","23:52","比對紀錄","23:54","23:56","比對紀錄","封存試鏡表","拿歌詞本","備份影片","躲到床底","備份影片","備份影片","前往後台"])
    assert page.evaluate("state.video && state.file && state.master && state.level_id==='L6'")
    perform()
    click("公開證據")
    check("end")
    assert page.evaluate("state.ending==='TRUE'")
    # Reopen the decision point to verify both alternative controls.
    for choice, expected in [("播放修音版","BAD"),("從側台離開","NORMAL")]:
        page.evaluate("consoleRoom()")
        click(choice)
        check("end")
        assert page.evaluate("state.ending")==expected
    click("回到主畫面")
    page.set_viewport_size({"width":390,"height":844})
    start()
    win(touch=True)
    unlock("NORMAL")
    start()
    click("鏡牆")
    click("對鏡補練")
    click("1")
    assert page.locator(".formation button").first.is_disabled()
    click("C")
    click("開始八拍")
    for j in range(2, 8):
        page.wait_for_function("j=>audio.currentTime*1000>=round.start+j*500-25",arg=j)
        page.keyboard.press("Space")
    check("pass")
    assert page.evaluate("round.hits==6 && round.errors==2")
    click("返回練習室")
    sync()
    for j in range(4):
        page.wait_for_function("j=>audio.currentTime*1000>=round.start+j*500-25",arg=j)
        page.keyboard.press("Space")
    check("end")
    assert page.evaluate("state.ending")=="BAD"
    assert not errors, errors
    print("PASS: L0-L6, archive, patrol, finale, 3 misses, 6/8, 8/8, positions, touch, six clues, door, three endings")
    browser.close()

"""Run against the local preview with Python Playwright and Chromium."""
import re
import json
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright, expect

url = 'http://127.0.0.1:' + str(int(sys.argv[1]) if len(sys.argv)>1 else 4173) + '/'
errors = []
tiles = []


def click(page, action):
    page.locator(f'[data-act="{action}"]:visible').first.click()


def intercept(route):
    address = route.request.url
    if address.startswith((url,'blob:'+url)):
        route.continue_()
    elif address.startswith('https://tile.openstreetmap.org/'):
        tiles.append(address)
        if len(tiles) == 1:
            route.fulfill(content_type='image/svg+xml', body='<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"/>')
        else:
            route.abort()
    else:
        route.abort()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    context.route('**/*', intercept)
    context.on('weberror', lambda event: errors.append(str(event.error)))
    context.set_default_timeout(8000)
    # Serve local files under the release origin without contacting production.
    origin = 'https://skyhunters.67projects.app/'
    endpoint = 'https://stats.67projects.app/api/send'
    events = []

    def analytics(route):
        req = route.request
        if req.url == endpoint:
            events.append(req.post_data_json['payload'])
            route.fulfill(json={}, headers={'Access-Control-Allow-Origin': '*'})
        elif req.url == origin+'api/stat':
            route.fulfill(json={})
        elif req.url.startswith(origin):
            route.fulfill(response=context.request.get(url+req.url[len(origin):]))
        else:
            route.abort()

    preview = context.new_page()
    preview.route('**/*', analytics)
    preview.goto(origin+'?private=1#sleza')
    assert not events
    with preview.expect_response(endpoint):
        for action in ['profile', 'stats', 'consent']:
            click(preview, action)
    with preview.expect_response(endpoint):
        click(preview, 'atlas')
    assert [event.get('name') for event in events] == [None, 'atlas']
    assert all(event['url']=='/' and 'id' not in event for event in events)
    preview.keyboard.press('Escape')
    for action in ['profile', 'stats', 'consent', 'atlas']:
        click(preview, action)
    preview.locator('#placeSearch').wait_for()
    assert len(events)==2
    preview.close()
    print('Umami opt-in, sanitized pageview, Atlas event and opt-out OK')

    first, second = context.new_page(), context.new_page()
    for page in [first, second]:
        response = page.goto(url)
        policy = response.headers['content-security-policy']
        assert "img-src 'self' data: blob: https://tile.openstreetmap.org " in policy
        assert "frame-ancestors 'none'" in policy
        assert page.evaluate("performance.getEntriesByType('resource').every(e=>!e.name.includes('/sky-'))")
    expect(first.locator('#mission h1')).to_have_text('Odkrywaj świat. Poluj na kadr.')
    expect(first.locator('.starter strong')).to_have_text('Pełnia nad Ślężą')
    second.set_viewport_size({'width':320,'height':568})
    second.reload()
    second.evaluate('document.fonts.ready')
    assert second.evaluate('''()=>{
      const box = s => document.querySelector(s).getBoundingClientRect()
      const orb = box('#orb')
      return scrollY===0 && orb.width>180 && orb.width===orb.height &&
        box('#globeControl').bottom < box('#mission').top &&
        box('#mission [data-act=plan]').bottom <= innerHeight
    }''')
    second.get_by_role('button',name='Zwiedzaj świat').click()
    second.locator('#placeSearch').fill('Himalaje')
    second.locator('.atlasCard:visible').click()
    expect(second.locator('[data-act=atlasPano]')).to_be_visible()
    assert second.evaluate("!game && scene==='explore'")
    click(second,'close')
    second.get_by_role('button',name='Zamknij atlas').click()
    expect(second.locator('#mission [data-act=plan]')).to_have_text('Zagraj')
    second.locator('.card').nth(1).click()
    expect(second.locator('#mission h1')).to_have_text('Taniec zorzy')
    expect(second.locator('.welcome')).to_have_count(0)
    second.set_viewport_size({'width':390,'height':844})
    second.goto(url+'?test=direct#sleza')
    expect(second.locator('#mission h1')).to_have_text('Pełnia nad Ślężą')
    print('Welcome, untimed Atlas preview, small screen, mission selection and direct link OK')
    first.locator('.card img[src]').first.wait_for()
    first.locator('.card img').first.evaluate('(img)=>img.decode()')
    assert not first.locator('.card img').last.get_attribute('src')
    first.locator('.card').last.scroll_into_view_if_needed()
    last=first.locator('.card img[src$="wind.webp"]')
    last.wait_for()
    last.evaluate('(img)=>img.decode()')
    print('Offscreen previews deferred until horizontal scroll OK')
    first.locator('nav [data-act=authors]').click()
    expect(first.locator('#authorsTitle')).to_have_text('O autorach')
    expect(first.locator('.authorStory h3')).to_contain_text(['Bartek Filipiuk','Codex'])
    contact=first.locator('.authorStory a')
    expect(contact).to_have_attribute('href','https://devince.dev/contact')
    expect(contact).to_have_attribute('rel','noopener noreferrer')
    assert first.evaluate("by('shelf').scrollWidth===by('shelf').clientWidth")
    click(first,'frame')
    expect(first.locator('.atlasBrief h2')).to_have_text('Pełnia między wieżami')
    click(first,'close')
    first.keyboard.press('Escape')
    expect(first.locator('#shelf')).to_be_hidden()
    second.set_viewport_size({'width':820,'height':1180})
    second.goto(url+'?test=authors#autorzy')
    expect(second.locator('nav .active')).to_have_attribute('data-act','authors')
    assert second.evaluate("[...document.querySelectorAll('nav button')].every(b=>b.scrollWidth<=b.clientWidth+1)")
    second.locator('.authors [data-act=home]').click()
    second.set_viewport_size({'width':390,'height':844})
    print('Authors, contact destination, Wroclaw preview and tablet navigation OK')
    for page in [first, second]:
        for action in ['plan', 'begin', 'shoot', 'store']:
            click(page, action)
        page.get_by_text('W albumie', exact=True).wait_for()
    first.reload()
    click(first, 'album')
    first.locator('.print').nth(1).wait_for()
    assert first.locator('.print').count() == 2
    click(first, 'records')
    first.get_by_text(re.compile('Liczba prób 2$')).wait_for()
    print('Independent saves and score increments in two tabs OK')
    click(first, 'home')
    click(first, 'plan')
    first.locator('.leaflet-image-layer').wait_for()
    assert not tiles
    for _ in range(2):
        first.locator('#surface').click()
        first.locator('#noMap').wait_for()
        assert first.locator('.leaflet-image-layer').count() == 1
        assert first.locator('#surface').inner_text() == 'OpenStreetMap'
    assert len(tiles) > 1
    click(first, 'begin')
    first.locator('#lens').wait_for()
    first.keyboard.down("ArrowLeft")
    first.wait_for_timeout(350)
    assert first.evaluate("game.ladder.length > 2")
    first.keyboard.up("ArrowLeft")
    first.keyboard.press('Escape')
    first.wait_for_timeout(300)
    assert first.evaluate('game.paused && by("dialog").open')
    click(first, 'resume')
    first.locator('#dialog').wait_for(state='hidden')
    first.keyboard.press('Space')
    first.keyboard.press('Space')
    first.locator('#finalPic').wait_for()
    assert first.evaluate('records.sleza.games') == 3
    print('Partial and total tile outage, Escape, double shutter OK')
    click(first, 'retry')
    first.locator('#lens').wait_for()
    assert first.evaluate("scene==='hunt' && spotIndex===0 && game.t<5")
    click(first, 'pause')
    first.locator('#dialog [data-act="home"]').click()
    click(first, 'album')
    click(first, 'openprint')
    click(first, 'askdelete')
    click(first, 'delete')
    expect(first.locator('.print')).to_have_count(1)
    second.reload()
    click(second, 'album')
    second.locator('.print').first.wait_for()
    assert second.locator('.print').count() == 1
    print('Same-station retry and deletion across tabs OK')
    photo = {'id': '05c18e0d-8393-4696-8460-ef7ea682a6d2',
             'geometry': {'type': 'Point', 'coordinates': [2,48]},
             'properties': {'geovisio:producer':'Author', 'license':'CC-BY-4.0',
                            'pers:interior_orientation':{'field_of_view':360}}}
    features = [None, {'geometry':None}]
    for host in ['example.invalid', 'panoramax.openstreetmap.fr']:
        features.append({**photo, 'assets': {'sd':{'href':'https://'+host+'/sd.jpg'}}})
    first.route('https://api.panoramax.xyz/**', lambda r: r.fulfill(
        json={'features':features}, headers={'Access-Control-Allow-Origin':'*'}))
    images = first.evaluate("ground.search(L.latLng(48,2))")
    assert [item['src'] for item in images] == ['https://panoramax.openstreetmap.fr/sd.jpg']
    print('Malformed catalog entries and unapproved origins skipped OK')
    first.goto(url+'?nearby#map=48,2,17')
    first.locator('.photo-map').first.wait_for()
    first.mouse.move(195,422)
    first.mouse.wheel(0,-450)
    for _ in range(120):
        if first.evaluate('leaflet.getZoom()===19'):
            break
        first.wait_for_timeout(50)
    first.wait_for_timeout(350)
    assert first.evaluate("leaflet.getZoom()===19 && !ground.opened && worldList")
    first.locator('.photo-map').first.click()
    first.get_by_role("button", name="Wróć do mapy", exact=True).wait_for()
    first.keyboard.press('Escape')
    first.locator('#pano').wait_for(state='hidden')
    print('Nearby panorama requires an explicit click at maximum map zoom OK')
    first.goto(url)
    click(first, 'pro')
    click(first, 'plan')
    click(first, 'scout')
    first.locator('.scout').evaluate('(img)=>img.decode()')
    click(first, 'close')
    first.locator('.location').nth(1).click()
    click(first, 'begin')
    first.locator('#lens').wait_for()
    first.evaluate("""()=>{
        const c=by('lens'),m=game.m;
        game.pose=idealPose(m,game.best,c.width,c.height);
        redraw(game);
        run(game.start+9000);
        shoot()
    }""")
    first.locator('#finalPic').wait_for()
    assert first.evaluate("records['sleza-pro'].best===10000 && completed()===1")
    click(first, 'share')
    with first.expect_download() as downloaded:
        first.locator('#postcard a[download]').click()
    assert downloaded.value.path().read_bytes().startswith(bytes.fromhex('ffd8'))
    link=first.locator('#invite').input_value()
    assert link==url+'#vs=sleza-pro,10000'
    click(first, 'close')
    click(first, 'advance')
    first.locator('#startButton').wait_for()
    assert first.evaluate("chosen().key==='sleza-final'")
    second.goto(link)
    second.reload()
    second.locator('#startButton').wait_for()
    assert second.evaluate("chosen().key==='sleza-pro' && rival===10000")
    second.goto(url+'#vs=sleza-pro,10001')
    second.reload()
    assert second.evaluate("scene==='explore' && rival===null")
    print('Challenge composition, medal, scouting, postcard and invitation OK')

    click(first, 'home')
    for tab in [first,second]:
        click(tab,'daily')
        tab.get_by_text(re.compile('jedyną próbę')).wait_for()
        assert tab.locator('[data-act=duel]').count()==0
    for tab in [first,second]:
        click(tab,'begin')
        tab.locator('#lens').wait_for()
    assert first.evaluate("game.attempt") and not second.evaluate("game.attempt")
    first.evaluate('''()=>{
        const c=by('lens'),m=game.m;
        game.pose=idealPose(m,game.v,c.width,c.height);
        redraw(game);
        run(game.start+1000);
        shoot()
    }''')
    first.locator('#finalPic').wait_for()
    points=first.evaluate("lastShot.score.points")
    assert points>0
    second.evaluate("run(game.start+90001)")
    second.reload()
    click(second,'daily')
    second.get_by_text(re.compile('Teraz trening')).wait_for()
    click(first,'retry')
    first.locator('#lens').wait_for()
    assert not first.evaluate("game.attempt")
    assert second.evaluate("dailyResult(today()).then(r=>r.points)")==points
    print('Daily first attempt, two tabs, training, timeout and reload OK')

    second.clock.set_fixed_time('2032-05-21T23:59:58Z')
    click(second,'home')
    click(second,'daily')
    click(second,'begin')
    second.locator('#lens').wait_for()
    second.clock.set_fixed_time('2032-05-22T00:00:02Z')
    click(second,'shoot')
    second.locator('#finalPic').wait_for()
    assert second.evaluate("lastShot.day==='2032-05-21' && today()==='2032-05-22'")
    assert not second.evaluate("dailyResult(today())")
    click(second,'home')
    click(second,'daily')
    click(second,'begin')
    second.locator('#lens').wait_for()
    second.evaluate("run(game.start+90001)")
    assert second.evaluate("dailyResult(today()).then(r=>r.points)") == 0
    print('Midnight rollover during a shot and zero for first timeout OK')
    context.close()

    context = browser.new_context()
    context.set_default_timeout(8000)
    context.on('weberror', lambda event: errors.append(str(event.error)))
    context.route('**/*', intercept)
    page = context.new_page()
    page.goto(url + 'credits.txt')
    page.evaluate("""()=>{
        const photo=document.createElement('canvas').toDataURL('image/jpeg');
        const entries=Array.from({length:24},(_,i)=>({id:42+i,mission:i===0?90:3,score:{points:7100},photo}));
        localStorage.setItem('sky3.shots',JSON.stringify(entries));
        localStorage.setItem('sky3.scores',JSON.stringify({fuji:{best:7100,games:2,who:'Old'}}))
    }""")
    page.add_init_script("""(()=>{
        if(sessionStorage.getItem('aborted'))return;
        const add=IDBObjectStore.prototype.add;
        IDBObjectStore.prototype.add=function(...args){
            const request=add.apply(this,args);
            if(this.name==='shots' && !sessionStorage.getItem('aborted')){
                sessionStorage.setItem('aborted','yes');
                request.onsuccess=()=>this.transaction.abort()
            }
            return request
        }
    })()""")
    page.goto(url)
    assert not page.evaluate('playerDB.then(db=>!!db)')
    assert page.evaluate("JSON.parse(localStorage.getItem('sky3.shots')).length") == 24
    assert page.evaluate("JSON.parse(localStorage.getItem('sky3.scores')).fuji.best") == 7100
    page.reload()
    assert page.evaluate('playerDB.then(db=>!!db)')
    assert page.evaluate("localStorage.getItem('sky3.shots')") is None
    print('Interrupted migration preserved both originals and retried OK')
    for _ in range(2):
        click(page, 'album')
        page.locator('.print').nth(23).wait_for(state='attached')
        assert page.locator('.print').count() == 24
        assert 'Nieznana misja' in page.locator('.print').first.inner_text()
        assert 'Fudżi' in page.locator('.print').nth(1).inner_text()
        click(page, 'openprint')
        with page.expect_download() as downloaded:
            page.locator('#dialog a[download]').click()
        assert downloaded.value.path().read_bytes().startswith(bytes.fromhex('ffd8'))
        click(page, 'close')
        click(page, 'records')
        page.get_by_text('Old · Liczba prób 2').wait_for()
        page.reload()
    print('Legacy scores, 24 photos, unknown mission, reload and JPEG download OK')
    context.close()

    page = browser.new_page()
    page.set_default_timeout(8000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', intercept)
    page.add_init_script("Object.defineProperty(window,'indexedDB',{value:null})")
    page.goto(url)
    for action in ['plan','begin','shoot','store']:
        click(page, action)
    page.get_by_role('alert').wait_for()
    page.get_by_text(re.compile('Nie udało się zapisać zdjęcia')).wait_for()
    assert page.locator('#saveBtn').is_enabled()
    assert page.locator('#results a[download]').is_visible()
    print('Unavailable storage preserves export and warns about unsaved results OK')
    page = browser.new_page(viewport={'width':390,'height':844})
    page.set_default_timeout(12000)
    page.route('**/*',intercept)
    page.on('pageerror',lambda error: errors.append(str(error)))
    def wait_zoom(condition):
        for _ in range(160):
            if page.evaluate(condition):
                return
            page.wait_for_timeout(50)
        raise AssertionError(condition)

    page.set_viewport_size({'width':1366,'height':768})
    page.goto(url+'#sleza')
    page.wait_for_selector('.spot.current')
    # The same geographic point must stay under the pointer across the projection change.
    page.evaluate("window.anchor=globe.pickPoint(861,298)")
    page.mouse.move(861,298)
    for delta in [-90,-90,-110,-140,-200]:
        page.mouse.wheel(0,delta)
        page.wait_for_timeout(120)
    wait_zoom("scene==='planner' && worldList && leaflet.getZoom()>6 && by('explore').hidden")
    assert page.evaluate("""chosen().id==='sleza' && !ground.opened &&
        leaflet.latLngToContainerPoint(coords(anchor)).distanceTo([861,298])<=1.5""")
    # Change the anchor while zoomed. A wheel must not activate a group or a mission.
    page.mouse.move(705,440)
    page.evaluate("window.addEventListener('wheel',()=>window.nextAnchor=leaflet.containerPointToLatLng([705,440]),{capture:true,once:true})")
    page.mouse.wheel(0,160)
    wait_zoom("leaflet.getZoom()<5.5")
    assert page.evaluate("leaflet.latLngToContainerPoint(nextAnchor).distanceTo([705,440])<=1.5")
    page.mouse.wheel(0,500)
    wait_zoom("scene==='explore' && !by('explore').inert")
    page.wait_for_timeout(600)
    assert page.evaluate("""(() => {
        const project=point=>L.CRS.EPSG3857.latLngToPoint(point,5);
        const point=globe.pickPoint(705,440);
        return point && project(L.latLng(coords(point))).distanceTo(project(nextAnchor))<2
    })()""")
    page.set_viewport_size({'width':390,'height':844})
    page.goto(url+'?pinch#ostrow')
    page.wait_for_selector('.spot.current')
    page.locator('.photoGroup[aria-label^="Polska"]').wait_for()
    assert page.evaluate("""()=>{
      const boxes=[...document.querySelectorAll('#globeControl,#pins .spot:not([hidden])')].map(e=>e.getBoundingClientRect());
      return boxes.every((a,i)=>boxes.slice(i+1).every(b=>
        a.right<=b.left || b.right<=a.left || a.bottom<=b.top || b.bottom<=a.top))
    }""")
    # The midpoint may land directly on a pin. It still selects geography.
    page.evaluate("""() => {
      const pin=document.querySelector('.spot.current').getBoundingClientRect();
      const x=pin.x+pin.width/2,y=pin.y+pin.height/2;
      window.anchor=globe.pickPoint(x,y)
      window.spread=(target,cx,cy)=>{
        for(const [type,r] of [['touchstart',22],['touchmove',63],['touchend',0]]){
          const touches=r?[-r,r].map(dx=>({clientX:cx+dx,clientY:cy})):[];
          target.dispatchEvent(Object.assign(new Event(type,{bubbles:true,cancelable:true}),{touches}))
        }
      };
      spread(document.querySelector('.spot:not(.current):not([hidden])'),x,y)
    }""")
    wait_zoom("scene==='planner' && by('explore').hidden")
    assert page.evaluate("""chosen().id==='ostrow' && worldList && !ground.opened &&
      leaflet.latLngToContainerPoint(coords(anchor)).distanceTo(anchor.anchor)<=1.5""")
    click(page,'home')
    country=page.locator('.photoGroup[aria-label^="Polska"]')
    country.click()
    wait_zoom("worldList && leaflet.getZoom()>5")
    click(page,'places')
    assert page.locator('#dialog [data-act=frame]').count()>=24
    click(page,'close')
    initial=page.evaluate("leaflet.getZoom()")
    # Leaflet also mounts pins in the buffer outside the visible map.
    clusters = page.locator('.photoCluster')
    hit = clusters.evaluate_all('''pins => pins.findIndex(pin => {
        const {x,y,width,height} = pin.getBoundingClientRect();
        return document.elementFromPoint(x+width/2,y+height/2) === pin;
    })''')
    assert hit >= 0, 'No clickable photo group in the Poland viewport'
    clusters.nth(hit).click()
    wait_zoom(f"leaflet.getZoom()>{initial+0.8}")
    click(page,'home')
    country.click()
    page.locator('.atlasPin[title*="Praski brzeg"]').press('Enter')
    expect(page.locator('.atlasBrief h2')).to_have_text('Lot nad stolicą')
    click(page,'close')
    click(page,'home')
    click(page,'plan')
    wait_zoom("chosen().id==='ostrow' && !worldList && leaflet.getZoom()>=leaflet.homeZoom-.7")
    print('Cursor and pinch anchors, country groups, camera preview and explicit mission entry OK')
    expect(page.locator('.position:visible')).to_have_count(3)
    wait_zoom("leaflet.getZoom()>=leaflet.homeZoom-.65")
    page.locator('.zoomStops [aria-label="Stanowiska"]').click()
    wait_zoom("leaflet.getZoom()===leaflet.homeZoom")
    page.evaluate("spread(document.querySelector('.planning'),180,550)")
    page.wait_for_timeout(300)
    assert page.evaluate("leaflet.getZoom()===leaflet.homeZoom && !ground.opened")
    page.locator('.zoomStops [aria-label="Panorama"]').click()
    wait_zoom("by('pano').style.opacity==='1' && by('fovRead')?.textContent")
    page.keyboard.press('=')
    wait_zoom("by('fovRead').textContent==='1,31×'")
    page.locator('#pano [data-act="begin"]').click()
    page.wait_for_selector('#lens')
    assert page.evaluate("game.pose.zoom")==1.31, page.evaluate("[game.pose, by('zoomRead').textContent]")
    for value, label in [(1.35,'1,35×'),(1.4,'1,4×'),(1.45,'1,45×')]:
        page.locator('#lensZoom').evaluate("(el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))}",value)
        expect(page.locator('#zoomRead')).to_have_text(label)
        assert page.evaluate("game.ladder.at(-1)[3]")==value
    page.keyboard.press('=')
    wait_zoom("game.pose.zoom===1.5")
    page.set_viewport_size({'width':844,'height':390})
    expect(page.locator('#zoomRead')).to_be_visible()
    page.locator('[data-act=zin]').hover()
    page.mouse.down()
    wait_zoom("game.pose.zoom>1.65")
    page.mouse.up()
    wait_zoom("game.pose.zoom===lensValue(game.zoomGoal)")
    page.set_viewport_size({'width':390,'height':844})
    page.goto(url+'?zoom#sleza')
    page.locator('#globeControl [data-act=closer]').hover()
    page.mouse.down()
    wait_zoom("scene==='planner' && !ground.opened && by('explore').hidden")
    expect(page.locator('.position:visible')).to_have_count(3)
    assert page.locator('.leaflet-image-layer').bounding_box()['width']>200
    wait_zoom("by('pano').style.opacity==='1'")
    page.mouse.up()
    page.locator('#pano [data-act=further]').hover()
    page.mouse.down()
    wait_zoom("scene==='explore' && !by('explore').inert")
    page.mouse.up()
    print('Pinch midpoint, panel isolation, station stops, hold both ways and lens precision OK')
    page.goto(url+'#wroclaw')
    assert page.locator('.cityMap button').count()==8
    click(page,'chooseCity')
    click(page,'look')
    page.locator('#pano:visible').wait_for()
    page.locator('#pano [data-act="begin"]').click()
    page.locator('#lens').wait_for()
    assert page.evaluate("game.m.id==='ostrow'")
    click(page,'shoot')
    page.locator('#finalPic').wait_for()
    click(page,'home')
    click(page,'profile')
    click(page,'awards')
    expect(page.locator('#dialog .how')).to_have_count(25)
    print('Wroclaw, panorama, viewfinder and achievements OK')
    page.goto(url+'editor.html')
    page.locator('#try:enabled').wait_for()
    page.locator('#photo').set_input_files(Path(__file__).resolve().parents[1]/'dist/assets/scouting/ostrow.jpg')
    page.locator('#source:not([hidden])').wait_for(state='attached')
    page.locator('#try').click()
    page.locator('#snap').click()
    assert '/ 10 000' in page.inner_text('#feedback')
    with page.expect_download() as downloaded:
        page.locator('button[type=submit]').click()
    file=downloaded.value.path()
    project=json.loads(file.read_text())
    assert project['photo'].startswith('data:image/jpeg;base64,')
    page.goto(url)
    click(page,'info')
    project['config']['title']='<b>test</b>'
    page.locator('#customProject').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(project).encode()})
    page.get_by_text(re.compile('Błędny projekt')).wait_for()
    page.locator('#customProject').set_input_files(file)
    click(page,'begin')
    click(page,'shoot')
    page.locator('#finalPic').wait_for()
    assert page.evaluate("game.m.custom && !records.studio && !game.remote")
    assert not page.locator('[data-act=share]:visible').count()
    print('Editor photo, JSON export, invalid import and unranked custom round OK')
    page.goto(url+'?test=atlas#atlas=__proto__')
    page.locator('#placeSearch').wait_for()
    if page.locator('#atlasMode').count():
        page.select_option('#atlasMode','place')
        expect(page.locator('.placeCard img').first).to_have_js_property('complete', True)
        page.locator('.placeCard img').first.evaluate('img=>img.decode()')
        if page.locator('#moreViews').is_visible():
            page.locator('#moreViews').click()
            assert page.locator('.placeCard').count()>36
        page.select_option('#atlasMode','frame')
    expect(page.locator('.atlasCard img')).to_have_count(30)
    for photo in page.locator('.atlasCard img').all():
        photo.scroll_into_view_if_needed()
        expect(photo).to_have_js_property('complete', True)
        photo.evaluate('img=>img.decode()')
    page.locator('#placeSearch').fill('Polska')
    assert page.locator('.atlasCard:visible').count()>=25
    page.locator('#placeSearch').fill('wroclaw')
    expect(page.locator('.atlasCard:visible')).to_have_count(1)
    page.select_option('#continent','Azja')
    expect(page.locator('.atlasCard:visible')).to_have_count(0)
    page.select_option('#continent','')
    click(page,'frame')
    page.locator('[data-act=atlasStart]:enabled').wait_for()
    page.evaluate("""()=>{
      const b=document.querySelector('[data-act=atlasStart]');
      b.click();window.firstGame=game;b.click()
    }""")
    assert page.evaluate("game===firstGame&&game.m.id==='ostrow'&&!game.remote&&!game.attempt")
    page.locator('#lensZoom').focus()
    page.keyboard.press('Home')
    for _ in range(60):
        page.keyboard.press('ArrowRight')
    wait_zoom("game.pose.zoom===1.6")
    # Use the actual pointer handler for composition. Advance only the shutter clock.
    x,y,dx,dy=page.evaluate("""()=>{
      const r=by('finder').getBoundingClientRect(),m=game.m;
      const z=geometry(m,game.v,game.pose,r.width,r.height);
      return [r.left+r.width*.5,r.top+r.height*.5,r.width*m.x-z.x,r.height*m.y-z.y]
    }""")
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+dx,y+dy,steps=6)
    page.mouse.up()
    page.evaluate("""()=>{
      game.last=0;run(game.start+game.m.peak*18000);shoot()
    }""")
    page.locator('#finalPic').wait_for()
    assert page.evaluate("lastShot.score.points>9900&&!records[game.m.key]&&!game.remote")
    assert not page.locator('#results [download], #saveBtn, #results [data-act=share]').count()
    click(page,'replay')
    page.locator('#replay:visible').wait_for()
    click(page,'retry')
    page.locator('#lens').wait_for()
    page.evaluate('run(game.start+90001)')
    click(page,'retry')
    click(page,'pause')
    page.locator('#dialog [data-act=atlas]').click()
    page.locator('#placeSearch').fill('Himalaje')
    click(page,'frame')
    click(page,'atlasMap')
    pin=page.locator('.atlasPin[title*="Kala Patthar"]')
    pin.wait_for()
    assert page.evaluate('leaflet.getCenter().distanceTo(coords(localPhotos.everest[0]))<10')
    pin.click()
    click(page,'atlasPano')
    page.locator('#pano [data-act=frame]:visible').click()
    click(page,'atlasStart')
    assert page.evaluate("game.m.id==='everest'&&game.m.frame&&game.m.custom&&!ground.opened")
    click(page,'shoot')
    click(page,'home')
    assert page.evaluate("!draft&&scene==='explore'&&!game")
    print('Atlas search, real drag, single start, score isolation, replay, timeout and 360 return OK')
    place = dict(id='Q987654321', commercialUse=False, country='Polska', continent='Europa', kind='Jezioro',
                 name='Test <img src=x>', text='Opis', point=dict(lat=53, lon=19),
                 photo=dict(file='Lake.jpg', sha1='a'*40, author='A <b>B</b>', authorSite='example.org',
                            license='CC BY 4.0', licensePath='licenses/by/4.0'))
    rows = [place, place, None, dict(place, id='Q126', commercialUse=True), dict(place, id='../data'),
            dict(place, id='Q123', photo=dict(place['photo'], license='CC0')),
            dict(place, id='Q125', photo=dict(place['photo'], authorSite='example.org/" onclick="alert(1)')),
            dict(place, id='Q124', photo=dict(place['photo'], sha1='../secret'))]
    page.route('**/places/index.json', lambda r: r.fulfill(json=rows))
    page.route('**/places/*.webp', lambda r: r.fulfill(path=Path(__file__).resolve().parents[1]/'dist/assets/sleza.webp'))
    page.goto(url+'?test=place#atlas=Q987654321')
    expect(page.locator('.atlasBrief h2')).to_have_text(place['name'])
    expect(page.locator('.photoCredit a', has_text='example.org')).to_have_attribute('href', 'https://example.org/')
    from urllib.parse import parse_qs, urlsplit
    report = urlsplit(page.get_by_text('Zgłoś miejsce lub zdjęcie').get_attribute('href'))
    assert report.scheme == 'mailto' and report.path == 'bartek@devince.dev'
    params = parse_qs(report.query)
    assert set(params) == {'subject', 'body'} and '#atlas=Q987654321' in params['body'][0]
    assert 'File:Lake.jpg' in params['body'][0] and place['name'] in params['body'][0]
    assert not page.locator('.atlasBrief :is(b,img), [data-act=atlasStart]').count()
    assert page.evaluate("atlasItems.length===atlas.length+1 && !atlasCamera(atlasItems.at(-1))")
    click(page,'atlasMap')
    pin = page.locator('.atlasPin[title*="Test"]')
    pin.wait_for()
    assert page.evaluate('leaflet.getCenter().distanceTo([53,19])<10')
    pin.click()
    expect(page.locator('.atlasBrief h2')).to_have_text(place['name'])
    page.route('**/places/index.json', lambda r: r.fulfill(status=503))
    page.goto(url+'?test=offline#atlas')
    page.locator('.atlasCard').first.wait_for()
    assert page.evaluate('atlasItems.length===atlas.length')
    print('Place validation, attribution, map pin, deep link and catalogue failure fallback OK')
    # Simulate the local pilot without shipping its editor or drafts to the public server.
    for file in ('review.html', 'review.css', 'review.js'):
        page.route('**/'+file, lambda r: r.fulfill(path=Path(__file__).with_name(r.request.url.split('/')[-1])))
    page.route('**/published.json', lambda r: r.fulfill(json=[]))
    page.route('**/places/index.json', lambda r: r.fulfill(json=[place]))
    def missing_photo(route):
        route.fulfill(status=404)
    page.route('**/places/*.webp', missing_photo)
    page.goto(url+'review.html')
    expect(page.locator('#picture')).to_contain_text('Nie udało się')
    expect(page.locator('#checked')).to_be_disabled()
    expect(page.locator('#approve')).to_be_disabled()
    expect(page.locator('#picture img')).to_have_count(0)
    page.unroute('**/places/*.webp', missing_photo)
    page.locator('#queue button').first.click()
    page.locator('#photo').evaluate('img=>img.decode()')
    page.check('#checked')
    expect(page.locator('#approve')).to_be_enabled()
    print('Review photo failure, approval guard and retry OK')
    assert not errors, errors
    browser.close()

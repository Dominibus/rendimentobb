"""Run from repo root with firebase.pro-test.json and the local demo project."""
import json
import os
import secrets
from urllib.request import Request, urlopen
import shutil
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
from collaudo_browser import BASE, ROOT, serve

PROJECT = 'demo-rendimentobb-security'
SDK = 'https://www.gstatic.com/firebasejs/12.1.0/'
AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:'
DB = 'http://127.0.0.1:8089/v1/projects/'+PROJECT+'/databases/(default)/documents/users/'


def local(url, data, method='POST'):
    req = Request(url, json.dumps(data).encode(), {
        'Authorization':'Bearer owner','Content-Type':'application/json'}, method=method)
    with urlopen(req, timeout=8) as response:
        return json.load(response)


def offline(route):
    url = route.request.url
    if url.startswith(('http://127.0.0.1:9099/', 'http://127.0.0.1:8089/')):
        return route.continue_()
    if url.startswith(SDK):
        path = ROOT/'security-tests/node_modules/firebase'/urlparse(url).path.split('/')[-1]
        return route.fulfill(path=path,content_type='text/javascript',headers={'Access-Control-Allow-Origin':'*'})
    if url.startswith(BASE+'/js/firebase-config.js'):
        return route.fulfill(content_type='text/javascript',body=f"""
        export const firebaseConfig={{projectId:'{PROJECT}',apiKey:'demo',appId:'demo'}};
        """)
    if url.startswith(BASE+'/js/firebase-init.js'):
        source = (ROOT/'js/firebase-init.js').read_text()
        source = source.replace('export const auth = getAuth(app);',f"""
        import {{connectAuthEmulator}} from '{SDK}firebase-auth.js';
        export const auth = getAuth(app);
        if (!auth.emulatorConfig) connectAuthEmulator(auth,'http://127.0.0.1:9099');
        """).replace('export const db = getFirestore(app);',f"""
        import {{connectFirestoreEmulator}} from '{SDK}firebase-firestore.js';
        export const db = getFirestore(app);
        if(!window.__rbTestDb) {{
          connectFirestoreEmulator(db,'127.0.0.1',8089);
          window.__rbTestDb=true;
        }}
        """)
        return route.fulfill(content_type='text/javascript',body=source)
    return serve(route)


def check(p, plan):
    credentials = dict(email=secrets.token_hex(5)+'@example.test',password=secrets.token_hex(16))
    uid = local(AUTH+'signUp?key=demo',credentials)['localId']
    local(AUTH+'update?key=demo',dict(localId=uid,emailVerified=True))
    local(DB+uid,{'fields':{'plan':{'stringValue':'free'},'sandboxPlan':{'stringValue':plan}}},'PATCH')
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route('**/*',offline)
    p.context.grant_permissions(['local-network-access'],origin=BASE)
    p.set_default_timeout(15000)
    p.goto(BASE+'/login/')
    p.locator('#email').fill(credentials['email'])
    p.locator('#password').fill(credentials['password'])
    p.locator('#authBtn').click()
    expect(p).to_have_url(BASE+'/dashboard/', timeout=15000)
    def verify():
        p.wait_for_function('([id,plan])=>window.currentUser?.uid===id && window.currentPlan===plan',arg=[uid,plan])
        access = p.evaluate('window.getUserAccess()')
        expected = dict(isLogged=True, isAdmin=False, isPro=plan=='pro',
                        isInvestor=plan=='investor', isFree=plan=='free',
                        canSeeFullAnalysis=plan!='free', canDownloadPDF=plan=='pro',
                        isPaid=plan!='free')
        assert expected.items() <= access.items(), (plan,p.url,access)
    verify()
    print(plan, 'login OK')
    if plan == 'free':
        p.goto(BASE+'/mutui/')
        verify()
        p.evaluate("localStorage.setItem('selected_city', 'volla')")
        for field, value in dict(amount='60000', years='20', rate='4', income='25550').items():
            p.locator('#'+field).fill(value)
        p.locator('[data-mortgage-transfer]').click()
        expect(p).to_have_url(BASE+'/tool/')
        verify()
        expect(p.locator('#priceNight')).to_have_value('100.00')
        expect(p.locator('#occupancy')).to_have_value('70')
        expect(p.locator('#interestRate')).to_have_value('4')
        expect(p.locator('#loanYears')).to_have_value('20')
        p.locator('#price').fill('100000')
        expect(p.locator('#equity')).to_have_value('40000')
        assert p.evaluate("Number(document.getElementById('priceNight').value)*365*Number(document.getElementById('occupancy').value)/100") == 25550
        p.locator('#expenses').fill('400')
        p.locator('#analyze-btn').click()
        expect(p.locator('#tool-result-city')).to_have_text('Località non indicata · Scenario base')
        print('Mutui → Analizza: ricavi originali preservati, capitale proprio riconciliato, nessuna località ereditata')
    p.goto(BASE+'/immobili/candidati/')
    verify()
    for key,value in dict(reference='T1',city='Roma',price='150000',sqm='70').items():
        p.locator('#candidate-input-'+key).fill(value)
    p.locator('#candidate-manual button').first.click()
    p.once('dialog',lambda dialog:dialog.accept())
    p.locator('#candidate-rows a[href^="/tool/"]').first.click()
    expect(p.locator('#price')).to_have_value('150000')
    verify()
    assert len(p.context.pages)==1
    p.reload()
    verify()
    assert not errors, errors
    print(plan, 'sessione e permessi OK')
    if plan=='free':
        return
    local(DB+uid+'?updateMask.fieldPaths=sandboxPlan',
          {'fields':{'sandboxPlan':{'stringValue':'free'}}},'PATCH')
    p.wait_for_function("id=>window.currentUser?.uid===id && window.currentPlan==='free'",arg=uid)
    access = p.evaluate('window.getUserAccess()')
    assert access['isFree'] and not access['canDownloadPDF'] and not access['canSeeFullAnalysis'], access
    assert not errors, errors
    print(plan, '→ Free OK')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=None if os.getenv('GITHUB_ACTIONS') else shutil.which('chromium'))
        for plan in ("free","investor","pro"):
          for width in (390,1366):
            page = browser.new_page(locale='it-IT',service_workers='block',viewport={'width':width,'height':844})
            print(width)
            check(page, plan)
            page.context.close()
        browser.close()

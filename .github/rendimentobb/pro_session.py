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


def check(p):
    credentials = dict(email=secrets.token_hex(5)+'@example.test',password=secrets.token_hex(16))
    uid = local(AUTH+'signUp?key=demo',credentials)['localId']
    local(AUTH+'update?key=demo',dict(localId=uid,emailVerified=True))
    local(DB+uid,{'fields':{'plan':{'stringValue':'free'},'sandboxPlan':{'stringValue':'pro'}}},'PATCH')
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route('**/*',offline)
    p.context.grant_permissions(['local-network-access'],origin=BASE)
    p.set_default_timeout(15000)
    p.goto(BASE+'/dashboard/')
    p.wait_for_function('!!window.firebaseAuth')
    p.evaluate("""async ([sdk,c])=>{
        const {signInWithEmailAndPassword}=await import(sdk+'firebase-auth.js');
        await signInWithEmailAndPassword(window.firebaseAuth,c.email,c.password);
    }""",[SDK,credentials])
    def pro():
        p.wait_for_function("id=>window.currentUser?.uid===id && window.currentPlan==='pro'",arg=uid)
        access = p.evaluate('window.getUserAccess()')
        assert access['isPro'] and access['canDownloadPDF'] and not access['isAdmin'], access
        print('Pro OK',p.url)
    pro()
    p.goto(BASE+'/immobili/candidati/')
    pro()
    for key,value in dict(reference='T1',city='Roma',price='150000',sqm='70').items():
        p.locator('#candidate-input-'+key).fill(value)
    p.locator('#candidate-manual button').first.click()
    p.once('dialog',lambda dialog:dialog.accept())
    p.locator('#candidate-rows a[href^="/tool/"]').first.click()
    expect(p.locator('#price')).to_have_value('150000')
    pro()
    assert len(p.context.pages)==1
    p.reload()
    pro()
    local(DB+uid+'?updateMask.fieldPaths=sandboxPlan',
          {'fields':{'sandboxPlan':{'stringValue':'free'}}},'PATCH')
    p.wait_for_function("id=>window.currentUser?.uid===id && window.currentPlan==='free'",arg=uid)
    access = p.evaluate('window.getUserAccess()')
    assert access['isFree'] and not access['canDownloadPDF'] and not access['canSeeFullAnalysis'], access
    assert not errors, errors
    print('Free OK, accesso Pro revocato nella stessa sessione')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=None if os.getenv('GITHUB_ACTIONS') else shutil.which('chromium'))
        for width in (1366,390):
            page = browser.new_page(service_workers='block',viewport={'width':width,'height':844})
            print(width)
            check(page)
            page.context.close()
        browser.close()

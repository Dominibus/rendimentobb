"""Eseguire dalla radice del candidato con Playwright Python e Chromium."""
import mimetypes
import argparse
import os
import shutil
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect

BASE = 'http://localhost:8666'
ROOT = Path.cwd()


def serve(route):
    url = urlparse(route.request.url)
    if url.netloc != 'localhost:8666' or route.request.method != 'GET':
        return route.abort()
    path = (ROOT / url.path.lstrip('/')).resolve()
    if path.is_dir():
        path = (path / 'index.html').resolve()
    if not path.is_relative_to(ROOT) or not path.is_file():
        return route.fulfill(status=404, body='')
    route.fulfill(path=path, content_type=mimetypes.guess_type(str(path))[0] or 'application/octet-stream')


def check_width(page, width):
    page.wait_for_load_state("load")
    page.evaluate("document.fonts.ready")
    sizes = page.evaluate("""() => ({
        body: document.body.scrollWidth, root: document.documentElement.scrollWidth,
        overflow: [...document.body.querySelectorAll('*')].filter(e => e.clientWidth && e.scrollWidth > e.clientWidth+1 && !e.closest('#rb-mobile')).slice(0,10).map(e=>[e.tagName,e.id,String(e.className).slice(0,30),e.scrollWidth,e.clientWidth]),
        wide: [...document.body.querySelectorAll('*')].filter(e => !e.closest('#rb-mobile') && e.getBoundingClientRect().right > innerWidth + 0.5)
            .slice(0,12).map(e => [e.tagName,e.id,String(e.className).slice(0,45),Math.round(e.getBoundingClientRect().right)])
    })""")
    assert max(sizes['body'], sizes['root']) <= width, (page.url, width, sizes)


def smoke(browser, width):
    page = browser.new_page(viewport={'width': width, 'height': 844},
                            service_workers='block', locale='it-IT')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/*', serve)
    page.set_default_timeout(5000)
    page.goto(BASE + '/gestione-commerciale/?demo=1&discard=1')
    page.get_by_role('button', name='Rifiuta analytics').click()
    period = page.locator('[data-field=period]')
    period.select_option('9')
    page.locator('.cw-tabs').get_by_text('Autopilot', exact=True).click()
    for lang, prefix in [('en', '/en'), ('it', '')]:
        if width < 600:
            page.locator('#rb-burger').click()
        page.locator(f'[data-lang={lang}]:visible').first.click()
        expect(page).to_have_url(BASE + prefix + '/gestione-commerciale/?demo=1&view=autopilot&month=9')
        expect(page.locator('.cw-tabs [aria-current=page]')).to_have_text('Autopilot')
        expect(period).to_have_value('9')
        picker = page.locator('[data-field=workspace]')
        expect(picker).to_be_visible()
        assert picker.evaluate('e => e.offsetWidth > 100 && e.offsetWidth <= e.parentElement.clientWidth')
        picker.focus()
        expect(picker).to_be_focused()
        check_width(page, width)
    page.goto(BASE + '/immobili/candidati/')
    for key, value in dict(reference='T1', city='Roma', price='150000', sqm='70').items():
        page.locator('#candidate-input-' + key).fill(value)
    submit = page.locator('#candidate-manual button').first
    page.evaluate('document.fonts.ready.then(() => true)')
    submit.evaluate("button => button.scrollIntoView({block: 'center', behavior: 'instant'})")
    submit.click()
    link = page.locator('#candidate-rows a[href^="/tool/"]').first
    expect(link).to_be_visible()
    page.once('dialog', lambda dialog: dialog.dismiss())
    link.click()
    expect(link).to_be_visible()
    page.once('dialog', lambda dialog: dialog.accept())
    link.click()
    expect(page.locator('#price')).to_have_value('150000')
    expect(page).to_have_url(BASE + '/tool/?from=candidate')
    assert len(page.context.pages) == 1
    page.locator("#rb-analysis-insights > summary").click()
    page.locator("[data-tool-tab=scenarios]").click()
    expect(page.locator("#scenario-start a")).to_be_visible()
    check_width(page, width)
    page.goto(BASE + '/plans.html')
    check_width(page, width)
    for selector in ['.rb197-plan-links', '.plan-report-links']:
        page.mouse.move(0, 0)
        primary = page.locator(selector + ' a').first
        expect(primary).to_be_visible()
        for state in ['rest', 'hover']:
            if state == 'hover':
                primary.hover()
            expect(primary).to_have_css('-webkit-text-fill-color', 'rgb(255, 255, 255)')
            expect(primary).to_have_css('background-color', 'rgb(5, 76, 59)' if state == 'hover' else 'rgb(7, 106, 81)')
    assert page.locator('section.legal-card').evaluate_all("""cards =>
        cards.length >= 3 && cards.every(c => parseFloat(getComputedStyle(c).paddingLeft) >= 16
        && c.scrollWidth <= c.clientWidth + 1)""")
    assert not errors, errors
    page.context.close()
    print(f'OK {width}px · IT/EN/IT · Autopilot · mese 9 · annulla e trasferisci')


def mortgage_city_regression(browser):
    # The pending transfer survives authentication latency without inheriting
    # the last municipality's illustrative financial inputs.
    page = browser.new_page(service_workers='block', locale='it-IT')
    page.route('**/*', serve)
    page.add_init_script("""() => {
      if (location.pathname.startsWith('/tool/')) {
        localStorage.setItem('selected_city', 'volla');
        sessionStorage.setItem('rb_mortgage_scenario_v1', JSON.stringify({
          version: 1, ownerUid: null, createdAt: Date.now(), amount:60000,
          years:20, rate:4, income:25550
        }));
      }
    }""")
    page.goto(BASE + '/tool/')
    expect(page.locator('#priceNight')).to_have_value('')
    expect(page.locator('#occupancy')).to_have_value('70')
    page.context.close()
    print('OK · scenario mutuo in attesa · nessun ricavo illustrativo ereditato')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument("--engine", choices=["chromium", "webkit"], default="chromium")
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = (pw.webkit.launch() if args.engine == "webkit" else pw.chromium.launch(executable_path=None if os.getenv("GITHUB_ACTIONS") else shutil.which("chromium")))
        print(args.engine, browser.version)
        mortgage_city_regression(browser)
        for width in [1366, 1280, 390, 360]:
            smoke(browser, width)
        browser.close()

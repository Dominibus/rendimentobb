"""Public pages only. Offline by default. No cookie, credentials or retry."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import build_opener, HTTPRedirectHandler
from time import monotonic
import argparse, json, xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
HOSTS = ('www.rendimentobb.it', 'www.rendimentobb.com')
class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1 = self.titles = 0
        self.canon = []
        self.lang = ''
        self.alternates = []
        self.noindex = False

    def handle_starttag(self, name, attrs):
        d = dict(attrs)
        self.h1 += name == 'h1'
        self.titles += name == 'title'
        if name == 'html':
            self.lang = d.get('lang')
        if name == 'link' and d.get('rel') == 'canonical':
            self.canon.append(d.get('href'))
        if name == 'link' and d.get('hreflang'):
            self.alternates.append(d['hreflang'])
        if name == 'meta' and d.get('name') == 'robots':
            self.noindex |= 'noindex' in d.get('content','').lower()

def check(path, host=None):
    row = dict(host=host or 'local', path=path)
    start = monotonic()
    try:
        if host:
            with build_opener(NoRedirect).open('https://'+host+path,timeout=10) as r:
                row['http'] = r.status
                data = r.read(2_000_001)
                if len(data)>2_000_000:
                    raise ValueError('oversize')
        else:
            file = (ROOT/path.lstrip('/')).resolve()
            if file.is_dir():
                file = file/'index.html'
            if not file.resolve().is_relative_to(ROOT) or file.suffix!='.html':
                raise ValueError('path')
            data = file.read_bytes()
        page = Page()
        page.feed(data.decode('utf-8'))
        row.update(bytes=len(data),lang=page.lang,h1=page.h1,title=page.titles,
                   canonical=page.canon,alternate=page.alternates,noindex=page.noindex)
        row['review'] = (page.h1!=1 or page.titles!=1 or page.noindex or
                         page.lang!=('en' if path.startswith('/en/') else 'it') or
                         page.canon!=['https://'+HOSTS[0]+path])
    except Exception as error:
        row.update(error=type(error).__name__,http=getattr(error,'code',None),review=True)
    if host:
        row['ms']=round(1000*(monotonic()-start))
    return row

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--online',action='store_true')
    if parser.parse_args().online:
        rows=[check(path,host) for host in HOSTS for path in ('/','/mutui/','/tool/','/en/demo/hospitality-pms/')]
    else:
        locs=[e.text for e in ET.parse(ROOT/'sitemap.xml').iterfind('.//{*}loc')]
        if len(set(locs))!=len(locs) or any(urlparse(u).hostname!=HOSTS[0] for u in locs):
            raise ValueError('sitemap host or duplicate')
        rows=[check(urlparse(u).path) for u in locs]
    print(json.dumps(rows,indent=2))
    raise SystemExit(int(any(row['review'] for row in rows)))

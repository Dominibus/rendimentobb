"""Generate a private review artifact from the ISTAT archive, never edit site data."""
import argparse
import datetime as dt
import hashlib
import importlib.util
import io
import json
import tempfile
import urllib.error
import urllib.request
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def module(name):
    spec = importlib.util.spec_from_file_location(name, ROOT/'scripts'/name)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


etl = module('build-tourism-context.py')
monitor = module('check-tourism-source.py')


class DirectOnly(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError('Unexpected redirect')


def download():
    req = urllib.request.Request(etl.SOURCE, headers={'User-Agent':'RendimentoBB-source-review/2.0'})
    with urllib.request.build_opener(DirectOnly).open(req, timeout=30) as response:
        payload = response.read(40_000_001)
    if len(payload) > 40_000_000:
        raise ValueError('Archive size limit')
    return payload


def fetch():
    for attempt in range(2):
        try:
            return download()
        except urllib.error.HTTPError as error:
            if attempt or error.code not in (502,503,504):
                raise
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if attempt:
                raise
        time.sleep(10)


def workbook(payload):
    with zipfile.ZipFile(io.BytesIO(payload)) as archive:
        files = [f for f in archive.infolist() if Path(f.filename).name == '2_dati_comunali.xlsx']
        if len(files) != 1 or files[0].file_size > 64_000_000:
            raise ValueError('Missing, duplicate or oversized workbook')
        data = archive.read(files[0])
    with zipfile.ZipFile(io.BytesIO(data)) as book:
        if len(book.namelist()) != len(set(book.namelist())) or sum(f.file_size for f in book.infolist()) > 400_000_000:
            raise ValueError('Workbook structure or size')
    return data


def diff(old, new):
    def values(dataset):
        result = {}
        for record in dataset['records']:
            for month, row in [(0, record)] + [(m['month'], m) for m in record['months']]:
                for field in ('arrivals', 'personNights'):
                    key = (record['istat'], month, field)
                    if key in result or type(row[field]) is not int or row[field] < 0:
                        raise ValueError('Invalid observation')
                    result[key] = row[field]
        return result
    a, b = values(old), values(new)
    if old['year'] != new['year'] or a.keys() != b.keys() or len(a) != 20*13*2:
        raise ValueError('Coverage or year mismatch')
    return [dict(istat=k[0], month=k[1] or None, measure=k[2], before=a[k], after=b[k])
            for k in sorted(a) if a[k] != b[k]]


def review(payload, out, report):
    report.update(monitor.compare(payload))
    data = workbook(payload)
    digest = hashlib.sha256(data).hexdigest()
    old = json.loads((ROOT/'data/tourism/istat-capitals-2025.json').read_text())
    report.update(workbookSHA256=digest, year=old['year'], published=False)
    if digest == old['source']['workbookSHA256']:
        report['comparison'] = 'same_workbook'
        return
    report.update(requiresReview=True, status='workbook_changed_requires_review')
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp)/'input.xlsx'
        path.write_bytes(data)
        sheets = etl.rows(path)
    years = sorted({r['values'][0] for rows in sheets.values() for r in rows
                    if type(r['values'][0]) is int and r['values'][0] > old['year']})
    report['newYearsRequiringMethodReview'] = years
    if years:
        raise ValueError('New year requires methodology review')
    capitals = json.loads((ROOT/'js/regional-capitals.js').read_text().split('Object.freeze(',1)[1].rsplit(');',1)[0])
    candidate = etl.build(sheets, capitals, old['year'], report['checkedAt'][:10], digest)
    changes = diff(old, candidate)
    report.update(comparison='observations', compared=520, changed=len(changes))
    if changes:
        with (out/'candidate.json').open('x') as f:
            json.dump(dict(published=False, requiresReview=True, changes=changes, dataset=candidate), f, indent=2)


def main(out):
    out = out.resolve()
    if out.is_relative_to(ROOT):
        raise ValueError('Use a new directory outside the repository')
    out.mkdir(parents=True, exist_ok=False)
    report = dict(checkedAt=dt.datetime.now(dt.timezone.utc).isoformat(), published=False,
                  sourceURL=etl.SOURCE, requiresReview=True)
    try:
        review(fetch(), out, report)
    except Exception as exc:
        report.update(status='check_failed', requiresReview=True, error=type(exc).__name__)
        if isinstance(exc, urllib.error.HTTPError):
            report['httpStatus'] = exc.code
        elif isinstance(exc, urllib.error.URLError):
            report['networkCause'] = type(exc.reason).__name__
        if type(exc) is ValueError and str(exc).startswith('New year'):
            report['reason'] = 'methodology_review'
    (out/'tourism-source.json').write_text(json.dumps(report, indent=2)+'\n')
    if __name__ == '__main__':
        print(json.dumps(report))
    return int(report['status']=='check_failed')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--output-dir', type=Path, required=True)
    raise SystemExit(main(parser.parse_args().output_dir))

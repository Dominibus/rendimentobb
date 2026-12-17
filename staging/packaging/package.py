"""Reproduce the verified PR #21 ZIP. No deploy, credentials or application tests."""
from hashlib import sha256
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import sys

here = Path(__file__).resolve().parent
root = here.parents[1]
manifest = json.loads((here / 'manifest.json').read_text())
overrides = {'configure.mjs', 'lib/stripe-plan-config.js', 'vercel.json',
             'package.json', 'package-lock.json'}
output = Path(sys.argv[1]) / 'rendimentobb-staging-vercel.zip'
output.parent.mkdir(parents=True, exist_ok=True)
with TemporaryDirectory() as temp:
    generated = Path(temp) / 'staging'
    # The generator needs a web config. Discard its fixture before packaging.
    run(['node', 'staging/build.mjs', 'rb-stg-rendimentobb',
         'rb-stg-rendimentobb.vercel.app', '1:123:web:abcd',
         'AIza' + 'a' * 35, str(generated)], cwd=root, check=True)
    (generated / 'public/config.js').unlink()
    files = {f.relative_to(generated).as_posix(): f for f in generated.rglob('*') if f.is_file()}
    files.update({name: here / Path(name).name for name in overrides})
    if set(files) != set(manifest) or len(files) != 28:
        raise ValueError('Unexpected file set')
    with ZipFile(output, 'w') as archive:
        for name in sorted(files):
            data = files[name].read_bytes()
            if sha256(data).hexdigest() != manifest[name]:
                raise ValueError('Unreviewed change: ' + name)
            # Original ZIP metadata, independent of Git check-out time and umask.
            late = name in {'configure.mjs', 'lib/stripe-plan-config.js', 'vercel.json'}
            entry = ZipInfo(name, (2026, 12, 17, 15, 1, 26) if late else (2026, 12, 17, 15, 0, 58))
            entry.create_system = 3
            entry.external_attr = 0o100600 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(output) as archive:
    if archive.testzip() or {n: sha256(archive.read(n)).hexdigest() for n in archive.namelist()} != manifest:
        raise ValueError('Archive integrity check failed')
print(sha256(output.read_bytes()).hexdigest(), output.name)

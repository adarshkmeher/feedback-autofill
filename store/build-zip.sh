#!/bin/sh
# Rebuild from an explicit runtime allowlist. Never append to a previous release.
set -eu
cd "$(dirname "$0")/.."
python3 - <<'PY'
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import re

manifest = json.loads(Path('manifest.json').read_text())
version = manifest['version']
assert re.fullmatch(r'\d+\.\d+\.\d+', version)
files = ['manifest.json', 'core.js', 'form.js', 'rating.js', 'panel.js', 'content.js',
         'popup.html', 'popup.js', 'icons/icon16.png', 'icons/icon32.png', 'icons/icon48.png', 'icons/icon128.png']
assert set(manifest['content_scripts'][0]['js']) <= set(files)
assert manifest['action']['default_popup'] in files
assert set(manifest['icons'].values()) <= set(files)
output = Path('store/out/erp-feedback-assistant-' + version + '.zip')
output.parent.mkdir(parents=True, exist_ok=True)
with ZipFile(output.with_suffix('.tmp'), 'w') as archive:
    for name in files:
        entry = ZipInfo(name)
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, Path(name).read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
output.with_suffix('.tmp').replace(output)
with ZipFile(output) as archive:
    assert archive.testzip() is None and archive.namelist() == files
checksum = sha256(output.read_bytes()).hexdigest()
output.with_suffix('.zip.sha256').write_text(checksum + '  ' + output.name + '\n')
print(f'{output}  {checksum}')
PY

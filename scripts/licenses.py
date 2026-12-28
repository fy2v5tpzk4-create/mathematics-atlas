"""Check the reviewed source inventory and the licence texts in the local build."""
from hashlib import sha256
from pathlib import Path
import json
import re
import subprocess

def require(ok, note):
    if not ok:
        raise SystemExit("Review required: " + note)

def read(name):
    return Path(name).read_text(encoding='utf8')

tracked = set(subprocess.check_output(['git','ls-files','-z']).decode().rstrip('\0').split('\0'))
manifest = {line.split('  ', 1)[1] for line in read('SHA256SUMS').splitlines()}
require(tracked == manifest | {'SHA256SUMS'}, 'tracked inventory')
root = json.loads(read('package.json'))
lock = json.loads(read('package-lock.json'))['packages']
require(root['license'] == lock['']['license'] == 'MIT', 'project metadata')
require(root['version'] == lock['']['version'] == '0.3.0-rc.1', 'version')
require(sha256(Path('LICENSE').read_bytes()).hexdigest() == '892759ee62d5b675b63f2774ff8e834b6a088a100d6a9413ea37ec6ec8f6f71b', 'original MIT text')
notices = read('THIRD_PARTY.txt')
require(notices.startswith(read('LICENSE')), 'MIT notice')
require(notices == read('dist/THIRD_PARTY.txt'), 'notice output')
index = read('THIRD_PARTY')
for path, item in lock.items():
    if not path:
        continue
    name = path.split('node_modules/')[-1]
    if name.startswith('@esbuild/') or name == 'esbuild':
        require(item['license'] == 'MIT' and item['version'] == root['dependencies']['esbuild'], name)
        continue
    licence = item.get('license')
    if name == 'jstat':
        require('Permission is hereby granted' in read(path + '/LICENSE'), name)
        licence = 'MIT'
    expected = {'mathjs': 'Apache-2.0', 'lucide': 'ISC'}.get(name, 'MIT')
    require(licence == expected, name + ' metadata')
    require(re.search(r'^'+re.escape(name)+r'\s+'+re.escape(item['version'])+r'\s', index, re.M), name + ' index')
    require(f"### {name} {item['version']} ({expected})" in notices, name + ' notice')
for file in ('licenses/LGPL-2.1.txt', 'licenses/ISC.txt', 'node_modules/lucide/LICENSE',
             'node_modules/mathjs/NOTICE', 'node_modules/mathjs/LICENSE', 'node_modules/jstat/LICENSE'):
    require(read(file).strip() in notices, file)
require(read('licenses/esbuild-MIT.txt') == read('node_modules/esbuild/LICENSE.md'), 'esbuild')
for credit in ('Timothy A. Davis', 'Mariusz Nowak', 'Johannes Baagøe', 'Cole Bemis', 'Jim Palmer'):
    require(credit in notices, credit)
print('Checked source inventory, MIT text,', len(lock)-1, 'npm lock entries and bundled notices.')

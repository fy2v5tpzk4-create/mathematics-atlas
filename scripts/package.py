"""Package only the reviewed files. Never take a directory or Git archive as input."""
from hashlib import sha256
from pathlib import Path, PurePosixPath
from subprocess import run
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import re
import sys

root = Path(__file__).resolve().parent.parent
out = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else root / 'dist' / 'packages'
manifest = root / 'SHA256SUMS'
if manifest.is_symlink():
    raise SystemExit('Invalid manifest')
files = {'SHA256SUMS': manifest.read_bytes()}
names = {'sha256sums'}
for line in files['SHA256SUMS'].decode('ascii').splitlines():
    match = re.fullmatch(r'([0-9a-f]{64})  ([\w./-]+)', line)
    if not match:
        raise SystemExit('Malformed manifest')
    expected, name = match.groups()
    path = PurePosixPath(name)
    if (path.is_absolute() or str(path) != name or name.casefold() in names
            or set(path.parts) & {'..', '.', '.git', 'dist', 'node_modules', '__pycache__'}):
        raise SystemExit('Unsafe or duplicate member')
    names.add(name.casefold())
    src = root / name
    if src != src.resolve(strict=True) or not src.is_file():
        raise SystemExit('Only ordinary files allowed')
    contents = src.read_bytes()
    if sha256(contents).hexdigest() != expected:
        raise SystemExit('Review changed file before packaging: ' + name)
    files[name] = contents
required = {'LICENSE', 'THIRD_PARTY', 'THIRD_PARTY.txt', 'RELEASE_MANIFEST.md',
            'README.md', 'README.en.md', 'src/app.js', '.github/workflows/ci.yml'}
if not required <= files.keys():
    raise SystemExit('Missing required file')
run(['node', 'build.js'], cwd=root, check=True)
if (root / 'dist/THIRD_PARTY.txt').read_bytes() != files['THIRD_PARTY.txt']:
    raise SystemExit('Recheck third-party notices')
out.mkdir(parents=True, exist_ok=True)
archive = out / 'Public-Source.zip'
with ZipFile(archive, 'w') as z:
    for name, data in sorted(files.items()):
        entry = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
        entry.create_system = 3
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(archive) as z:
    if z.testzip() or z.namelist() != sorted(files) or any(z.read(k) != v for k, v in files.items()):
        raise SystemExit('ZIP verification failed')
digest = sha256(archive.read_bytes()).hexdigest()
(out / 'SHA256SUMS.txt').write_bytes(f'{digest}  {archive.name}\n'.encode())
print(archive.name, len(files), 'files', archive.stat().st_size, 'bytes', digest)

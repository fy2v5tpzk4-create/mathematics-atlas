"""Read-only local release review. Prints categories and paths, never a matched credential."""
import re, subprocess, sys, zipfile, json
from collections import Counter
from pathlib import Path, PurePosixPath

rules={
  'private key':rb'-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----',
  'service token':rb'(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,}|(?:AKIA|ASIA)[A-Z0-9]{16}|sk-(?:proj-)?[A-Za-z0-9_-]{25,}|xox[baprs]-[a-zA-Z0-9-]{20,}|AIza[\w-]{35}|npm_[a-zA-Z0-9]{30,})',
  'password or token assignment':rb'''(?i)\b(?:password|passwd|api[_-]?key|access[_-]?token|private[_-]?key|secret|client[_-]?secret|auth[_-]?token)\s*['"]?\s*[:=]\s*['"][^'"\r\n]{8,}['"]''',
  'authorization header':rb'(?i)authorization\s*:\s*(?:bearer|basic)\s+[a-z0-9+/=._-]{12,}',
  'credential URL':rb'(?i)(?:https?|postgres|mysql|redis)://[^:@/\s]+:[^@/\s]+@',
  'home directory':rb'(?:/(?:Users|home)/[A-Za-z0-9_.-]+/|[A-Z]:\\Users\\[^\\\s]+\\)',
  'learner identifier':rb'(?i)student[_-]?(?:id|name)\s*[:=]\s*[A-Za-z0-9-]{4,}'
}
rules['student record'] = r'(?:学号|学生姓名)\s*[:：=]\s*[^\s]{2,}'.encode()
patterns={k:re.compile(v) for k,v in rules.items()}
findings=set()
counts=Counter()
attributions=set()
def inspect(name,data,stage):
    counts[stage]+=1
    for label,p in patterns.items():
        if p.search(data):findings.add((stage,name,label))
    for address in re.findall(rb'[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b',data):
        # Preserve the public credits in mathjs NOTICE, decimal.js and Alea headers.
        if address in (b'wjosdejong'+b'@gmail.com',b'M8ch88l'+b'@gmail.com',b'baagoe'+b'@baagoe.org',b'baagoe'+b'@baagoe.com') and name.endswith(('THIRD_PARTY.txt','Mathematics-Atlas.html')):
            attributions.add(address)
        else:findings.add((stage,name,'email review'))
    if re.search(r'(?i)(?:^|/)(?:\.env(?:\..+)?|\.npmrc|id_rsa|id_ed25519|credentials|cookies\.sqlite|.*\.(?:p12|pfx|pem|key|sqlite|db))$',name):
        findings.add((stage,name,'sensitive filename'))

def git(*args):return subprocess.check_output(['git',*args])
if Path('.git').exists():
    for name in git('ls-files','-z').decode().split('\0'):
        if name:inspect(name,Path(name).read_bytes(),'tracked worktree')
    # Inspect all objects, including past file contents and commit/tag metadata.
    objnames={l.split(' ',1)[0]:l.split(' ',1)[-1] for l in git('rev-list','--objects','--all').decode().splitlines()}
    data=git('cat-file','--batch-all-objects','--batch-check=%(objectname) %(objecttype)').decode()
    for line in data.splitlines():
        oid,kind=line.split()
        if kind in ('blob','commit','tag'):
            inspect(objnames.get(oid,oid),git('cat-file',kind,oid),'git '+kind)
else:
    for file in Path('.').rglob('*'):
        if file.is_file() and not set(file.parts)&{'dist','node_modules','__pycache__'}:
            inspect(str(file),file.read_bytes(),'source tree')
    print('No .git history present in this copy')
for path in sys.argv[1:]:
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        assert len(z.namelist())==len(set(z.namelist()))
        for filename in z.namelist():
            p=PurePosixPath(filename)
            assert not p.is_absolute() and '..' not in p.parts and '\\' not in filename
            inspect(filename,z.read(filename),Path(path).name)
lock=json.loads(Path('package-lock.json').read_text())['packages']
assert all(p['resolved'].startswith('https://registry.npmjs.org/') and p['integrity'].startswith('sha512-') for n,p in lock.items() if n)
print('Files / objects scanned:',dict(counts))
print('Pinned registry entries with integrity:',len(lock)-1)
print('Known public dependency credits retained:',len(attributions))
print('Unresolved matches:',len(findings))
for row in sorted(findings):print(*row)
if findings:sys.exit(1)

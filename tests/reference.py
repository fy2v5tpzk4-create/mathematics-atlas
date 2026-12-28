"""Independent evaluation in SymPy and mpmath. No Python dependency at run time."""
import json, subprocess, random
import sympy as sp
from mpmath import mp
mp.dps=100
rng=random.Random(9231)
checks=[]
for i in range(100):
 a,b=rng.randrange(-500,500),rng.randrange(1,40)
 for fn in ['sin','cos','atan','exp']:
  checks.append((f'{fn}({a}/{b})',getattr(mp,fn)(mp.mpf(a)/b)))
 checks.append((f'log({abs(a)+1}/{b})',mp.log(mp.mpf(abs(a)+1)/b)))
 checks.append((f'sqrt({abs(a)+1}/{b})',mp.sqrt(mp.mpf(abs(a)+1)/b)))
for i in range(100):
 a=[[rng.randrange(-15,16) for _ in range(3)] for _ in range(3)]
 checks.append(('det('+json.dumps(a)+')',int(sp.Matrix(a).det())))
for i in range(100):
 a,b=rng.randint(1,120),rng.randint(1,200)
 checks.append((f'combinations({a+b},{b})',int(sp.binomial(a+b,b))))
results=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {calculate} from './src/engine.js'
import {readFileSync} from 'node:fs'
const a=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(a.map(v=>calculate(v,{digits:50}))))
"""],input=json.dumps([s for s,_ in checks]),text=True))
worst=mp.mpf(0)
for (s,y),r in zip(checks,results,strict=True):
 if type(y)==int:
  assert r['status']=='exact' and str(y)==r['value'],(s,y,r)
 else:
  z=mp.mpf(r.get('approx',r['value']))
  error=abs(y-z)/max(abs(y),mp.mpf(1))
  assert error<mp.mpf('1e-48'),(s,y,r,error)
  worst=max(worst,error)
print('SymPy',sp.__version__,'200 integer cases and 600 mpmath cases at 100 dps, max |y-z|/max(1,|y|) =',mp.nstr(worst,6))

# Independent route checks. Only parse trusted local generator output.
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction
from itertools import permutations, product
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application

seeds = random.Random(5809709).sample(range(10**9), 64)
tasks = json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {paper} from './src/pathBank.js'
import {readFileSync} from 'node:fs'
const seeds=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(seeds.flatMap(s=>[0,1,2].flatMap(i=>['quad','prob'].map(k=>paper(k,s,i))))))
"""], input=json.dumps(seeds),text=True))
X = sp.Symbol('x', real=True)

def poly(text):
    return sp.Poly(parse_expr(text.replace('−','-').replace('²','**2'),local_dict={'x':X},
                   transformations=standard_transformations+(implicit_multiplication_application,)), X)

def rounded(number):
    return str(number.quantize(Decimal('0.01'), rounding=ROUND_HALF_UP))

total = 0
for task in tasks:
    p = task['params']
    ans = {f['id']: f['answer'] for f in task['fields']}
    prompts = {f['id']: f['label'] for f in task['fields']}
    working = {f['id']: f['steps'] for f in task['fields']}
    total += len(ans)
    if 'a' in p:
        F = poly(task['intro'].split('=')[1].split('·')[0])
        assert F == poly(ans['square']) and F.degree()==2
        axis, = sp.solve(F.diff().as_expr(), X)
        assert axis==int(ans['axis'])
        for form in working['square'].split(' = '):
            assert poly(form)==F
        axis_line,vertex_line=working['axis'].split('·')
        assert sp.sympify(axis_line.split(' = ')[2]) == axis
        assert vertex_line.strip()==f'V = ({axis}, {F.eval(axis)})'
        factorization,solution=working['valid'].split('⇒')
        assert poly(factorization.split(' = ')[1])==F
        assert f"x ≠ {ans['exclude']}" in factorization and solution.strip()=='x = '+ans['valid']
        for name in ['roots','radicals']:
            eq,mid,out=working[name].split(' ⇒ ')
            tmp=mid.split(' = ')
            height=int(eq.split(' = ')[1])
            shift=int(tmp[-1])
            assert (poly(tmp[0])-shift).mul_ground(F.LC())==F-height
            if len(tmp)==3:
                assert sp.sympify(tmp[1].replace('−','-'))==shift
            expected=set(sp.solve(F.as_expr()-height,X))
            assert {sp.sympify(out[4:].replace('±',op).replace('√'+str(shift),'sqrt('+str(shift)+')')) for op in '+-'} == expected
        for name in ['contact','away']:
            if name in ans:
                eq=working[name].split(' ⇒ ')[0].split(' = ')
                assert (poly(eq[0])-int(eq[1])).mul_ground(F.LC())==F-int(prompts[name].split('=')[1])
        roots = set(sp.solve(F.as_expr(), X))
        assert len(roots)==2 and roots==set(map(int,ans['roots'].split(',')))
        den = poly(prompts['exclude'].split('/')[1].split('=')[0])
        pole, = sp.solve(den.as_expr(),X)
        assert pole==int(ans['exclude']) and pole in roots
        assert {r for r in roots if den.eval(r)!=0}=={int(ans['valid'])}
        level = int(prompts['radicals'].split('=')[1].split()[0])
        actual = sp.solve(F.as_expr()-level, X)
        exact = [sp.sympify(ans['radicals'].replace('±',sign)) for sign in '+-']
        assert len(actual)==2 and set(actual)==set(exact)
        assert rounded(Decimal(str(sp.N(max(actual),80))))==ans['rounded']
        if 'contact' in ans:
            for key in ['contact','away']:
                shifted = F.as_expr()-int(prompts[key].split('=')[1])
                if key=='contact':
                    assert sp.roots(shifted,X)=={int(ans[key]):2}
                else:
                    assert sp.discriminant(shifted,X)<0 and ans[key]=='∅'
    else:
        red, blue = p['red'], p['blue']
        balls = range(red+blue)
        ids = product(balls,repeat=2) if p['replace'] else permutations(balls,2)
        draws = [(i<red,j<red) for i,j in ids]
        first = [b for a,b in draws if a]
        second = sum(b for _,b in draws)
        assert Fraction(ans['first'])==Fraction(len(first),len(draws))
        assert Fraction(ans['branch'])==Fraction(sum(first),len(first))
        assert Fraction(ans['joint'])==Fraction(sum(first),len(draws))
        for part in ['first','joint','base','group','all','zero']:
            if part not in ans:continue
            eq=working[part].split(' ≈ ')[0].split(' = ')
            vals=[sp.sympify(v.replace('×','*').replace('−','-')) for v in eq]
            assert all(v==vals[0] for v in vals) and len(vals)>=2
            if part!='all':assert vals[0]==sp.sympify(ans[part])
        assert Fraction(working['branch'].split('⇒ ')[1])==Fraction(ans['branch'])
        left,op,right=working['independent'].split(' · ')[1].split()
        assert Fraction(right)==Fraction(ans['branch']) and Fraction(left)==Fraction(second,len(draws))
        assert (op=='=')==(Fraction(left)==Fraction(right))
        assert (ans['independent']=='yes')==(sum(first)*len(draws)==len(first)*second)
        _,(_,w,x),(_,y,z) = task['table']
        assert int(ans['base'])==w+x and Fraction(ans['group'])==Fraction(w,w+x)
        assert ans['all']==rounded(Decimal(w+y)/Decimal(w+x+y+z))
        if 'zero' in ans:
            assert ans['zero']=='0' and ans['empty']=='undefined'
assert len(tasks)==384 and total==2944
print('64 fixed random seeds × 2 routes × 3 rounds =', len(tasks),'sets,', total,'answer fields checked with SymPy, labelled draws, Fraction and Decimal')

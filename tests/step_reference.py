"""Independent replay of printed working. Input comes only from trusted test generators."""
import json, random, re, subprocess
from collections import Counter
import sympy as S
from sympy.parsing.sympy_parser import parse_expr, standard_transformations, implicit_multiplication_application, convert_xor

x = S.Symbol('x', real=True)
rng = random.Random(418905)
rules = Counter()
def math_expr(s):
    return parse_expr(s.strip().replace('−','-').replace('²','**2').replace('√','sqrt'),
        local_dict={'x':x,'C':S.Symbol('C')}, transformations=standard_transformations+(convert_xor,implicit_multiplication_application))

def relation(s):
    l, op, r = re.split(r'(==|>=|<=|=|>|<)',s)
    return math_expr(l)-math_expr(r),op.replace('==','=')

def parse_set(text):
    if text=='ℝ':return S.Reals
    if text=='∅':return S.EmptySet
    if text.startswith('ℝ ∖ '): return S.Reals - parse_set(text[4:])
    if ' ∪ ' in text:return S.Union(*(parse_set(i) for i in text.split(' ∪ ')))
    if text[0]=='{':return S.FiniteSet(*(math_expr(t) for t in text[1:-1].split(',')))
    if '≠' in text: return domain(text)
    a,b=text[1:-1].split(',')
    return S.Interval(-S.oo if '∞' in a else math_expr(a), S.oo if '∞' in b else math_expr(b),
                   left_open=text[0]=='(',right_open=text[-1]==')')

def domain(cond):
    d=S.Reals
    if cond=='x ∈ ℝ':return d
    for c in cond.split(','):
        lhs,rhs=c.split('≠')
        d-=S.solveset(math_expr(lhs)-math_expr(rhs),x,domain=S.Reals)
    return d

def solve(expr,op):
    if op=='=':return S.solveset(expr,x,domain=S.Reals)
    rel={'<':S.Lt,'<=':S.Le,'>':S.Gt,'>=':S.Ge}[op](expr,0)
    if rel is S.true:return S.Reals
    if rel is S.false:return S.EmptySet
    return S.solve_univariate_inequality(rel,x,relational=False)

def same(a,b):
    assert S.cancel(a-b)==0, (a,b)

def replay(problem,answer):
    text,action,hole=problem
    steps=answer['steps']
    assert steps and steps[-1]['to']==answer['value'], (problem,answer)
    d=S.Reals if hole is None else S.Reals-S.FiniteSet(hole)
    rel=action=='solve' or bool(re.search('[<>=]',text))
    first=text+' = 0' if action=='solve' and not re.search('[<>=]',text) else text
    if rel:
        lhs,op=relation(first)
        expected=solve(lhs,op).intersect(d)
    for j,s in enumerate(steps):
        src,dst,rule=s['from'],s['to'],s['rule']
        rules[rule]+=1
        assert domain(s['condition'])==d, (text,s,d)
        if j:assert steps[j-1]['to']==src
        elif rel:
            f,o=relation(src)
            same(f,lhs)
            assert o==op
        else:same(math_expr(src),math_expr(first))
        if not rel:
            u,v=math_expr(src),math_expr(dst)
            if rule=='power':same(S.diff(u,x),v)
            elif rule=='integral':
                assert dst.endswith(' + C')
                same(S.diff(v,x),u)
            else:
                assert rule in ['collect','factor']
                same(u,v)
        elif rule in ['combine','collect']:
            a,b=relation(dst)
            assert b==op
            # Clearing denominators must change neither the truth set nor restrictions.
            assert solve(a,b).intersect(d)==expected, (text,dst,expected)
        else:
            assert rule in ['linear','quadratic','deflate','constant','sign']
            assert parse_set(dst)==expected,(text,dst,expected)
            assert (answer['status']=='none')==(expected==S.EmptySet)
    return len(steps)

cases=[]
for i in range(32):
    a=rng.choice([-7,-3,-1,1,2,6])
    b,r,k=rng.sample(range(-10,11),3)
    poly=f'{a}*(x-({b}))*(x-({r}))/3'
    for act in ['expand','factor','diff','integrate','solve']:cases.append((poly,act,None))
    cases.append((f'{poly}/(x-({b}))=0','auto',b))
    cases.append((f'{poly}/(x-({k}))'+['>','>=','<','<='][i%4]+'0','auto',k))
    cases.append((f'{poly}'+['<=','<','>','>='][i%4]+str(a),'auto',None))
    cases.append((f'({a}*x+({r}))/7=({b})','auto',None))
for t in ['x^2+1=0','x^2-2=0','x^3-x=0','x^2>=0','x^2>0','x^2<=0','x=x','1=2','1>=2','1/2=2/4']:
    cases.append((t,'auto',None))
cases.extend([('x/x=1','auto',0),('1/(1/x)>-1','auto',0),('x^0=1','auto',0)])
derivatives=['sin(2*x)*exp(x)','cos(x^2)','log(x+1)','tan(2*x)','(x^2+1)/(x-2)','(x^2+1)^x','(2*x+1)^(-2)']
systems=[]
for _ in range(90):
    A=S.Matrix(3,3,[rng.randint(-8,8) for i in range(9)])
    b=S.Matrix([rng.randint(-8,8) for i in range(3)])
    systems.append((A,b))
    if A.det()!=0:
        singular=A.copy()
        singular[2,:]=singular[1,:]
        systems.extend([(singular,b),(singular,singular*b)])
def mat(m):return '['+';'.join(','.join(map(str,row)) for row in m.tolist())+']'
expressions=[(t,k) for t,k,_ in cases]+[(s,'diff') for s in derivatives]+[(f'lusolve({mat(A)},{mat(b)})','auto') for A,b in systems]
answers=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {calculate} from './src/engine.js'
import {readFileSync} from 'node:fs'
console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(([s,action])=>calculate(s,{action}))))
"""],input=json.dumps(expressions),text=True))
count=0
for problem,answer in zip(cases,answers):
    try:count+=replay(problem,answer)
    except Exception:
        print('Failed step',problem,answer)
        raise
assert len(rules)==10,rules
for j,text in enumerate(derivatives):
    result=answers[len(cases)+j]
    assert result['code']=='originalDomain' and not result.get('steps')
    assert S.simplify(S.diff(math_expr(text),x)-math_expr(result['value']))==0,(text,result)
for (A,b),ans in zip(systems,answers[-len(systems):],strict=True):
    if A.rank()<A.row_join(b).rank(): assert ans['status']=='none'
    elif A.rank()<3:assert ans['code']=='rank'
    else:
        assert ans['status']=='exact'
        got=S.Matrix([S.Rational(v) for v in re.findall(r'-?\d+(?:/\d+)?',ans['value'])])
        assert A*got==b
print(len(cases),'worked cases,',count,'steps checked',dict(rules))
print(len(derivatives),'symbolic derivatives and',len(systems),'exact system solutions / classifications checked')

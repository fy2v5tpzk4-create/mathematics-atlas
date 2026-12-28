"""Independent SciPy cross-check of all distribution and test families (test only)."""
import json
import random
import subprocess

import numpy as np
import scipy
from scipy import stats

rng = random.Random(92319709)
requests,expected = [], []

def add(i, args, want, raw=None):
    requests.append([i,args]+([raw] if raw is not None else []))
    expected.append(want)

def table(x,y=None):
    return '\n'.join(map(str,x)) if y is None else '\n'.join(f'{a},{b}' for a,b in zip(x,y,strict=True))

for j in range(32):
    n,p,r = rng.randint(1,60),rng.randint(5,95)/100,rng.randint(1,10)
    rate,df = rng.randint(2,200)/10,rng.randint(2,50)
    m,s = rng.randint(-100,100)/10,rng.randint(2,100)/10
    q = [.01,.23,.50,.71,.99][j%5]
    N = rng.randint(max(2,n),100)
    K = min(rng.randint(1,N),N-1)
    laws = [
        (stats.binom(n,p),dict(n=n,p=p),True),
        (stats.poisson(rate),dict(l=rate),True),
        (stats.geom(p),dict(p=p),True),
        (stats.norm(m,s),dict(m=m,s=s),False),
        (stats.t(df),dict(v=df),False),
        (stats.chi2(df),dict(v=df),False),
        (stats.expon(scale=1/rate),dict(l=rate),False),
        (stats.uniform(),{},False),
        (stats.hypergeom(N,K,n),dict(N=N,K=K,n=n),True),
        (stats.nbinom(r,p),dict(r=r,p=p),True),
        (stats.triang(p),dict(p=p),False),
        (stats.norm(m,s/np.sqrt(n)),dict(m=m,s=s,n=n),False),
    ]
    for i,(d,params,disc) in enumerate(laws,12):
        a,z = [(0,1),(-5,3),(1,20),(2.2,5.7),(0,0),(39,40),(-15,-10),(0.1,.6)][j%8]
        left=np.ceil(a)-1 if disc else a
        prob=d.sf(left)-d.sf(z) if left>=d.mean() else d.cdf(z)-d.cdf(left)
        # Left and right coincide for empty discrete intervals.
        want={'P(a ≤ X ≤ b)': max(prob,0), 'F(b)':d.cdf(z),'Q(q)':d.ppf(q),
              'E(X)':d.mean(),'Var(X)':d.var() if np.isfinite(d.var()) else None}
        add(i,dict(params,a=a,z=z,q=q),want)

    x=rng.sample(range(-25,34),10)
    y=rng.sample(range(-25,34),10)
    raw=table(x,y)
    tail=[-1,0,1][j%3]
    alt=['less','two-sided','greater'][tail+1]
    null=.3
    def pvalue(z):
        return {1:stats.norm.sf(z),0:2*stats.norm.sf(abs(z)),-1:stats.norm.cdf(z)}[tail]
    def check(i,p,options={},data=raw):
        add(i,dict(options,t=tail),{'p':p},data)
    check(36,pvalue((np.mean(x)-null)*np.sqrt(len(x))/4),dict(h=null,s=4))
    check(37,stats.ttest_1samp(x,null,alternative=alt).pvalue,dict(h=null))
    for equal in [False,True]:
        check(38+equal,stats.ttest_ind(x,y,equal_var=equal,alternative=alt).pvalue)
    check(40,stats.ttest_rel(x,y,alternative=alt).pvalue)
    a,b=rng.randint(15,85),rng.randint(15,85)
    check(41,pvalue((a-50)/5),dict(x=a,X=100,p=.5))
    pool=(a+b)/200
    check(42,pvalue((a-b)/np.sqrt(200*pool*(1-pool))),dict(x=a,y=b,X=100,Y=100))
    obs=rng.choices(range(12,60),k=6)
    obs[-1]+=(-sum(obs))%6
    add(43,{}, {'p':stats.chisquare(obs).pvalue},table(obs,[sum(obs)//6]*6))
    other=rng.choices(range(25,50),k=6)
    add(44,{}, {'p':stats.chi2_contingency([obs,other],correction=False).pvalue},table(obs,other))
    sign=sum(v>null for v in x)
    check(45,stats.binomtest(sign,len(x),alternative=alt).pvalue,dict(h=null))
    check(46,stats.wilcoxon(np.array(x)-null,method='exact',alternative=alt).pvalue,dict(h=null))
    ranks=rng.sample(range(40),20)
    check(47,stats.mannwhitneyu(ranks[:10],ranks[10:],method='exact',alternative=alt).pvalue,
          data=table(ranks[:10],ranks[10:]))
    check(48,stats.pearsonr(x,y,alternative=alt).pvalue)
    dist=stats.binom(100,p)
    l,r=dist.cdf(a),dist.sf(a-1)
    check(49,{-1:l,0:min(1,2*min(l,r)),1:r}[tail],dict(x=a,X=100,p=p))

answers=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""
import {experiment} from './src/stats.js'
import {readFileSync} from 'node:fs'
const requests=JSON.parse(readFileSync(0,'utf8'))
console.log(JSON.stringify(requests.map(args => Object.fromEntries(experiment(...args).rows))))
"""],input=json.dumps(requests),text=True))
failures=[]
maxerr=0
checks=0
for req,want,got in zip(requests,expected,answers,strict=True):
    for key,val in want.items():
        checks+=1
        if val is None:
            assert got[key] is None
            continue
        delta=abs(got[key]-val)
        maxerr=max(delta,maxerr)
        if delta>1e-7 + 1e-8*abs(val):
            failures.append((req,key,val,got[key]))
assert not failures, (len(failures), failures[:8])
print('SciPy',scipy.__version__,len(requests),'experiments,',checks,'checks, max absolute error',maxerr)

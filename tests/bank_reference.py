"""Independent exact audit for the built-in practice bank.

Run from the repository root. --write refreshes the public inventory after
verification. Only the Node export reads production keys and solution text.
All reference calculations are separate Python/SymPy implementations.
"""
import argparse
import ast
import csv
import io
import itertools as it
import json
import math
import operator
import re
import subprocess
from decimal import Decimal, ROUND_HALF_UP
from fractions import Fraction as F
from pathlib import Path
from statistics import median

import sympy as S

x, y, k, t = S.symbols("x y k t", real=True)


def scalar(text):
    """Evaluate the final arithmetic substitution on a worked-solution line."""
    text = text.translate(str.maketrans({"×": "*", "÷": "/", "−": "-", "°": "", "²": "**2", "³": "**3"}))
    ops = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul,
           ast.Div: operator.truediv, ast.Pow: operator.pow}

    def read(node):
        if isinstance(node, ast.Constant) and type(node.value) is int:
            return F(node.value)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.USub):
            return -read(node.operand)
        if isinstance(node, ast.BinOp):
            a, b = read(node.left), read(node.right)
            if isinstance(node.op, ast.Pow):
                assert b in (2, 3)
                b = int(b)
            return ops[type(node.op)](a, b)
        raise AssertionError(text)

    return read(ast.parse(text, mode="eval").body)


def digits(s):
    return list(map(int, re.findall("[0-9]+", s)))


def main_value(f, params, steps):
    """Read actual problem numbers, not generator indices. Also check intermediate lines."""
    a, b, *rest = params + [None]
    first = steps[0]
    if f == 0:
        return F(a, b) + F(rest[0], rest[1])
    if f == 1:
        return a - F(a*b, 100)
    if f == 2:
        rhs = rest[0]
        assert first == f"{a}x = {rhs-b}"
        return S.solve(a*x+b-rhs, x)[0]
    if f == 3:
        return a + sum(b for _ in range(1, rest[0]))
    if f == 4:
        return F(rest[1]-b, rest[0]-a)
    if f == 5:
        assert 0 < a+b < 180
        return 180-(a+b)
    if f == 6:
        return (F(a) + F(b-a, 2))*rest[0]
    if f == 7:
        g = rest[1]**2+rest[0]
        assert first == f"g(2) = 4 + {rest[0]} = {g}"
        return a*g+b
    if f == 8:
        return S.solve(b + a*x, x)[0]
    if f == 9:
        return (rest[2]*S.Matrix([a, b])-S.Matrix(rest[:2]))[0]
    if f == 10:
        outcomes = [(i, j) for i, j in it.permutations(range(a+b), 2) if i < a]
        return F(sum(j < a for i, j in outcomes), len(outcomes))
    if f == 11:
        assert first == f"Σx = {sum(params)}"
        return F(sum(params), len(params))
    if f == 12:
        poly = x*x - a*x + b
        h = S.solve(poly.diff(x), x)[0]
        assert first == f"y = (x − {h})² + {b} − {h*h}"
        assert S.expand((x-h)**2+b-h*h-poly) == 0 and poly.diff(x, 2) > 0
        return poly.subs(x, h)
    if f == 13:
        derivative = S.diff(a*x**3-b*x, x)
        assert first == f"dy/dx = {derivative.coeff(x,2)}x² − {b}"
        return derivative.subs(x, rest[0])
    if f == 14:
        primitive = a*x**3/3 + b*x
        assert first.startswith(f"[{a}x³/3 + {b}x]₀² = ")
        assert S.diff(primitive, x) == a*x**2+b
        return S.integrate(a*x**2+b, (x, 0, 2))
    if f == 15:
        assert first == f"x > 0, {a}x = {b}" and a > 0 and b > 0
        return S.Rational(b, a)
    if f == 16:
        return S.Matrix([a,b,-rest[0]]).dot(S.Matrix(rest[1:4]))
    if f == 17:
        z = S.expand((a+b*S.I)*(rest[0]-rest[1]*S.I))
        assert first == f"z = {S.re(z)} + ({b*rest[0]} − {a*rest[1]})i"
        return S.im(z)
    if f == 18:
        return S.integrate(a+b*t, (t,0,rest[0]))
    if f == 19:
        return S.integrate(a*t, (t,0,b))
    if f == 20:
        return sum(1 for _ in it.combinations(range(a), 3))
    if f == 21:
        p = F(b, rest[0])
        pmf = [math.comb(a,i)*p**i*(1-p)**(a-i) for i in range(a+1)]
        assert sum(pmf) == 1
        mean = sum(i*q for i,q in enumerate(pmf))
        return sum((i-mean)**2*q for i,q in enumerate(pmf))
    if f == 22:
        assert first == "Cov(X,Y) = 0"
        # Two independent centred Rademacher variables with the specified variances.
        z = [rest[0]*i*S.sqrt(a)-rest[1]*j*S.sqrt(b) for i,j in it.product([-1,1],repeat=2)]
        return S.expand(sum(u*u for u in z)/4)
    if f == 23:
        return sum(F(b,a*a) for _ in range(a))
    if f == 24:
        # The companion matrix has precisely the specified characteristic roots.
        M = S.Matrix([[0,0,rest[0]],[1,0,-b],[0,1,a]])
        assert first == f"Σr = {M.trace()}, Σᵢ<ⱼ rᵢrⱼ = {M.charpoly().all_coeffs()[2]}"
        return (M*M).trace()
    if f == 25:
        return sum(rest[0]*i*i for i in range(a,b+1))
    if f == 26:
        M = S.Matrix(2,2,params)
        assert first == f"det(A) = {M.det()} ≠ 0" and M.det()
        return M.inv()[0,0]
    if f == 27:
        return S.Matrix(params[:3]).cross(S.Matrix(params[3:]))[0]
    if f == 28:
        assert first == f"eˣ = {a}" and a>0
        return S.cosh(S.log(a)).rewrite(S.exp)
    if f == 29:
        third = S.diff(a*S.exp(b*x), x, 3).subs(x,0)
        assert first == f"f‴(0) = {a} × {b}³" and scalar(first.split(" = ")[1]) == third
        return third/S.factorial(3)
    if f == 30:
        return S.solve(x+a*rest[4]+b*rest[2]-rest[0],x)[0]
    if f == 31:
        roots = S.solve(b*t-rest[0]*t**2/2,t)
        assert roots[0] == 0 < roots[1]
        assert steps[:2] == [f"t({b} − 5t) = 0, t > 0", f"t = {b}/5"]
        assert scalar(steps[1].split(" = ")[1]) == roots[1]
        return a*roots[1]
    if f == 32:
        # Magnitude of the acceleration for uniform circular motion at t=0.
        return -S.diff(a*S.cos(b*t/a), t, 2).subs(t,0)
    if f == 33:
        assert rest[1]==3 and first.startswith('E = λx²/(2l) = ')
        return S.integrate(b*t/a, (t,0,rest[0]))
    if f == 34:
        lo, hi, power = rest[:3]
        pdf = a*x**b
        assert S.integrate(pdf,(x,lo,hi)) == 1
        d = power+b
        assert first == f"E(X^{power}) = ∫₀¹ {a}x^{d} dx = [{a}x^{d+1}/({d+1})]₀¹"
        assert S.diff(a*x**(d+1)/(d+1),x)==pdf*x**power
        return S.integrate(pdf*x**power,(x,lo,hi))
    if f == 35:
        pgf = (a+x**b)/rest[0]
        assert pgf.subs(x,1)==1 and first == f"G′(s) = {b}s^{b-1}/{rest[0]}"
        assert S.diff(pgf,x) == b*x**(b-1)/rest[0]
        return sum(i*pgf.expand().coeff(x,i) for i in range(b+1))
    raise AssertionError(f)


def verify_main(zh, en):
    assert len(zh) == len(en) == 1080
    for j,(cn,q) in enumerate(zip(zh,en,strict=True)):
        numbers = digits(q["question"])
        assert sorted(numbers) == sorted(digits(cn["question"])), j
        f = q['family']
        body = q["steps"].splitlines()[:-1]
        value = F(main_value(f, numbers, body))
        expected = str(value)
        if q['sf']:
            n = Decimal(value.numerator) / Decimal(value.denominator)
            expected = str(n.quantize(Decimal(1).scaleb(n.adjusted()-2), rounding=ROUND_HALF_UP))
        for item in [cn, q]:
            assert item["id"] == j and F(item["num"],item["den"]) == value, item
            assert item["answer"] == (expected+" "+item["unit"]).strip(), item
            working = item["steps"].splitlines()
            assert working[-1] == ("≈ " if item["sf"] else "= ")+item["answer"]
            if f != 10:
                assert working[:-1] == body
            if f != 34:
                # The density integral is checked symbolically above.
                part = working[-2].split(" = ")[-1]
                assert scalar(part) == value, (j,part,value)
    print("Main bank: 1,080 displayed prompts, answer keys & arithmetic substitutions checked; two languages")


def school_checks():
    """New computations from quantities given in 0580 prompts. No application check expressions."""
    refs = {}
    def group(name, values, ids=None):
        refs.update({f"{name}.{j}":v for j,v in zip(ids or range(1,len(values)+1),values,strict=True)})

    group("C1",[
        max(i for i in range(1,85) if 84%i==126%i==0),
        37-9-(24-9)-(17-9),
        math.isqrt(196)-S.real_root(125,3),
        F("0.425").numerator,
        sorted(map(F,["0.62","5/8","61/100","0.605"]))[1],
        sum(map(F,["-4.5","-1.2","-1.2","-1.2","2.8"])),
        F(3)**(-4+6-3), F("0.000072")*10**5,
        F(round(48.2,-1)*round(19.1,-1))/F(str(round(0.407,1))),
        min(n for n in range(800,900) if (n+5)//10==86),
        F(156,sum([3,5,4]))*max([3,5,4]), F(68*60,96),
        2*F(2400,20)+F(2400,400),
        F(35*60,100), 12+60+60+17, F(160*115,100)-3
    ])
    group("C2",[
        (2*x*x-x*y).subs({x:-3,y:5}),
        S.expand((3*x-2)*(2*x+5)).coeff(x,1),
        S.log((S.Integer(2)**3)**4/2**5,2),
        S.solve([2*x+3*y-18,2*x-y-6],(x,y))[x],
        sum(-4<n<=3 for n in range(-4,4)),
        S.interpolate([4,9,16,25],x).subs(x,12),
        S.interpolate([(2,74),(8,38)],x).subs(x,5),
        F(-18,-4),
        S.solve(S.diff((x+5)*(x-9),x),x)[0]
    ],[1,2,4,5,6,7,9,10,11])
    group("C3",[4-7, 7-3*min(-2,4), F(-9,6), (7*x-12).subs(x,0), -8+5*3],[1,2,3,5,6])
    group("C4",[
        2*6+(6+2)-2, 2*3*4*4, F(7*25000,10**5),
        S.solve(8*x-6*14,x)[0], len(range(0,360,72)),
        S.solve(180*(x-2)-156*x,x)[0],90-37
    ])
    group("C5",[F("0.36")*750, 5*7+F((16-7)*5,2), F(9*9*40,360),
                S.integrate((7*(1-x/12))**2,(x,0,12)), (19-6)*11+6*(11-4)])
    group("C6",[S.sqrt((17-8)*(17+8)),13*S.sin(S.pi/6)])
    group("C7",[3-(-5-3)])
    bag="b"*3+"y"*5
    group("C8",[1-F(7,16), F(600,80)*6,
                F(sum(o.count("b")==1 for o in it.product(bag,repeat=2)),len(bag)**2)])
    group("C9",[
        54-(23+12), (max([12,23,17,15])-min([12,23,17,15]))-(max([14,20,16,18])-min([14,20,16,18])),
        F(sum([1]*3+[2]*5+[4]*2),10), F(115*72,360),
        S.interpolate([(4,19),(10,43)],x).subs(x,7)
    ])

    group("E1",[
        math.lcm(36,54), S.solve((47-x)+(38-x)+x+17-90,x)[0],
        max(S.solve(x**4-S.Rational(625,16),x)),
        F(2,10)+F(7,100)/(1-F(1,10)),
        median(map(F,["0.68","0.67","2/3","7/10","0.675"])),
        (F(5,6)-F(7,4))/F(-11,8)+F(1,5),
        S.Integer(81)**S.Rational(-3,4)*9**2,
        F("0.000072")/3000*10**8,
        F(str(round(39.7,-1)))*F(str(round(.083,2)))/F(str(round(.0192,2))),
        F(835*465,10000),
        S.solve([7*x-4*y,5*y-3*k,x+y+k-204],(x,y,k))[k],
        2/(F(1,48)+F(1,36)),
        S.solve(x*S.Rational(4,5)*S.Rational(21,20)-126,x)[0],
        min(i for i in range(1266) if 24*i>=1265),
        135+9*60+10-330, F(420*112,100)-F(5*112,100),
        F(1500)/F("1.25")**3,
        sum(S.solve([7*x-3*y-12,y-x],(x,y)).values())
    ])
    speeds = [(0,0),(5,12),(14,12),(18,0)]
    group("E2",[
        ((2*x*x-y)/(x-y)).subs({x:-3,y:5}),S.minimum(2*x*x-12*x+7,x),
        S.cancel((3/(x-2)-5/(x+2))*(x*x-4)).subs(x,0),
        S.simplify(S.log((S.Integer(4)**-3)**2*S.sqrt(4),4)),
        max(S.solve(x*x-3*x-(x+5),x)),
        sum(-8<7-3*i<=19 for i in range(-30,30)),
        S.interpolate([4,11,22,37,56],x).subs(x,15),
        S.sqrt(S.Rational(9,49))*14,
        sum(F((q-p)*(u+v),2) for (p,u),(q,v) in it.pairwise(speeds)),
        S.Rational(18,max(S.solve(18/x-(3*x-3),x))),
        S.solve(S.diff((x+4)*(x-6),x),x)[0],
        next(p.subs(x,r) for p in [x**3-6*x*x+4] for r in S.solve(p.diff(x),x) if p.diff(x,2).subs(x,r)>0),
        S.solve(5*x-2-(4**2+1),x)[0]
    ])
    group("E3",[
        math.prod([-7+11,4-9]), S.solve(4*(-3)+3*y-18,y)[0],
        S.solve((y-11)/10+S.Rational(3,5),y)[0],
        S.Point(-7,-7).distance(S.Point(3,17)),
        S.interpolate([(-2,8),(4,-1)],x).subs(x,0),
        S.solve([3*x-2*y-(18-8),y],(x,y))[x], -5-3*F(5,2)
    ])
    group("E4",[
        2*(12-2)+12-2, 9*S.sqrt(15*(15-5)*(15-12)*(15-13)),
        72*25*S.cos(S.pi/3),320*S.Rational(288,128)**S.Rational(3,2),
        len(range(0,360,72))+1, S.solve(180*(x-2)-360*8,x)[0],
        180-F(124,2),S.solve(2*x+16-56,x)[0]
    ])
    group("E5",[35*260,S.solve((x+3*x/7)*4-180,x)[0],
                180*S.Rational(7,15),F(36*8,4*2**3),2*3*(11+2*3)])
    group("E6",[
        max(S.solve(x**2+7**2-25**2,x))-max(S.solve(x**2+15**2-25**2,x)),
        S.Rational(16,10)+37*S.tan(S.pi/4),
        (S.sin(S.pi/3)*S.cos(S.pi/6)-S.sin(S.pi/6)**2)/S.cos(S.pi/3),
        S.Max(*S.solveset(2*S.cos(x)+1,x,domain=S.Interval(0,2*S.pi)))*360/S.pi-360,
        S.Point(7,0).distance(S.Point(8*S.cos(2*S.pi/3),8*S.sin(2*S.pi/3))),
        8/S.Matrix([12,9]).norm()
    ])
    group("E7",[1-2*(5-1),S.solve(6-2*x-14,x)[0],(-3*S.Matrix([-8,15])).norm(),
                S.solve((x+5)*5-2*(16-x),x)[0]])
    bag="r"*5+"b"*3
    dice=[o for o in it.product(range(1,7),repeat=2) if sum(o)==8]
    group("E8",[F(sum(bool(j%3 and j%5) for j in range(1,31)),30),F(9,240)*1600,
                F(sum(a!=b for a,b in it.permutations(bag,2)),8*7),F(sum(5 in o for o in dice),len(dice))])
    group("E9",[
        (70-31)-(42-19),F(100*18,24)-F(100*26,40),
        F(sum([2]*6+[7]*9+[15]*5),20),
        F(median([31,35,38,40,42,46,47,52,54,59])),
        S.interpolate([(2,31),(10,15)],x).subs(x,7),
        S.interpolate([(48,20),(68,30)],x).subs(x,80*3//4),
        F(18*(16-6)*2,(6-2)*3)
    ])
    return refs


def level_checks():
    """9709. Reconstruct quadratics, intervals, physics, data and probability from prompt constants."""
    circle = x*x+y*y-8*x+6*y
    p = x**3-6*x*x+9*x+5
    curve = x*x+3*x*y+y*y-11
    def grad(curve, point):
        return (-curve.diff(x)/curve.diff(y)).subs(point)
    g = S.Rational(3)
    h = S.Rational(1)
    for _ in range(2):
        g = (g+11/g)/2
        h = 7/(2+h)
    balls = [o for o in it.permutations("g"*4+"y"*6,2) if "g" in o]
    law = lambda j: S.exp(-6)*6**j/S.factorial(j)
    # Direct solveset on the composed expression misses a branch in SymPy 1.14.
    # Solve in sine first, then use both angle families. A set deduplicates pi/2.
    angles=set()
    for root in S.solve(2*y*y-y-1,y):
        if -1 <= root <= 1:
            angle=S.asin(root)
            angles.update({angle % (2*S.pi),(S.pi-angle) % (2*S.pi)})
    assert len(angles)==3 and all(2*S.sin(a)**2-S.sin(a)-1 == 0 for a in angles)
    positive = S.symbols("positive",positive=True)
    return {
        '1.1': -S.minimum(2*x*x-12*x,x),
        '1.2': max(S.solve(3*(x*x+2)-4-29,x)),
        '1.3': grad(circle,{x:0,y:0}),
        '1.4': S.integrate(S.Rational(9**2,2),(x,0,S.Rational(30-18,9))),
        '1.5': sum(angles)*180/S.pi,
        '1.6': S.expand((2-3*x)**5).coeff(x,3),
        '1.7': next(p.subs(x,r) for r in S.solve(p.diff(x),x) if p.diff(x,2).subs(x,r)<0),
        '1.8': S.integrate(5*x-x*x-x,(x,*sorted(S.solve(5*x-x*x-x,x)))),
        '2.1': S.solve_univariate_inequality(abs(3*x-2)<7,x,relational=False).measure,
        '2.2': next(r for r in S.solve((x-1)*(x-3)-8,x) if r>3),
        '2.3': S.cos(2*S.atan(S.Rational(3,4))).expand(trig=True),
        '2.4': S.diff((2*x+1)*S.exp(-3*x),x).subs(x,0),
        '2.5': sum((F(1,i)+F(1,i+1))/2 for i in [1,2,3]),
        '2.6': h,
        '3.1': S.residue((4*x+7)/((x-2)*(x+3)),x,-3),
        '3.2': S.solve(54*(6**x)-2*(2**x),x)[0],
        '3.3': 7-S.Matrix([5,-12]).norm(),
        '3.4': grad(curve,{x:1,y:2}),
        '3.5': S.integrate(S.log(positive),(positive,1,S.E)),
        '3.6': g,
        '3.7': S.solve(S.Matrix([2,k,-3]).dot(S.Matrix([4,5,1])),k)[0],
        '3.8': 3*S.exp(S.integrate(2*t,(t,0,S.sqrt(S.log(5))))),
        '3.9': S.im((3+4*S.I)/(2-S.I)),
        '4.1': S.tan(S.asin(S.Rational(5,13))).expand(trig=True),
        '4.2': S.integrate(S.Abs(6-2*t),(t,0,5)),
        '4.3': S.solve(3*(x-4)+2*(x+1),x)[0],
        '4.4': S.solve(12*(x+10)-150,x)[0],
        '4.5': S.solve(x*20-18*1000,x)[0],
        '5.1': F((13-5)*18,2*(5-2)),
        '5.2': len({e for e in it.permutations("BASALT") if "AA" not in "".join(e)}),
        '5.3': F(balls.count(("g","g")),len(balls)),
        '5.4': F(sum(o.count(1)==1 and o[-1]==1 for o in it.product(range(3),repeat=4)),3**4),
        '5.5': S.solve((x+83)/2-72,x)[0],
        '6.1': law(5)/law(3),
        '6.2': F(sum((2*a-3*b)**2 for a,b in it.product((-3,3),(-2,2))),4),
        '6.3': S.integrate(x**3,(x,0,3))/S.integrate(x*x,(x,0,3)),
        '6.4': F(6*178-30*30,6*5),
        '6.5': F(sum(sum(o)>=5 for o in it.product([0,1],repeat=6)),2**6)
    }


def further_checks():
    """9231. Matrix identities, coefficient extraction, differential and probabilistic checks."""
    # Eigenvalues of the inverse companion matrix are the reciprocal roots.
    M = S.Matrix([[0,0,2],[1,0,-4],[0,1,5]])
    n=S.Matrix([2,-1,2])
    foot=S.Matrix([4,-1,3])-t*n
    tanh_arg=S.log(2)
    assert S.tanh(tanh_arg).rewrite(S.exp) == S.Rational(3,5)
    trajectory=14*t-5*t*t
    displacements=[4,-1,7,-3,8,-6]
    counts=S.Matrix([[30,10],[20,20]])
    expected=counts*S.ones(2,1)*S.ones(1,2)*counts/sum(counts)
    general=(k+x*y)*S.exp(3*x)
    assert S.simplify(general.diff(x,2)-6*general.diff(x)+9*general)==0
    return {
        '1.1': (M**-2).trace(),
        '1.2': S.limit((3*x*x-5*x+1)/(x+2)-3*x,x,S.oo),
        '1.3': sum(F(1,i*(i+2)) for i in range(1,7)),
        '1.4': 35*S.Matrix([[3,-1],[2,4]]).inv().det(),
        '1.5': S.integrate((3*S.sin(t))**2/2,(t,0,S.pi/2))/S.pi,
        '1.6': foot[0].subs(t,S.solve(n.dot(foot)-6,t)[0]),
        '1.7': S.solve(7*(4*x+y)-3*y-4*(k*x+y),k)[0],
        '2.1': S.cosh(2*tanh_arg).rewrite(S.exp),
        '2.2': (S.Matrix([[4,2],[1,3]])**3).trace(),
        '2.3': (S.exp(x)*S.cos(x)).diff(x,3).subs(x,0)/6,
        '2.4': S.integrate(S.sin(x)**5,(x,0,S.pi/2)),
        '2.5': S.im((2+S.I)**5),
        '2.6': S.solve([general.subs(x,0)-2,general.diff(x).subs(x,0)-4],(k,y))[y],
        '3.1': trajectory.subs(t,S.solve(12*t-18,t)[0]),
        '3.2': S.solve([x+y-80-30,x*6-80*3-30*5],(x,y))[y],
        '3.3': S.solve(x-S.Rational(6,10)*(10+2*S.Rational(8,2)**2),x)[0],
        '3.4': S.integrate(150*x/2,(x,S.Rational(4,10),S.Rational(8,10))),
        '3.5': 4**2+S.integrate(2*6*x,(x,0,2)),
        '3.6': S.solve([2*(x-6)+3*(y+1),2*(y-x)-7],(x,y))[y],
        '4.1': S.integrate(3*x*x,(x,0,S.sqrt(S.Rational(9,16)))),
        '4.2': F(4*(6-1)+9*(8-1),6-1+8-1),
        '4.3': sum((o-e)**2/e for o,e in zip(counts,expected,strict=True)),
        '4.4': sum(i for i,d in enumerate(sorted(displacements,key=abs),1) if d>0),
        '4.5': S.diff((2+x)**4/81,x,2).subs(x,0)/2
    }


def verify_sections(records):
    refs={'0580':school_checks(), '9709':level_checks(), '9231':further_checks()}
    assert sum(map(len,refs.values()))==187
    assert refs.keys()==records.keys()
    for course, values in refs.items():
        assert values.keys()==records[course].keys()
        for key,value in values.items():
            cn,en,num,den,working,_,_expr=records[course][key]
            assert cn and en and working
            assert S.simplify(S.Rational(num,den)-value)==0,(course,key,value,num,den)
        print(f"{course}: {len(values)} section answers confirmed with independent references")


def verify_proofs(proofs):
    """Check symbolic identities and the four reasoning checkpoints, not free writing."""
    assert len(proofs)==4 and [item[-1] for item in proofs]==[1,0,1,0]
    assert S.expand((2*k+1)**2-1-4*k*(k+1))==0
    assert all((j*(j+1))%2==0 for j in [0,1])
    positive = S.symbols("positive",positive=True)
    assert S.simplify(positive+1/positive-2-(positive-1)**2/positive)==0
    assert S.solve((positive-1)**2,positive)==[1]
    assert S.expand((1-x)*(1+x))==1-x*x
    assert S.cancel((1-x*x)/(1-x))==1+x
    assert 1-S.cos(0)==0
    assert (2*1-1)==1**2 and S.expand(k*k+2*(k+1)-1-(k+1)**2)==0
    print("Four proof outlines: identities and choice keys checked; writing remains teacher assessed")


def inventory(data,write):
    from hashlib import sha256
    output=io.StringIO()
    writer=csv.writer(output,lineterminator='\n')
    writer.writerow(["Type","ID","Course","Module","Section","Topic","Marks","Practice paper (1–30)",
                     "Check method","Teacher review","Content SHA-256"])
    def signature(*rows):
        return sha256(json.dumps(rows,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    paper_assignment={}
    with Path("docs/PAPERS.csv").open(encoding="utf-8-sig",newline='') as fp:
        summary=list(csv.reader(fp))[1:]
    assert len(summary)==len(data['papers'])==30
    for i,(paper,row) in enumerate(zip(data['papers'],summary,strict=True),1):
        subjects=[data["en"][j] for j in paper]
        assert len(paper)==24 and all(sub['course']==row[1] for sub in subjects)
        assert int(row[0])==i and list(map(int,row[2].split()))==paper
        assert sum(item["marks"] for item in subjects)==int(row[3]) and row[4]=="No"
        for j in paper:
            assert j not in paper_assignment
            paper_assignment[j]=i
    assert len(paper_assignment)==720
    print("30 paper manifests: 720 unique IDs with verified courses and mark totals")
    sections={(r['course'],r['id']):r for r in data['catalog']}
    assert len(sections)==187
    for q,zh in zip(data["en"],data["zh"],strict=True):
        assert (q['course'],q['topic']) in sections
        writer.writerow(["Main",q["id"],q["course"],q["module"],q["topic"],q["title"],q["marks"],
                         paper_assignment.get(q["id"],""),"Prompt parameters + exact reference + working","Pending",
                         signature(q,zh)])
    for (course,section),card in sections.items():
        module = ("Core" if section[0]=='C' else "Extended") if course=="0580" else "P"+section[0]
        record=data["checks"][course][section]
        writer.writerow(["Section",course+"/"+section,course,module,section,card["title"],"","",
                         "Independent exact reference","Pending",signature(record,card["card"])])
    for j,(pr,cn) in enumerate(zip(data["proofs"],data["proofsZh"],strict=True)):
        course,section=pr[0].split(' · ')
        assert (course,section) in sections
        writer.writerow(["Proof",j,course,"Extended" if course=="0580" else "P"+section[0],
                         section,pr[1],len(pr[4]),"","Identity + checkpoint. Manual rubric","Pending",signature(pr,cn)])
    path=Path("docs/BANK_INVENTORY.csv")
    content=output.getvalue().encode('utf-8-sig')
    if write:
        path.write_bytes(content)
    assert path.read_bytes()==content, "Review content changes before refreshing the inventory with --write"
    print("Inventory checked: 1,271 bilingual records. Checksums identify content changes only.")


if __name__=="__main__":
    if not __debug__:
        raise RuntimeError("Assertions required. Do not run with python -O.")
    parser=argparse.ArgumentParser()
    parser.add_argument("--write",action="store_true",help="refresh inventory after review")
    args=parser.parse_args()
    data=json.loads(subprocess.check_output(["node","--input-type=module","-e","""
        import { bank, papers } from './src/learnBank.js'
        import { checks } from './src/checks.js'
        import { catalog } from './src/course.js'
        import { proofs } from './src/learnProof.js'
        console.log(JSON.stringify({zh:bank('zh'), en:bank('en'), papers, checks, catalog,
            proofs:proofs((z,e)=>e), proofsZh:proofs(z=>z)}))
    """]))
    verify_main(data['zh'],data['en'])
    verify_sections(data['checks'])
    verify_proofs(data['proofs'])
    inventory(data,args.write)

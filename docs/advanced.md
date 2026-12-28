> 0.3.0 更新与限制 / Current audit · [专项记录](MODEL_AUDIT.md)

# 高等数学实验室 / Advanced laboratory

## 使用与数值方法 / Use and methods

选择模型后移动滑杆。可拖动的横坐标模型在说明栏注明。CSV 导出当前参数与数值结果。模型按主题对应考纲，仅表示关联，部分为扩展学习。
Select a model and move a slider. The notes mark models with horizontal dragging. CSV exports parameters and measurements. The syllabus tags are topic associations including extensions, not coverage claims.

- 显示的是二进制双精度近似值，最多取七位有效数字。图像按采样点连线。除平面几何相关图像外两轴可用不同比例。
- Analytic expressions are evaluated in binary64. Values use up to seven significant figures. Sampled plots use polylines, with independent axis scales except where geometric shape matters.
- 导数实验的中心差分步长为 10⁻⁵。定积分按左端点、梯形或中点法等分近似，误差取与解析公式之差的绝对值。级数下标从 1 开始，Maclaurin 从 0 开始取 n 项。
- Derivative comparison uses a centred difference at step 10⁻⁵. Equal-panel quadrature uses left rectangles, trapezoids or midpoints and absolute discrepancies against analytic formulas. Series start at index 1 except Maclaurin truncations, which use n terms from index 0.
- 预设初值问题以解析解对照显式欧拉法，二阶方程先化为一阶系统。前四个提供方向场。独立初值工具采用四阶 Runge–Kutta 并比较两种步长。
- Six preset IVPs compare analytic solutions with explicit Euler, reducing second-order equations to first-order systems. The four scalar presets show slope fields. The separate IVP tool uses the shared parser and classical fourth-order Runge–Kutta on uniform meshes of n and 2n steps. It flags shared-node discrepancies above 10⁻⁵(1+|y_coarse|). This checks mesh agreement only. Discontinuities, hidden singularities, stiffness, nonuniqueness and aliasing may invalidate results even with a small gap. The solver requires a smooth, unique non-stiff scalar solution. It aborts on sampled non-finite values, |y| > 10⁸ or |f| > 10¹⁰. Only 4–512 coarse steps are allowed.
- 力学采用 SI，示例重力加速度 10 m/s²。仅含所列场景，未提供通用三维刚体仿真。未提供通用解析微分方程求解器。
- Mechanics uses SI and g = 10 m/s² where relevant. The models are bounded examples. General 3D rigid body simulation and general symbolic differential equation solving remain open.

## 验证 / Verification

Run `node --test tests/advanced.test.js`. Coverage includes default and corner cases plus seeded samples of each model, central differences, independent Simpson quadrature, selected 50-digit series references, first- and second-order ODE mesh refinement and reference integration, determinants via oriented area, complex moduli and mechanics invariants. These checks sample domains and do not certify every parameter combination. No external teacher review or physical-device sign-off.

## 模型索引 / Model index

| ID | 主题 / Topic | 中文 | English |
| --- | --- | --- | --- |
| 1 | 9709 · 1.7 | 割线趋于切线 | Secant to tangent |
| 2 | 9709 · 3.4 | 正弦极限 | Sine limit |
| 3 | 9709 · 1.2 | 间断点 | Jump discontinuity |
| 4 | 9709 · 1.7 | 驻点 | Stationary points |
| 5 | 9709 · 3.4 | 链式法则 | Chain rule |
| 6 | 9709 · 3.4 | 乘积法则 | Product rule |
| 7 | 9709 · 3.4 | 商法则 | Quotient rule |
| 8 | 9231 · 2.1 | 双曲函数 | Hyperbolic functions |
| 9 | 9709 · 3.4 | 反正切导数 | Inverse tangent |
| 10 | 9709 · 1.7 | 法线 | Normal line |
| 11 | 9709 · 1.7 | 固定周长 | Fixed perimeter |
| 12 | 9709 · 3.6 | 牛顿迭代 | Newton iteration |
| 13 | 9709 · 1.8 | 左端黎曼和 | Left sum |
| 14 | 9709 · 2.5 | 梯形估计 | Trapezoids |
| 15 | 9709 · 2.5 | 三角积分 | Sine integral on an interval |
| 16 | 9709 · 1.8 | 曲线间面积 | Area between curves |
| 17 | 9709 · 1.8 | 旋转体积 | Disk volume |
| 18 | 9231 · 2.4 | 弧长 | Arc length |
| 19 | 9231 · 1.5 | 极坐标面积 | Polar area |
| 20 | 9709 · 1.8 | 原函数族 | Antiderivatives |
| 21 | 9709 · 1.6 | 等差数列 | Arithmetic progression |
| 22 | 9709 · 1.6 | 几何级数 | Geometric limit |
| 23 | 9231 · 1.3 | 裂项求和 | Telescoping |
| 24 | 9231 · 1.3 | 平方和 | Sum of squares |
| 25 | 9709 · 3.1 | 二项级数 | Binomial expansion |
| 26 | 9709 · 3.6 | 递推收敛 | Affine recurrence |
| 27 | 9231 · 2.3 | 指数展开 | Exponential series |
| 28 | 9231 · 2.3 | 正弦展开 | Sine series |
| 29 | 9231 · 2.3 | 余弦展开 | Cosine series |
| 30 | 9231 · 2.3 | 对数展开 | Logarithmic series |
| 31 | 9709 · 3.8 | 指数增长 | Growth |
| 32 | 9709 · 3.8 | 冷却 | Cooling |
| 33 | 9709 · 3.8 | 饱和增长 | Logistic |
| 34 | 9231 · 2.6 | 积分因子 | Integrating factor |
| 35 | 9231 · 2.6 | 简谐振动 | Oscillator |
| 36 | 9231 · 2.6 | 临界阻尼 | Critical damping |
| 37 | 9231 · 1.4 | 平面旋转 | Rotation |
| 38 | 9231 · 1.4 | 错切 | Shear |
| 39 | 9231 · 1.4 | 镜像 | Reflection |
| 40 | 9231 · 1.4 | 逆矩阵 | Inverse |
| 41 | 9231 · 2.2 | 特征方向 | Eigendirections |
| 42 | 9709 · 3.7 | 数量积与投影 | Dot product |
| 43 | 9231 · 1.6 | 向量积 | Cross product |
| 44 | 9231 · 1.6 | 点到平面 | Point to plane |
| 45 | 9709 · 3.9 | 共轭 | Conjugate |
| 46 | 9709 · 3.9 | 乘以虚数单位 | Multiply by i |
| 47 | 9709 · 3.9 | 倒数 | Reciprocal |
| 48 | 9231 · 2.5 | 平方映射 | Squaring |
| 49 | 9231 · 2.5 | 单位根 | Roots of unity |
| 50 | 9709 · 4.2 | 匀加速位移 | Displacement |
| 51 | 9231 · 3.1 | 抛体运动 | Projectile |
| 52 | 9709 · 4.4 | 光滑斜面 | Smooth incline |
| 53 | 9709 · 4.1 | 力的平衡 | Equilibrium |
| 54 | 9709 · 4.5 | 动能 | Kinetic energy |
| 55 | 9709 · 4.5 | 恒力功率 | Power |
| 56 | 9231 · 3.2 | 杆的支反力 | Beam reactions |
| 57 | 9231 · 3.3 | 圆周运动 | Circular motion |
| 58 | 9231 · 3.4 | 弹性势能 | Elastic energy |
| 59 | 9231 · 3.5 | 线性阻力 | Linear drag |
| 60 | 9231 · 3.6 | 一维碰撞 | Direct impact |

## 一阶线性方程解析校验 / Affine IVP verification

独立初值工具可在表达式树上用有理数三元组证明 f(x,y)=Ay+Bx+C。常数、x、y、加减、常数倍及除以非零常数可用。变量除数、非线性乘积和超限情况仅提供数值结果。用积分因子求解，在两套网格上分别比较节点值，CSV 同时给出参考值及绝对误差。

Exact rational triples are combined on the AST using sums, differences, constant scaling and nonzero constant division. No coefficients are fitted to samples. Verification requires decimal literal exponents between −12 and 12, reduced numerators and denominators bounded by 10¹² in absolute value, and |A(b−a)| ≤ 30. Otherwise the solver falls back to numerical mode.

Set h=x−a and d=Ay(a)+Ba+C. Multiplying by exp(−Ah) and integrating gives y=y(a)+dr+Bs, where r=(exp(Ah)−1)/A and s=(r−h)/A for A≠0. For A=0 direct integration gives r=h and s=h²/2. Reference evaluation uses 80 significant decimal digits before comparison with the decimal representations of the binary64 RK4 nodes. The maximum absolute discrepancy for each mesh includes rounding and does not bound errors between nodes.

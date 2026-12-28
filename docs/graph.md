> 0.3.0 更新与限制 / Current audit · [专项记录](VISUAL_AUDIT.md)

# Graph laboratory / 绘图实验室

Choose one of 50 editable scenes with investigation prompts, or add objects directly. Switching presets replaces the graph list. Save a workspace first if you want to retain edits. 2D and 3D tabs filter the current list. Separate parametric coordinates by semicolons. All angles are in radians. Only a and b are free parameters. Bounds are numeric, inclusive, shared across both dimensions for 3D surfaces. For piecewise graphs use multiple explicit expressions with closed intervals. Data rows are x,y with no header. Real and imaginary parts of complex-plane images are separate parametric coordinates.

50 个实验均可编辑。切换预设会替换当前图像，请提前存档。2D 与 3D 分别显示对应对象。参数坐标以分号分隔，角度用弧度，参数为 a、b。区间使用数字和闭端点，曲面共用区间。分段可拆成多行。数据每行 x,y，不带表头。复数映射需分开写实部与虚部。

## Algorithms and limitations / 方法与局限

* Curves use midpoint chord deviation in screen coordinates, up to nine recursive subdivisions and 12,000 intervals. Nonfinite values or unresolved large deviations break the path. Isolated holes, aliasing, steep or rapidly oscillating graphs can be missed or omitted. This is not a continuity test.
* Explicit curves only, first six. Bracket sign changes on 180 viewport intervals, bisect up to 50 steps and require absolute residual below 1e-8. Differences and reciprocals give intersections and possible vertical asymptotes. Central differences use h = visible domain width × 0.0001. Candidates require derivative sign changes around the estimate. Display up to five per feature, 32 total. Multiple roots, poles exactly on sample nodes and close features can be missed. Residual does not bound coordinate error. Spurious candidates are possible near nonsmooth points.
* Marching triangles approximate zero contours. Filled regions use point sampling. 3D uses orthographic projection and approximate depth sorting, with a sampled horizontal contour stack for implicit surfaces. The first four visible explicit z surfaces support pairwise intersection overlays on the common square domain. A triangular grid with 56 subdivisions per axis (22 during playback) brackets sign changes of f−g. Refine on edges with up to 40 bisections and require absolute endpoint residual ≤ 1e−8. Reject poorly resolved chords by a midpoint check. Contours use constant g. Lines are drawn on top of the surfaces. No solid Boolean operations, intersections of arbitrary implicit or parametric surfaces, symbolic feature proof or general complex-domain colouring.
* Ordinary least squares uses centred cross-products; no vertical-line fit. Upper limits are 32 objects, 10,000 pairs or 5,001 sequence terms per object. No guarantee of precision at extreme scales.

自适应采样不能保证发现所有间断点。前六个显函数用二分法找数值候选，驻点等还用中心差分，可能漏根或误判。残差不等于位置误差界。三角网格、区域填色及空间剖线仅为近似。前四个可见显式曲面支持数值交线和等高线，可能漏检相切与重合。交线覆盖显示，端点残差不能保证整条线的位置精度。尚无通用复函数着色或严格特征点证明。

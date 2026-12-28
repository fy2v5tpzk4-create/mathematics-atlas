> 0.3.0 更新与限制 / Current audit · [专项记录](VISUAL_AUDIT.md)

# Dynamic geometry / 动态几何

**2D.** Choose a tool on the left and select operands in order on the canvas or in the construction list. Switch to Move before dragging solid points. Functions update hollow points from their parents. Angle vertices come second. Rotation and dilation take a point then a centre. Edit degrees and scale in the right panel. Changing preset replaces the scene. Undo and redo are session-local. Trace stores at most 1400 pointer samples. The list exposes each construction's operation and parents. Turn on straightedge and compass to limit new tools to free points, lines, segments, circles and intersections.

左侧选择工具，在画布或右侧构造列表依次选择对象。用移动工具拖动实心点。角的顶点排第二，旋转和缩放先选待变换点再选中心，右栏编辑度数和倍数。切换实验会更换场景。撤销和重做限于本次工作区会话，轨迹最多保留 1400 次采样。尺规开关限制新作图工具，不追溯已经创建的对象。

**Constructions.** The ordered dependency graph is evaluated in one forward pass. Lines store a unit direction, segments and rays additionally clip intersections. Perpendicular bisectors give the circumcentre. The orthocentre is A+B+C−2O. The incentre uses opposite-side weights. A circle intersection is obtained by projecting to the chord midpoint and offsetting in each direction. Tangents use unit normals with projection r/d toward the exterior point. Coincident inputs, parallel intersections and other singular cases can yield undefined children that recover on dragging. The model uses double precision, an absolute degeneracy threshold of 10⁻⁹ and a coordinate bound of 10⁸. Near singularities and extreme scales results may be unstable.

依赖图按构造顺序重新计算，退化对象会显示无定义。外心取中垂线交点，垂心为 A+B+C−2O，内心按对边长度加权。交点分支取决于对象顺序和方向。使用双精度计算，绝对退化阈值为 10⁻⁹，坐标上限为 10⁸，极端比例或近奇异构形可能不可靠。

**Evidence.** The first 30 of 40 scenes also have construction challenges. The checker searches for the target point, line or circle among the submitted dependencies on A, B, C under 12 deterministic perturbations. It ignores additional independent points. Comparison tolerance is 10⁻⁶. Different branch choices or auxiliary points may give false negatives. Finite samples can admit false positives. Four construction types offer short vector identities using the actual parent labels. There is no general theorem prover.

40 个场景中前 30 个另有挑战模式。检测以 A、B、C 为输入的构造，在 12 个固定扰动样本中按 10⁻⁶ 容差比较，不接受额外自由点作为依赖。分支不同可能误判，有限样本通过也不能作为证明。中点、重心、平移和中垂线有向量恒等式辅助，未实现通用定理证明。

**3D.** The orthographic viewer supports a cuboid, its net and a sphere. Rotate with a drag and adjust the horizontal cutting plane by relative height. The sphere section radius is √(r²−d²). Custom polyhedra and oblique cuts are pending.

空间模块用正投影展示长方体、展开图和球体。拖动旋转，按高度调整水平截面。球截面半径为 √(r²−d²)。尚未支持任意多面体和斜截面。

**Spatial constructions.** The fourth 3D view takes up to 26 points with editable coordinates in [−1000, 1000]. Select points in the left panel, then create up to 64 objects or measurements. Lines use r = r₀ + tu, planes n · r = constant. The projected foot H uses an orthogonal dot product. Two skew lines use the absolute separation projected onto their common unit normal. Angles are acute or right, or zero for parallel directions. Near-parallel tests use an absolute threshold of 10⁻¹⁰, so very small angles, extreme coordinates and remote intersections may be unreliable. The viewer shows finite portions of infinite objects. Camera rotation does not change measured coordinates. The 2D history, tracing, copy and SVG tools do not apply in 3D.

空间作图是 3D 菜单中的第四项。最多 26 个点和 64 个构造或测量。左栏可编辑点坐标和选择依赖。直线使用基点和单位方向向量，平面使用单位法向量和内积常数，点到直线或平面的垂足用 H 表示。夹角取 0° 到 90°。近似平行判断使用 10⁻¹⁰ 阈值，极小夹角或距离很远的交点可能不可靠。空间模式暂不支持二维的历史、轨迹、复制和 SVG 工具。

// First 30 scenes also provide hidden reference constructions for open challenges.
export const activities = [
  ['三条中线的交点', 'Intersection of the medians', 'TABC MAB MAC MBC SCE SBF SAG GABC'],
  ['作三角形外接圆', 'Circumcircle through A, B, C', 'TABC BAB BAC OABC CGA'],
  ['作三角形内切圆', 'Incircle of ABC', 'TABC IABC IBAC NABC LAB FGH CGI'],
  ['三条高的交点', 'Intersection of the altitudes', 'TABC LAB LAC LBC DCE DBF DAG UABC'],
  ['欧拉线', 'Euler line of ABC', 'TABC OABC GABC UABC LEG'],
  ['九点圆圆心', 'Nine-point centre', 'TABC OABC UABC MEF'],
  ['九点圆', 'Nine-point circle', 'TABC OABC UABC MEF MAB CGH'],
  ['AB 中点到 C 的直线', 'Line from midpoint of AB to C', 'TABC MAB LEC'],
  ['平行于 AB 的三角形中位线（延长）', 'Midline parallel to AB (extended)', 'TABC MAC MBC LEF'],
  ['过 C 作 AB 的垂线', 'Through C perpendicular to AB', 'LAB FCD LCE'],
  ['作 C 关于 AB 的对称点', 'Mirror C across AB', 'LAB FCD SCE ZCE:-1'],
  ['平行四边形 ABCD 的第四点', 'Complete parallelogram ABCD', 'SAB SBC HAE HCD XFG'],
  ['平行四边形 ABDC 的第四点', 'Complete parallelogram ABDC', 'SAB SAC HBE HCD XFG'],
  ['AB 三等分点（靠近 A）', 'Trisect AB nearest A', 'SAB ZBA:0.3333333333333333'],
  ['AB 延长至两倍', 'Double AB beyond B', 'SAB CAB CBA LAB XFG'],
  ['AB 上的等边三角形顶点（A 到 B 的左侧）', 'Equilateral apex on AB, left of AB', 'SAB CAB CBA YEF'],
  ['以 AC 为对角线的正方形顶点（A 到 C 的右侧）', 'Square vertex right of diagonal AC', 'SAC MAC CEA BAC XGF'],
  ['∠ABC 的内角平分线', 'Internal bisector of ABC', 'TABC NABC LBE'],
  ['∠ABC 的外角平分线', 'External bisector of ABC', 'TABC IABC DBE'],
  ['过 A 作 BC 的平行线', 'Through A parallel to BC', 'LBC DAD DAE'],
  ['从 A 到直线 BC 的垂足', 'Foot from A onto BC', 'LBC DAD XDE'],
  ['直线 AB 与 C 处内角平分线的交点', 'Where the bisector at C meets AB', 'TABC IACB LAB XEF'],
  ['AB 的中垂线与 BC 的交点', 'Where perpendicular bisector of AB meets line BC', 'BAB LBC XDE'],
  ['以 AB 为直径的圆', 'Circle on diameter AB', 'SAB MAB CEA'],
  ['与 AB 相切且圆心为 C 的圆', 'Circle centred at C tangent to AB', 'LAB FCD CCE'],
  ['圆心为 C、过 B 的圆在 B 处的切线', 'Tangent at B to circle centred at C', 'CCB LBC DBE'],
  ['AB 的四等分点（靠近 B）', 'Quarter point on AB nearest B', 'SAB MAB MEB'],
  ['作 C 关于 AB 中点的中心对称点', 'Half-turn of C about midpoint of AB', 'MAB SCD ZCD:-1'],
  ['以 A 为中心将 BC 中点放大至 1.5 倍', 'Dilate the midpoint of BC from A by 1.5', 'SBC MBC ZEA:1.5'],
  ['∠BAC 平分线上的 B 的投影', 'Project B onto the internal bisector at A', 'TABC IBAC FBE'],
  ['比较三个内角之和与 180°', 'Compare angle sum with 180°', 'TABC aABC aBAC aACB'],
  ['比较同弧圆周角与圆心角（注意优弧）', 'Inscribed vs central angle (check major arc)', 'OABC CDA aACB aADB'],
  ['比较两条切线段的长度', 'Compare lengths of tangents from A', 'CCB JAD KAD FCE FCF SAG SAH'],
  ['检验勾股关系：斜边 AC，垂足 E', 'Pythagoras with hypotenuse AC and foot E', 'LAB FCD SAE SCE SAC aAEC'],
  ['比较 AB 与中位线 EF 的长度', 'Compare AB to midsegment EF', 'TABC MAC MBC SEF SAB'],
  ['绕 A 旋转三角形并改变转角', 'Rotate ABC about A, vary the angle', 'TABC WBA:35 WCA:35 TAEF'],
  ['改变缩放倍数，观察面积比', 'Change enlargement and compare areas', 'TABC ZBA:0.6 ZCA:0.6 TAEF'],
  ['过 AB 反射并比较面积', 'Reflect across AB and compare areas', 'TABC LAB ECE TABF'],
  ['沿 AB 平移 C，比较对边', 'Translate C by AB and compare opposites', 'VCAB QABDC SAB SCD'],
  ['拖动 B，观察经过三点的圆弧长度', 'Drag B and track arc length through A, B, C', 'AABC cD SEA SEC aAEC'],
]

// An existing #29 archive retains its original target until the learner changes activities.
const old29 = [
  '旧版 · 以 A 为中心将 BC 中点放大两倍',
  'Legacy · Double the midpoint of BC from A',
  'SBC MBC ZEA:2',
]
export function activityFor(state, i) {
  return i === 28 && state.activity === i && state.activityVersion !== 2 ? old29 : activities[i]
}

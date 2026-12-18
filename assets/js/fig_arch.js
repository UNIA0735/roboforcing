/* RoboForcing Interactive System & 30B-A3B MoE Architecture SVG Component.
   Pure vector, bilingual (EN/ZH via CSS data-lang), Cobalt/Teal/Amber blueprint palette.
   Interactive embodiment selector switches the canonical 42D keypoint mask & heatmap live. */
(function () {
  'use strict';
  var T = 10;
  var seq = 0;

  var INK = '#11161C', SUB = '#525E6E', LINE = '#64748B', HAIR = '#E2E5EB';
  var SAGE = { fill: '#F0FDFA', stroke: '#5EEAD4', accent: '#0D9488' };
  var MAUVE = { fill: '#EFF6FF', stroke: '#93C5FD', accent: '#1D4ED8' };
  var SAND = { fill: '#FFFBEB', stroke: '#FCD34D', accent: '#D97706' };
  var ROSE = { fill: '#FFF1F2', stroke: '#FDA4AF', accent: '#E11D48' };
  var SLATE = { fill: '#0F141A', stroke: '#1E293B', accent: '#38BDF8' };
  var NEUT = { fill: '#FFFFFF', stroke: '#CBD5E1', accent: LINE };

  // Embodiment definitions: 14 visual slots represent the canonical 42D keypoint space (left 21 + right 21)
  var EMBODIMENTS = {
    human: {
      zh: '人手操作（双手 42 关键点）',
      en: 'Human Hands (42 keypoints)',
      mask: [1,1,1,1,1,1,1, 1,1,1,1,1,1,1],
      leftPts: [[28,44],[36,34],[44,28],[50,36],[40,46],[32,54],[46,52]],
      rightPts: [[92,40],[100,30],[108,26],[112,35],[104,45],[96,52],[108,50]],
      descEn: 'Full 42-slot 2D hand keypoints (21 left + 21 right from WiLoR) rendered as Gaussian heatmaps on the video token grid.',
      descZh: '完整 42 槽位 2D 人手关键点（左手 21 + 右手 21），渲染为高斯热图并零初始化注入视频 token 网格。'
    },
    dualarm: {
      zh: '双臂机器人（夹爪 3 点 × 2）',
      en: 'Dual-Arm Robot (2× gripper)',
      mask: [1,1,1,0,0,0,0, 1,1,1,0,0,0,0],
      leftPts: [[32,48],[40,36],[48,48]],
      rightPts: [[94,46],[102,34],[110,46]],
      descEn: 'Dual-arm grippers map flange and dual finger-tip keypoints onto 6 active canonical slots; unused finger slots stay masked.',
      descZh: '双臂夹爪将法兰与双指尖映射到 6 个激活槽位，其余人手手指槽位掩码置空，共享同一动作编码器。'
    },
    humanoid: {
      zh: '人形双手（灵巧手 / 夹爪）',
      en: 'Humanoid Bimanual',
      mask: [1,1,1,1,1,0,0, 1,1,1,1,1,0,0],
      leftPts: [[26,46],[34,34],[42,30],[48,38],[38,52]],
      rightPts: [[92,42],[98,30],[106,28],[114,38],[102,50]],
      descEn: 'Humanoid hands activate palm, thumb, and primary finger slots across head and dual wrist views with per-view PRoPE.',
      descZh: '人形灵巧手激活掌心、拇指与主指槽位，并在头部与双腕三视角上叠加逐视角 PRoPE 相对相机几何。'
    }
  };

  function n(v) { return Math.round(v * 10) / 10; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function sine(x) { x = clamp(x); return 0.5 - 0.5 * Math.cos(Math.PI * x); }
  function env(t, win, ri, ro) {
    var o = 0;
    for (var i = 0; i < win.length; i++) {
      var a = win[i][0], b = win[i][1];
      if (t >= a && t <= b) o = Math.max(o, Math.min(ease((t - a) / ri), ease((b - t) / ro)));
    }
    return o;
  }
  function rgb(c) { return [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)]; }
  function mix(a, b, p) {
    a = rgb(a); b = rgb(b); p = clamp(p);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * p) + ',' + Math.round(a[1] + (b[1] - a[1]) * p) + ',' + Math.round(a[2] + (b[2] - a[2]) * p) + ')';
  }
  function path(pts) {
    var L = [0];
    for (var i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
    return { pts: pts, L: L, tot: L[L.length - 1] };
  }
  function pointAt(p, f) {
    var d = f * p.tot;
    for (var i = 1; i < p.pts.length; i++) {
      if (d <= p.L[i] || i === p.pts.length - 1) {
        var s = clamp((d - p.L[i - 1]) / ((p.L[i] - p.L[i - 1]) || 1)), a = p.pts[i - 1], b = p.pts[i];
        return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
      }
    }
  }
  function rect(x, y, w, h, fill, stroke, sw, rx, extra) {
    return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '"' +
      (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : '') + (extra || '') + '/>';
  }
  function line(x1, y1, x2, y2, col, sw, dash) {
    return '<line x1="' + n(x1) + '" y1="' + n(y1) + '" x2="' + n(x2) + '" y2="' + n(y2) + '" stroke="' + col +
      '" stroke-width="' + sw + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }
  function pline(pts, col, sw, dash, extra) {
    return '<polyline points="' + pts.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' ') + '" fill="none" stroke="' + col +
      '" stroke-width="' + sw + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + (extra || '') + '/>';
  }
  function circle(cx, cy, r, fill, stroke, sw, extra) {
    return '<circle cx="' + n(cx) + '" cy="' + n(cy) + '" r="' + n(r) + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + sw + '"' : '') + (extra || '') + '/>';
  }
  function text(x, y, s, size, fill, weight, anchor, extra) {
    return '<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + size + '" font-weight="' + weight + '"' +
      (anchor && anchor !== 'start' ? ' text-anchor="' + anchor + '"' : '') + ' fill="' + fill + '"' + (extra || '') + '>' + s + '</text>';
  }
  function text2(x, y, zh, en, size, fill, weight, anchor, maxw, extra) {
    var w = maxw ? ' data-w="' + maxw + '"' : '';
    if (zh === en) return text(x, y, zh, size, fill, weight, anchor, w + (extra || ''));
    return text(x, y, zh, size, fill, weight, anchor, ' lang="zh"' + w + (extra || '')) +
      text(x, y, en, size, fill, weight, anchor, ' lang="en"' + w + (extra || ''));
  }
  function head(x, y, d, col, s) {
    var h = s * 0.55, p = {
      r: [[x, y], [x - s, y - h], [x - s, y + h]], l: [[x, y], [x + s, y - h], [x + s, y + h]],
      u: [[x, y], [x - h, y + s], [x + h, y + s]], d: [[x, y], [x - h, y - s], [x + h, y - s]]
    }[d];
    return '<polygon points="' + p.map(function (q) { return n(q[0]) + ',' + n(q[1]); }).join(' ') + '" fill="' + col + '"/>';
  }
  function arrow(pts, col, sw, dash, hs, extra) {
    hs = hs || 14;
    var a = pts[pts.length - 2], b = pts[pts.length - 1];
    var d = b[0] > a[0] ? 'r' : b[0] < a[0] ? 'l' : b[1] > a[1] ? 'd' : 'u';
    var tail = { r: [b[0] - hs, b[1]], l: [b[0] + hs, b[1]], d: [b[0], b[1] - hs], u: [b[0], b[1] + hs] }[d];
    return pline(pts.slice(0, -1).concat([tail]), col, sw, dash, extra) + head(b[0], b[1], d, col, hs);
  }

  window.RFFig = window.RFFig || {};
  window.RFFig.arch = function (host) {
    var P = 'rfarch' + (seq++) + '-';
    var s = '', rings = '', dotsSvg = '';
    var glows = [], dots = [];
    var curEmb = 'human';

    function ring(k, x, y, w, h, col, win, sw, rx) {
      rings += rect(x, y, w, h, 'none', col, sw || 3.2, rx || 12, ' data-k="' + k + '" opacity="0"');
      glows.push({ k: k, win: win, ri: 0.25, ro: 0.4 });
    }
    function dot(k, pts, col, win) {
      dotsSvg += circle(pts[0][0], pts[0][1], 7.5, col, '#FFFFFF', 2, ' data-k="' + k + '" opacity="0"');
      dots.push({ k: k, path: path(pts), win: win });
    }
    function card(k, x, y, w, h, role, tz, te, sz, se, o) {
      o = o || {};
      var ts = o.ts || 26, dark = !!o.dark;
      s += rect(x, y, w, h, role.fill, role.stroke, o.sw || (dark ? 2.2 : 1.5), 8) +
        rect(x, y + 14, 4, h - 28, role.accent, 0, 0, 2);
      var ty = y + 18 + ts, sy = ty + 24;
      s += text2(x + 20, ty, tz, te, ts, dark ? '#FFFFFF' : INK, 700, 'start', w - 40);
      if (sz || se) s += text2(x + 20, sy, sz, se, 18, dark ? '#C9D0D6' : SUB, 400, 'start', w - 40);
      if (o.win) ring('r-' + k, x, y, w, h, o.ring || role.accent, o.win);
      return sy;
    }

    s += rect(0, 0, 1800, 920, '#FAF9F6');
    for (var bgx = 60; bgx < 1800; bgx += 60) s += line(bgx, 0, bgx, 920, '#ECEFF4', 0.8);
    for (var bgy = 60; bgy < 920; bgy += 60) s += line(0, bgy, 1800, bgy, '#ECEFF4', 0.8);

    // Four column headers
    [[28, 415, '1 · 统 一 动 作 空 间', '1 · UNIFIED ACTION SPACE'],
     [450, 810, '2 · 几 何 与 潜 变 量 编 码', '2 · CONDITIONING & LATENTS'],
     [855, 1365, '3 · 30B-A3B MoE 视 频 DiT', '3 · 30B-A3B MoE VIDEO DiT'],
     [1400, 1772, '4 · 4 步 流 式 输 出', '4 · 4-STEP STREAMING']].forEach(function (c) {
      s += text2(c[0], 44, c[2], c[3], 19, LINE, 700, 'start', 0, ' xml:space="preserve"') + line(c[0], 58, c[1], 58, HAIR, 1.5);
    });

    // === COLUMN 1: UNIFIED ACTION SPACE ===
    s += rect(28, 86, 387, 560, '#FFFFFF', SAGE.stroke, 1.8, 10, ' stroke-dasharray="6 4"');
    var sy = card('act', 46, 108, 351, 376, SAGE, '统一 42 槽位关键点', 'Canonical 42D Space', '人手与夹爪共享同一 2D 热图网格', 'Shared 2D heatmap token grid', { win: [[0, 2.4]] });

    // Interactive Heatmap Preview box inside Card 1
    var hx = 68, hy = sy + 18, hw = 307, hh = 152;
    s += rect(hx, hy, hw, hh, '#1C222A', '#3A434D', 1.4, 10);
    // Subtle token lattice grid
    for (var gx = 1; gx < 8; gx++) s += line(hx + hw * gx / 8, hy, hx + hw * gx / 8, hy + hh, '#28313C', 0.8);
    for (var gy = 1; gy < 4; gy++) s += line(hx, hy + hh * gy / 4, hx + hw, hy + hh * gy / 4, '#28313C', 0.8);
    s += '<g data-k="hm-pts"></g>';
    s += text2(hx + 12, hy + hh - 10, '左手 / 夹爪 (青) · 右手 / 夹爪 (粉)', 'Left (cyan) · Right (rose)', 13, '#A9B4C0', 600, 'start');

    // 14 canonical slot LEDs (representing 42D left+right)
    var lx0 = 68, ly0 = hy + hh + 22;
    s += text2(lx0, ly0, '42D 有效槽位掩码（点击上方切换具身）', '42D Valid Slot Mask (switch embodiment above)', 14, SUB, 600, 'start', 307);
    for (var si = 0; si < 14; si++) {
      var sx = lx0 + si * 21.8 + (si >= 7 ? 6 : 0);
      s += rect(sx, ly0 + 12, 17, 26, SAGE.accent, SAGE.stroke, 1.2, 4, ' data-k="slot' + si + '"');
    }
    s += text2(lx0, ly0 + 58, '蓝绿 = 有效槽位    浅灰 = 掩码置空', 'Filled = valid    Light = masked unused', 13, SUB, 400, 'start');

    // Action Encoder card
    card('aenc', 46, 512, 351, 114, NEUT, '零初始化动作编码器', 'Zero-Init Action Encoder', '逐层相加注入 DiT 特征', 'Per-block residual injection', { ts: 22, win: [[1.6, 3.3]], ring: SAGE.accent });
    s += arrow([[221, 484], [221, 512]], SAGE.accent, 2.4);

    // Camera Pose Input Card (bottom col 1)
    card('cam', 28, 676, 387, 174, ROSE, '逐视角相机位姿（PRoPE）', 'Multi-View Camera Pose', '头部 + 左右腕相机外参与内参', 'Head + L/R wrist extrinsics & K', { ts: 22, win: [[1.0, 3.2]] });
    // Mini 3-view frustum icon
    var cx0 = 52, cy0 = 768;
    s += rect(cx0, cy0, 128, 60, '#FFFFFF', ROSE.stroke, 1.4, 6) + text2(cx0 + 64, cy0 + 36, '头部 416×240', 'Head 416×240', 14, ROSE.accent, 700, 'middle');
    s += rect(cx0 + 140, cy0, 96, 60, '#FFFFFF', ROSE.stroke, 1.4, 6) + text2(cx0 + 188, cy0 + 36, '左腕', 'Wrist L', 14, ROSE.accent, 700, 'middle');
    s += rect(cx0 + 246, cy0, 96, 60, '#FFFFFF', ROSE.stroke, 1.4, 6) + text2(cx0 + 294, cy0 + 36, '右腕', 'Wrist R', 14, ROSE.accent, 700, 'middle');

    // === COLUMN 2: CONDITIONING & LATENTS ===
    card('vae', 450, 108, 360, 204, SAND, '视频 VAE 与初态锚帧', 'Video VAE & Anchor z₀', '首帧干净锚定 σ=0，后续块加噪', 'Clean anchor z₀ (σ=0) + noisy zₜ', { ts: 23, win: [[2.2, 4.2]] });
    // Clean z0 + noisy z1..z4 tokens
    for (var vi = 0; vi < 6; vi++) {
      var vx = 472 + vi * 52;
      var vcol = vi === 0 ? '#1D4ED8' : (vi < 3 ? '#B4C0CC' : '#D5DCE2');
      s += rect(vx, 222, 42, 44, vcol, SAND.stroke, 1.2, 6, ' data-k="vt' + vi + '"');
      s += text(vx + 21, 250, vi === 0 ? 'z₀' : 'z' + vi, 16, vi === 0 ? '#FFFFFF' : INK, 700, 'middle');
    }
    s += text2(472, 292, '每 1 个 latent 帧对应 4 帧像素视频', '1 latent chunk = 4 RGB frames', 14, SUB, 400, 'start');

    card('txt', 450, 352, 360, 132, MAUVE, '文本指令编码', 'Text Prompt Encoder', '描述场景与操作意图', 'Scene & manipulation caption', { ts: 23, win: [[2.4, 4.2]] });
    for (var ti = 0; ti < 10; ti++) {
      s += rect(472 + ti * 31, 446, 24, 14, ti % 2 === 0 ? MAUVE.stroke : '#BFDBFE', 0, 0, 3, ' data-k="tt' + ti + '"');
    }

    card('prp', 450, 518, 360, 174, ROSE, 'PRoPE 投影旋转编码', 'PRoPE Geometry', '无参数相对位姿 Pᵢ Pⱼ⁻¹ 施加到 Q / K', 'Parameter-free PᵢPⱼ⁻¹ on Q & K', { ts: 23, win: [[2.8, 4.8]] });
    // Mini 4x4 matrix blocks inside PRoPE card
    for (var r = 0; r < 4; r++) {
      for (var c = 0; c < 4; c++) {
        var fillC = r === c ? ROSE.accent : (r < 3 && c < 3 ? '#FECDD3' : '#FFF1F2');
        s += rect(474 + c * 18, 608 + r * 14, 14, 10, fillC, 0, 0, 2, ' data-k="pm' + (r * 4 + c) + '"');
      }
    }
    s += text2(564, 634, '逐视角内参 K + SE(3) 外参', 'Per-view K + SE(3) extrinsics', 15, INK, 600, 'start', 230);
    s += text2(564, 658, '相对变换在注意力内自动对齐', 'Exact relative view geometry', 14, SUB, 400, 'start', 230);

    // Connectors Col 1 -> Col 2 -> Col 3 (routed cleanly through wide gutters, zero overlaps or crossings)
    var actPts = [[397, 569], [432, 569], [432, 332], [832, 332], [832, 263], [855, 263]];
    var camPts = [[415, 763], [630, 763], [630, 692]];
    var vaePts = [[810, 210], [855, 210]];
    var txtPts = [[810, 372], [855, 372]];
    var prpPts = [[810, 604], [832, 604], [832, 404], [855, 404]];
    s += arrow(actPts, SAGE.accent, 2.8);
    s += arrow(camPts, ROSE.accent, 2.6);
    s += arrow(vaePts, SAND.accent, 2.6);
    s += arrow(txtPts, MAUVE.accent, 2.6);
    s += arrow(prpPts, ROSE.accent, 2.6);

    dot('d-act', actPts, SAGE.accent, [2.2, 4.1]);
    dot('d-cam', camPts, ROSE.accent, [1.8, 3.0]);
    dot('d-vae', vaePts, SAND.accent, [3.4, 4.3]);
    dot('d-txt', txtPts, MAUVE.accent, [3.5, 4.4]);
    dot('d-prp', prpPts, ROSE.accent, [3.8, 4.9]);

    // === COLUMN 3: 30B-A3B MoE VIDEO DiT (Centerpiece) ===
    card('dit', 855, 108, 510, 636, SLATE, '30B-A3B 稀疏 MoE DiT', '30B-A3B Sparse MoE DiT', '48 层块因果 Transformer · 仅激活 2.91B / token', '48 block-causal layers · 2.91B active / token', { ts: 28, dark: true, win: [[4.3, 6.8]], ring: '#38BDF8' });

    // Inside DiT: 3 stacked layer modules
    // Layer 1: Action Injection
    s += rect(882, 224, 456, 78, '#161D26', '#334155', 1.4, 10) +
      text2(902, 258, '1. 零初始化动作热图注入', '1. Action Heatmap Injection', 20, '#FFFFFF', 700, 'start') +
      text2(902, 284, '将 42D 空间热图叠加至视频 latent 特征', 'Adds 42D spatial heatmap onto video tokens', 15, '#C9D0D6', 400, 'start');
    ring('r-l1', 882, 224, 456, 78, '#2DD4BF', [[4.3, 5.1]], 2.4, 10);

    // Layer 2: Block-Causal Attention + PRoPE
    s += rect(882, 322, 456, 98, '#161D26', '#334155', 1.4, 10) +
      text2(902, 356, '2. 块因果视频 / 文本注意力 + PRoPE', '2. Block-Causal Attention + PRoPE', 20, '#FFFFFF', 700, 'start') +
      text2(902, 382, '仅看历史干净 KV 缓存与当前噪声块，施加相对相机几何', 'Attends to cached clean KV + own noisy chunk with PRoPE', 14.5, '#C9D0D6', 400, 'start') +
      rect(902, 396, 130, 14, '#0D9488', 0, 0, 3) + rect(1040, 396, 92, 14, '#E11D48', 0, 0, 3) + rect(1140, 396, 60, 14, '#2563EB', 0, 0, 3);
    ring('r-l2', 882, 322, 456, 98, '#FB7185', [[5.0, 5.9]], 2.4, 10);

    // Layer 3: Live 128-Expert MoE FFN Router
    s += rect(882, 440, 456, 276, '#0B1016', '#334155', 1.5, 10) +
      text2(902, 474, '3. 稀疏混合专家层（Top-8 / 128 + 1 共享专家）', '3. Sparse MoE FFN (Top-8 of 128 + 1 Shared)', 19, '#FFFFFF', 700, 'start', 420) +
      text2(902, 500, '每 token 动态路由 8 个专家，兼顾 30B 容量与 3B 延迟', 'Dynamic top-8 routing: 30B capacity at 2.9B compute', 14.5, '#B7C0C8', 400, 'start', 420);
    ring('r-l3', 882, 440, 456, 276, '#38BDF8', [[5.6, 6.8]], 2.6, 10);

    // 16 x 8 = 128 routed experts grid
    var ex0 = 902, ey0 = 520;
    for (var er = 0; er < 8; er++) {
      for (var ec = 0; ec < 16; ec++) {
        var idx = er * 16 + ec;
        s += rect(ex0 + ec * 20.5, ey0 + er * 18, 16, 13, '#1E293B', 0, 0, 2.5, ' data-k="exp' + idx + '"');
      }
    }
    // 1 Shared expert pill on the right of the grid
    s += rect(1242, ey0, 76, 140, '#0F766E', '#2DD4BF', 1.6, 8, ' data-k="exp-shared"') +
      text2(1280, ey0 + 62, '共享', 'Shared', 15, '#FFFFFF', 700, 'middle') +
      text2(1280, ey0 + 84, '专家', 'Expert', 15, '#E8ECE3', 600, 'middle') +
      text(1280, ey0 + 112, '100%', 14, '#38BDF8', 700, 'middle');
    s += text2(902, 694, '×48 层重复堆叠 · 实时激活比例 9.7%', '×48 Layers · 9.7% active parameters per forward', 15, '#38BDF8', 700, 'start');

    // === COLUMN 4: 4-STEP STREAMING OUTPUT & KV WRITE-BACK ===
    card('out', 1400, 108, 372, 336, NEUT, '4 步无 CFG 去噪', '4-Step Rollout (No CFG)', 'σ = 1.0 → 0.90 → 0.75 → 0.50', 'σ = 1.0 → 0.90 → 0.75 → 0.50', { ts: 24, win: [[6.6, 8.6]], ring: '#1D4ED8' });
    // 4 denoising step tiles
    var sigmas = ['1.00', '0.90', '0.75', '0.50'];
    for (var ds = 0; ds < 4; ds++) {
      var dx = 1422 + ds * 84;
      s += rect(dx, 226, 74, 72, '#E9ECEF', '#B6BDC4', 1.4, 8, ' data-k="stTile' + ds + '"') +
        text(dx + 37, 256, 'Step ' + (ds + 1), 14, INK, 700, 'middle') +
        text(dx + 37, 280, 'σ=' + sigmas[ds], 14, SUB, 600, 'middle');
    }
    // Output frames strip
    s += rect(1422, 326, 328, 92, '#F7F8F9', HAIR, 1.4, 10) +
      text2(1440, 356, '输出 4 帧高清视频块（24 fps）', 'Emit 4-Frame Chunk (24 fps)', 17, INK, 700, 'start') +
      text2(1440, 384, '整段 81 帧仅需 101 次块前向（16× 加速）', '101 block forwards / 81-frame clip (16× faster)', 14.5, SAGE.accent, 700, 'start') +
      text2(1440, 406, '40 步 Causal-TF 教师需 1,621 次前向', 'vs. 1,621 for 40-step Causal-TF teacher', 13.5, SUB, 400, 'start');

    // Rolling KV Cache Box (bottom col 4)
    card('kv', 1400, 486, 372, 258, SAND, '滚动 KV 缓存写回', 'Rolling KV Cache Write', '每块生成完立即以 σ=0 写入 KV', 'Clean σ=0 KV commit after each chunk', { ts: 23, win: [[7.8, 9.8]] });
    for (var ki = 0; ki < 10; ki++) {
      var kx = 1422 + ki * 33;
      var kcol = ki === 0 ? '#1D4ED8' : (ki < 8 ? '#C2C9D0' : '#D97706');
      s += rect(kx, 610, 27, 46, kcol, 0, 0, 4, ' data-k="kvsq' + ki + '"');
      if (ki === 0) s += text(kx + 13.5, 639, 'z₀', 13, '#FFFFFF', 700, 'middle');
    }
    s += text2(1422, 686, '深灰 = 初态锚帧 z₀   浅灰 = 已缓存块   暖棕 = 新写入', 'Dark = anchor z₀   Gray = cached   Sand = new commit', 13, SUB, 400, 'start', 330);
    s += text2(1422, 714, '闭环反馈回 DiT 注意力，支持长时程流式生成', 'Feeds back into DiT attention for streaming horizon', 14, SAND.accent, 600, 'start', 330);

    // Connectors Col 3 -> Col 4 -> Feedback to Col 3
    s += arrow([[1365, 290], [1400, 290]], SLATE.fill, 3.0);
    dot('d-out', [[1365, 290], [1400, 290]], SLATE.fill, [6.5, 7.1]);

    s += arrow([[1586, 444], [1586, 486]], SAND.accent, 2.8);
    dot('d-kvw', [[1586, 444], [1586, 486]], SAND.accent, [7.6, 8.2]);

    // KV Feedback loop from bottom of KV Cache back to DiT
    s += arrow([[1586, 744], [1586, 818], [1110, 818], [1110, 744]], SAND.accent, 2.8, '10 6');
    dot('d-kvfb', [[1586, 744], [1586, 818], [1110, 818], [1110, 744]], SAND.accent, [8.2, 9.7]);
    s += rect(1265, 801, 170, 34, '#FFFFFF', SAND.stroke, 1.6, 17) +
      text2(1350, 824, '干净 KV 写回', 'Clean KV Cache', 16, SAND.accent, 700, 'middle');

    // Bottom Legend
    s += line(28, 888, 74, 888, LINE, 2.6) + text2(86, 894, '前向数据流', 'Forward flow', 16, SUB, 500, 'start') +
      line(240, 888, 286, 888, SAND.accent, 2.6, '10 6') + text2(298, 894, '自回归 KV 闭环', 'Autoregressive KV loop', 16, SUB, 500, 'start') +
      circle(540, 888, 7, '#06B6D4') + text2(556, 894, '左手 / 左夹爪关键点', 'Left hand / gripper', 16, SUB, 500, 'start') +
      circle(770, 888, 7, '#F43F5E') + text2(786, 894, '右手 / 右夹爪关键点', 'Right hand / gripper', 16, SUB, 500, 'start');

    // Build wrapper with interactive embodiment switcher bar
    host.innerHTML =
      '<div class="rf-ctlbar">' +
        '<div class="rf-ctl-group">' +
          '<span class="rf-ctl-lbl"><span lang="en">Embodiment:</span><span lang="zh">切换具身：</span></span>' +
          '<button type="button" class="rf-pill on" data-emb="human"><span lang="en">Human Hands (42D)</span><span lang="zh">人手操作 (42点)</span></button>' +
          '<button type="button" class="rf-pill" data-emb="dualarm"><span lang="en">Dual-Arm Robot</span><span lang="zh">双臂机器人</span></button>' +
          '<button type="button" class="rf-pill" data-emb="humanoid"><span lang="en">Humanoid</span><span lang="zh">人形灵巧手</span></button>' +
        '</div>' +
        '<button type="button" class="rf-pill rf-play" data-act="toggle"><span lang="en">Pause</span><span lang="zh">暂停</span></button>' +
      '</div>' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 920" class="rf-svg">' +
        s + rings + dotsSvg +
      '</svg>' +
      '<div class="rf-insp" data-k="insp"></div>';

    var svg = host.querySelector('svg');
    var insp = host.querySelector('[data-k="insp"]');
    var el = {};
    Array.prototype.forEach.call(svg.querySelectorAll('[data-k]'), function (e) {
      var k = e.getAttribute('data-k');
      (el[k] = el[k] || []).push(e);
    });
    function set(k, attr, v) { if (el[k]) el[k].forEach(function (e) { e.setAttribute(attr, v); }); }
    function css(k, prop, v) { if (el[k]) el[k].forEach(function (e) { e.setAttribute(prop, v); }); }

    function renderEmb(embKey) {
      curEmb = embKey;
      var E = EMBODIMENTS[embKey];
      // Update slot LEDs
      for (var i = 0; i < 14; i++) {
        var on = E.mask[i] === 1;
        css('slot' + i, 'fill', on ? (i < 7 ? '#06B6D4' : '#F43F5E') : '#E5E8EC');
        css('slot' + i, 'stroke', on ? (i < 7 ? '#3B8FA3' : '#AC5A71') : '#CBD1D7');
      }
      // Render heatmap keypoints
      var ptsHtml = '';
      function drawSet(pts, col, glowCol) {
        pts.forEach(function (p, idx) {
          var px = hx + p[0] * 2.15, py = hy + p[1] * 2.1;
          ptsHtml += '<circle cx="' + n(px) + '" cy="' + n(py) + '" r="15" fill="' + glowCol + '" opacity="0.28" data-hm="1" data-bx="' + n(px) + '" data-by="' + n(py) + '" data-i="' + idx + '"/>';
          ptsHtml += '<circle cx="' + n(px) + '" cy="' + n(py) + '" r="4.5" fill="' + col + '" stroke="#fff" stroke-width="1.4" data-hm="1" data-bx="' + n(px) + '" data-by="' + n(py) + '" data-i="' + idx + '"/>';
        });
      }
      drawSet(E.leftPts, '#06B6D4', '#06B6D4');
      drawSet(E.rightPts, '#F43F5E', '#F43F5E');
      el['hm-pts'][0].innerHTML = ptsHtml;
      insp.innerHTML = '<span lang="en"><b>' + E.en + ':</b> ' + E.descEn + '</span>' +
        '<span lang="zh"><b>' + E.zh + '：</b>' + E.descZh + '</span>';
    }

    // Active top-8 expert sets rotating smoothly across time buckets
    var EXPERT_SETS = [
      [3, 19, 34, 52, 67, 89, 104, 121],
      [7, 22, 41, 58, 74, 93, 110, 125],
      [11, 29, 45, 61, 82, 97, 114, 127],
      [1, 16, 38, 55, 71, 86, 102, 118]
    ];
    var lastBucket = -1;

    function frame(time) {
      var t = time % T;
      glows.forEach(function (g) { set(g.k, 'opacity', n(env(t, g.win, g.ri, g.ro) * 100) / 100); });
      dots.forEach(function (d) {
        var f = (t - d.win[0]) / (d.win[1] - d.win[0]);
        if (f < 0 || f > 1) { set(d.k, 'opacity', 0); return; }
        var p = pointAt(d.path, sine(f));
        set(d.k, 'cx', n(p[0])); set(d.k, 'cy', n(p[1]));
        set(d.k, 'opacity', n(Math.min(ease(f / 0.12), ease((1 - f) / 0.15)) * 100) / 100);
      });

      // Gentle live motion of keypoint heatmaps
      var dx = Math.sin(time * 1.4) * 10, dy = Math.cos(time * 1.9) * 6;
      Array.prototype.forEach.call(el['hm-pts'][0].querySelectorAll('[data-hm]'), function (c) {
        var bx = +c.getAttribute('data-bx'), by = +c.getAttribute('data-by'), idx = +c.getAttribute('data-i');
        c.setAttribute('cx', n(bx + dx * (0.7 + 0.08 * idx)));
        c.setAttribute('cy', n(by + dy * (0.8 + 0.06 * idx)));
      });

      // Rotate top-8 routed experts in 128-expert MoE grid
      var bucket = Math.floor((time * 0.85) % EXPERT_SETS.length);
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        var active = EXPERT_SETS[bucket];
        for (var e = 0; e < 128; e++) {
          var isOn = active.indexOf(e) >= 0;
          css('exp' + e, 'fill', isOn ? '#38BDF8' : '#1E293B');
        }
      }

      // Highlight 4 denoising steps sequentially during t in [6.6, 8.4]
      for (var ds = 0; ds < 4; ds++) {
        var a = 6.6 + ds * 0.42;
        var lit = env(t, [[a, a + 0.55]], 0.1, 0.2);
        css('stTile' + ds, 'fill', mix('#E9ECEF', '#1D4ED8', lit));
        css('stTile' + ds, 'stroke', mix('#B6BDC4', '#1E40AF', lit));
      }

      // Pulse KV write square
      var kvLit = env(t, [[7.8, 9.2]], 0.2, 0.35);
      css('kvsq8', 'fill', mix('#C2C9D0', '#D97706', kvLit));
      css('kvsq9', 'fill', mix('#E3E6E9', '#B45309', kvLit));
    }

    Array.prototype.forEach.call(host.querySelectorAll('[data-emb]'), function (btn) {
      btn.onclick = function (ev) {
        ev.stopPropagation();
        Array.prototype.forEach.call(host.querySelectorAll('[data-emb]'), function (b) { b.classList.toggle('on', b === btn); });
        renderEmb(btn.getAttribute('data-emb'));
      };
    });

    var paused = false, reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var playBtn = host.querySelector('[data-act="toggle"]');
    var raf = 0, acc = 0, start = 0;
    function loop() { acc = (performance.now() - start) / 1000; frame(acc); raf = requestAnimationFrame(loop); }
    function startAnim() {
      if (raf || reduce || paused) return;
      start = performance.now() - acc * 1000;
      raf = requestAnimationFrame(loop);
    }
    function stopAnim() { cancelAnimationFrame(raf); raf = 0; }

    playBtn.onclick = function (ev) {
      ev.stopPropagation();
      paused = !paused;
      playBtn.innerHTML = paused
        ? '<span lang="en">Play</span><span lang="zh">播放</span>'
        : '<span lang="en">Pause</span><span lang="zh">暂停</span>';
      if (paused) stopAnim(); else startAnim();
    };

    renderEmb('human');
    frame(4.8);
    return {
      play: startAnim,
      pause: stopAnim
    };
  };
})();

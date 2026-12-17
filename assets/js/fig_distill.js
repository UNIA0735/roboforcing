/* RoboForcing Interactive 3-Stage Distillation & Self-Rollout DMD SVG Component.
   Clickable stage cards + live animated bidirectional score-matching gradient flow. */
(function () {
  'use strict';
  var T = 8.5;
  var INK = '#11161C', SUB = '#525E6E', LINE = '#64748B', HAIR = '#E2E5EB';
  var SAGE = { fill: '#F0FDFA', stroke: '#5EEAD4', accent: '#0D9488' };
  var MAUVE = { fill: '#EFF6FF', stroke: '#93C5FD', accent: '#1D4ED8' };
  var SAND = { fill: '#FFFBEB', stroke: '#FCD34D', accent: '#D97706' };
  var ROSE = { fill: '#FFF1F2', stroke: '#FDA4AF', accent: '#E11D48' };
  var SLATE = { fill: '#0F141A', stroke: '#1E293B', accent: '#38BDF8' };
  var NEUT = { fill: '#FFFFFF', stroke: '#CBD5E1', accent: LINE };

  var STAGES = {
    bisft: {
      en: 'Bi-SFT (Bidirectional Teacher)',
      zh: 'Bi-SFT（双向教师模型）',
      compute: '~1,370 GPU-h',
      steps: '40 steps · CFG=3 · 80 full-clip forwards',
      psnr: '20.89 dB', dyn: '17.34 dB', kpt: '0.077',
      noteEn: 'Full-sequence bidirectional training with unified 42D keypoint heatmaps and PRoPE. Serves as the frozen Real Score teacher during Stage-3 DMD.',
      noteZh: '整段双向注意力微调，融合 42D 关键点热图与 PRoPE 相机几何。在第三阶段作为冻结的真实评分教师（Real Score）。'
    },
    tf: {
      en: 'Causal-TF (Block-Causal Teacher)',
      zh: 'Causal-TF（块因果教师）',
      compute: '~5,300 GPU-h',
      steps: '40 steps/chunk · CFG=3 · 1,621 forwards/clip',
      psnr: '19.56 dB', dyn: '15.36 dB', kpt: '0.086',
      noteEn: 'Block-causal teacher forcing (1 latent chunk = 4 frames) with clean history KV context. Suffers exposure bias on long rollouts and needs 1,621 forwards/clip.',
      noteZh: '块因果 Teacher Forcing（每块 1 latent = 4 帧），依赖干净历史 KV。长时程自回归存在曝光偏差，且每段需 1,621 次块前向。'
    },
    cd: {
      en: 'Causal-CD (4-Step Consistency)',
      zh: 'Causal-CD（4 步一致性蒸馏）',
      compute: '~430 GPU-h',
      steps: '4 steps/chunk · no CFG · 101 forwards/clip',
      psnr: '20.28 dB', dyn: '15.74 dB', kpt: '0.087',
      noteEn: 'Consistency distillation compresses 40-step Causal-TF down to 4 steps without CFG (16× fewer forwards). Its EMA weights initialize the Stage-3 DMD generator.',
      noteZh: '一致性蒸馏将 40 步压缩为 4 步且去掉 CFG（前向次数降 16 倍），其 EMA 权重作为第三阶段 DMD 生成器的起点。'
    },
    dmd: {
      en: 'RoboForcing (Causal-DMD, 4-Step)',
      zh: 'RoboForcing（4 步自回放 DMD）',
      compute: '~2,300 GPU-h',
      steps: '4 steps/chunk · no CFG · 101 forwards/clip',
      psnr: '20.01 dB', dyn: '16.06 dB', kpt: '0.075 (best)',
      noteEn: 'Self-rollout distribution matching optimizes the 4-step causal generator directly on its own rollouts using the stronger Bi-SFT real score, achieving the lowest hand keypoint error (0.075).',
      noteZh: '自回放分布匹配直接在生成器自身展开轨迹上优化，借力双向 Bi-SFT 真实评分消除曝光偏差，手部关键点误差降至全场最低（0.075）。'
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
  function text2(x, y, zh, en, size, fill, weight, anchor, extra) {
    if (zh === en) return text(x, y, zh, size, fill, weight, anchor, extra);
    return text(x, y, zh, size, fill, weight, anchor, ' lang="zh"' + (extra || '')) +
      text(x, y, en, size, fill, weight, anchor, ' lang="en"' + (extra || ''));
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
  window.RFFig.distill = function (host) {
    var s = '', rings = '', dotsSvg = '';
    var glows = [], dots = [];

    function ring(k, x, y, w, h, col, win, sw) {
      rings += rect(x, y, w, h, 'none', col, sw || 3.4, 14, ' data-k="' + k + '" opacity="0"');
      glows.push({ k: k, win: win, ri: 0.2, ro: 0.35 });
    }
    function dot(k, pts, col, win) {
      dotsSvg += circle(pts[0][0], pts[0][1], 8, col, '#FFFFFF', 2, ' data-k="' + k + '" opacity="0"');
      dots.push({ k: k, path: path(pts), win: win });
    }

    s += rect(0, 0, 1800, 740, '#FAF9F6');
    for (var bgx = 60; bgx < 1800; bgx += 60) s += line(bgx, 0, bgx, 740, '#ECEFF4', 0.8);

    // Left / Right headers
    s += text2(36, 48, '(a) 三阶段训练与蒸馏配方（点击卡片查看指标）', '(a) Three-Stage Distillation Recipe (click any stage)', 22, INK, 700, 'start') +
      line(36, 66, 1020, 66, HAIR, 1.5);
    s += text2(1070, 48, '(b) 自回放双向评分匹配（Self-Rollout DMD）', '(b) Bidirectional Score Matching (Self-Rollout DMD)', 22, INK, 700, 'start') +
      line(1070, 66, 1764, 66, HAIR, 1.5);

    // === LEFT PANEL: 3-STAGE RECIPE ===
    // Init box
    s += rect(36, 330, 194, 114, NEUT.fill, NEUT.stroke, 1.8, 12) +
      text2(133, 382, '30B MoE 基座', '30B MoE Init', 22, INK, 700, 'middle') +
      text2(133, 412, '预训练视频扩散', 'Pretrained Video DiT', 16, SUB, 400, 'middle');

    // Branch to Bi-SFT (top) and Causal-TF (bottom)
    s += arrow([[230, 387], [262, 387], [262, 210], [306, 210]], MAUVE.accent, 2.6);
    s += arrow([[230, 387], [262, 387], [262, 540], [306, 540]], SAGE.accent, 2.6);

    function stageCard(id, x, y, w, h, role, titleZh, titleEn, sub, badge, dark) {
      return '<g class="rf-stage-hit rf-ptr" data-stage="' + id + '">' +
        rect(x, y, w, h, role.fill, role.stroke, dark ? 2.6 : 2.0, 14) +
        rect(x, y + 12, 4, h - 24, role.accent, 0, 0, 2) +
        text2(x + 18, y + 58, titleZh, titleEn, 24, dark ? '#FFFFFF' : INK, 700, 'start') +
        text(x + 18, y + 90, sub, 17, dark ? '#38BDF8' : role.accent, 700, 'start') +
        text(x + 18, y + 118, badge, 15, dark ? '#C9D0D6' : SUB, 500, 'start') +
        rect(x, y, w, h, 'none', '#1D4ED8', 3.4, 10, ' data-sel="' + id + '" opacity="0"') +
        '</g>';
    }

    // Bi-SFT Card
    s += stageCard('bisft', 306, 138, 260, 146, MAUVE, '双向微调 Bi-SFT', 'Bidirectional SFT', '~1,370 GPU-h', 'PSNR 20.89 · Kpt 0.077', false);
    // Causal-TF Card
    s += stageCard('tf', 306, 466, 224, 146, SAGE, '块因果 Causal-TF', 'Causal-TF', '~5,300 GPU-h', '1,621 fwds/clip', false);
    // Causal-CD Card
    s += stageCard('cd', 562, 466, 214, 146, SAND, '一致性 Causal-CD', 'Causal-CD (4-step)', '~430 GPU-h', '101 fwds/clip', false);
    // Causal-DMD Card (Ours - Dark Slate)
    s += stageCard('dmd', 808, 466, 224, 146, SLATE, 'RoboForcing DMD', 'RoboForcing (DMD)', '~2,300 GPU-h', 'Kpt 0.075 · 16× faster', true);

    // Arrows between causal stages
    s += arrow([[530, 539], [562, 539]], SAGE.accent, 2.6) + text(546, 526, 'Init', 14, SUB, 600, 'middle');
    s += arrow([[776, 539], [808, 539]], SAND.accent, 2.6) + text(792, 526, 'EMA', 14, SUB, 600, 'middle');

    // Dashed Bidirectional Score arrow from Bi-SFT to Causal-DMD
    s += arrow([[566, 210], [920, 210], [920, 466]], MAUVE.accent, 2.8, '10 6');
    s += rect(655, 192, 186, 36, '#FFFFFF', MAUVE.stroke, 1.6, 18) +
      text2(748, 216, '冻结双向真实评分', 'Bidirectional Scores', 16, MAUVE.accent, 700, 'middle');
    dot('d-bi', [[566, 210], [920, 210], [920, 466]], MAUVE.accent, [0.4, 2.6]);
    dot('d-c1', [[530, 539], [562, 539]], SAGE.accent, [0.2, 1.1]);
    dot('d-c2', [[776, 539], [808, 539]], SAND.accent, [1.1, 2.0]);

    // Total compute note
    s += rect(36, 646, 996, 62, '#F7F8F9', HAIR, 1.4, 10) +
      text2(58, 683, '总计：4 步自回放 DMD 以双向 Bi-SFT 为真实评分，在自身滚窗轨迹上直接纠偏，推理前向较 40 步 Causal-TF 减少 16 倍。',
        'Summary: 4-step Causal-DMD uses frozen Bi-SFT real scores directly on self-rollout latents, cutting forwards 16× vs. Causal-TF.', 16, SUB, 500, 'start');

    // === RIGHT PANEL: SELF-ROLLOUT BIDIRECTIONAL SCORE MATCHING ===
    s += rect(1070, 96, 694, 612, '#FFFFFF', '#CBD5E1', 1.6, 10);

    // Top: Generator Self-Rollout
    s += rect(1100, 128, 210, 86, SLATE.fill, SLATE.stroke, 2.0, 12) +
      text2(1205, 166, '4 步因果生成器', '4-Step Generator', 20, '#FFFFFF', 700, 'middle') +
      text(1205, 194, 'G_θ (Causal-DMD)', 15, '#38BDF8', 600, 'middle');
    ring('r-gen', 1100, 128, 210, 86, '#38BDF8', [[0, 1.8], [6.4, 8.2]]);

    // Rollout chunks z0..z4
    s += arrow([[1310, 171], [1352, 171]], SLATE.fill, 2.4);
    s += text2(1545, 126, '自回放生成轨迹（带暴露误差）', 'Self-Rollout Trajectory', 16, SUB, 600, 'middle');
    for (var zi = 0; zi < 5; zi++) {
      var zx = 1356 + zi * 74;
      var zfill = zi === 0 ? '#1D4ED8' : '#E7EAED';
      s += rect(zx, 140, 62, 62, zfill, '#9AA3AB', 1.5, 8, ' data-k="rz' + zi + '"') +
        text(zx + 31, 178, 'z' + zi, 20, zi === 0 ? '#FFFFFF' : INK, 700, 'middle');
    }

    // Add Noise
    s += arrow([[1535, 202], [1535, 260]], SAND.accent, 2.6);
    dot('d-roll', [[1535, 202], [1535, 260]], SAND.accent, [1.6, 2.5]);
    s += rect(1418, 260, 234, 66, SAND.fill, SAND.stroke, 1.8, 12) +
      text2(1535, 290, '重加随机噪声 σₜ', 'Add Noise (σₜ)', 20, INK, 700, 'middle') +
      text(1535, 314, 't ∈ [0.02, 0.98] · shift=5.0', 14, SAND.accent, 600, 'middle');
    ring('r-noi', 1418, 260, 234, 66, SAND.accent, [[2.3, 3.6]]);

    // Split to Real Score (left) and Fake Score (right)
    s += arrow([[1480, 326], [1480, 360], [1262, 360], [1262, 398]], MAUVE.accent, 2.6);
    s += arrow([[1590, 326], [1590, 360], [1602, 360], [1602, 398]], ROSE.accent, 2.6);
    dot('d-real', [[1480, 326], [1480, 360], [1262, 360], [1262, 398]], MAUVE.accent, [3.2, 4.4]);
    dot('d-fake', [[1590, 326], [1590, 360], [1602, 360], [1602, 398]], ROSE.accent, [3.2, 4.4]);

    // Real Score card
    s += rect(1112, 398, 286, 114, MAUVE.fill, MAUVE.stroke, 2.0, 12) +
      text2(1255, 438, '真实评分 s_real', 'Real Score (Frozen)', 22, INK, 700, 'middle') +
      text2(1255, 468, '双向 Bi-SFT 教师 · CFG=3.0', 'Bi-SFT Teacher · CFG=3.0', 16, MAUVE.accent, 600, 'middle') +
      text2(1255, 494, '捕获整段全局时空一致性', 'Global bidirectional consistency', 14, SUB, 400, 'middle');
    ring('r-real', 1112, 398, 286, 114, MAUVE.accent, [[4.2, 5.8]]);

    // Fake Score card
    s += rect(1450, 398, 286, 114, ROSE.fill, ROSE.stroke, 2.0, 12) +
      text2(1593, 438, '生成评分 s_fake', 'Fake Score (Online)', 22, INK, 700, 'middle') +
      text2(1593, 468, '在线追踪当前 G_θ 分布', 'Tracks generator distribution', 16, ROSE.accent, 600, 'middle') +
      text2(1593, 494, '每 5 步更新一次生成器', 'Updated online (5:1 ratio)', 14, SUB, 400, 'middle');
    ring('r-fake', 1450, 398, 286, 114, ROSE.accent, [[4.2, 5.8]]);

    // Combine into Score Difference
    s += arrow([[1255, 512], [1255, 578], [1346, 578]], MAUVE.accent, 2.6);
    s += arrow([[1593, 512], [1593, 578], [1510, 578]], ROSE.accent, 2.6);
    dot('d-sd1', [[1255, 512], [1255, 578], [1346, 578]], MAUVE.accent, [5.2, 6.2]);
    dot('d-sd2', [[1593, 512], [1593, 578], [1510, 578]], ROSE.accent, [5.2, 6.2]);

    s += rect(1346, 542, 164, 76, SAGE.fill, SAGE.stroke, 2.2, 12) +
      text2(1428, 576, '评分差梯度', 'Score Diff', 20, INK, 700, 'middle') +
      text(1428, 604, 's_real − s_fake', 16, SAGE.accent, 700, 'middle');
    ring('r-sdiff', 1346, 542, 164, 76, SAGE.accent, [[5.8, 7.2]]);

    // Gradient back-loop to Generator
    s += arrow([[1428, 618], [1428, 672], [1088, 672], [1088, 171], [1100, 171]], SAGE.accent, 2.6, '8 5');
    dot('d-grad', [[1428, 618], [1428, 672], [1088, 672], [1088, 171], [1100, 171]], SAGE.accent, [6.2, 8.1]);
    s += rect(1162, 654, 198, 34, '#FFFFFF', SAGE.stroke, 1.5, 17) +
      text2(1261, 677, '反向更新 G_θ 权重', 'Update G_θ Weights', 15, SAGE.accent, 700, 'middle');

    host.innerHTML =
      '<div class="rf-ctlbar">' +
        '<div class="rf-ctl-group">' +
          '<span class="rf-ctl-lbl"><span lang="en">Inspect stage:</span><span lang="zh">点击查看阶段：</span></span>' +
          '<button type="button" class="rf-pill" data-st="bisft">Bi-SFT</button>' +
          '<button type="button" class="rf-pill" data-st="tf">Causal-TF</button>' +
          '<button type="button" class="rf-pill" data-st="cd">Causal-CD</button>' +
          '<button type="button" class="rf-pill on" data-st="dmd">RoboForcing (DMD)</button>' +
        '</div>' +
      '</div>' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1800 740" class="rf-svg">' +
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

    function selectStage(id) {
      var st = STAGES[id];
      Array.prototype.forEach.call(host.querySelectorAll('[data-st]'), function (b) { b.classList.toggle('on', b.getAttribute('data-st') === id); });
      Array.prototype.forEach.call(svg.querySelectorAll('[data-sel]'), function (r) { r.setAttribute('opacity', r.getAttribute('data-sel') === id ? '1' : '0'); });
      insp.innerHTML =
        '<span lang="en"><b>' + st.en + '</b> · ' + st.compute + ' · ' + st.steps +
          ' · Full PSNR <b>' + st.psnr + '</b> · Dynamic <b>' + st.dyn + '</b> · Hand Error <b>' + st.kpt + '</b> — ' + st.noteEn + '</span>' +
        '<span lang="zh"><b>' + st.zh + '</b> · ' + st.compute + ' · ' + st.steps +
          ' · 全帧 PSNR <b>' + st.psnr + '</b> · 动态 PSNR <b>' + st.dyn + '</b> · 手部误差 <b>' + st.kpt + '</b>。' + st.noteZh + '</span>';
    }

    Array.prototype.forEach.call(host.querySelectorAll('[data-st]'), function (b) {
      b.onclick = function (ev) { ev.stopPropagation(); selectStage(b.getAttribute('data-st')); };
    });
    Array.prototype.forEach.call(svg.querySelectorAll('[data-stage]'), function (g) {
      g.onclick = function (ev) { ev.stopPropagation(); selectStage(g.getAttribute('data-stage')); };
    });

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
      // Animate self-rollout chunk sweep z1..z4
      for (var zi = 1; zi <= 4; zi++) {
        var active = env(t, [[0.3 + zi * 0.35, 1.3 + zi * 0.35]], 0.12, 0.25);
        if (el['rz' + zi]) {
          el['rz' + zi][0].setAttribute('fill', active > 0.35 ? '#0D9488' : '#E7EAED');
        }
      }
    }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var raf = 0, acc = 0, start = 0;
    function loop() { acc = (performance.now() - start) / 1000; frame(acc); raf = requestAnimationFrame(loop); }
    selectStage('dmd');
    frame(4.8);
    return {
      play: function () { if (raf || reduce) return; start = performance.now() - acc * 1000; raf = requestAnimationFrame(loop); },
      pause: function () { cancelAnimationFrame(raf); raf = 0; }
    };
  };
})();

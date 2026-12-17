/* RoboForcing Interactive Quantitative & Corpus SVG Charts.
   Pure vector, Morandi palette, bilingual EN/ZH tooltips & filters, zero external libraries. */
(function () {
  'use strict';

  var CORPUS = [
    { nameEn: 'Kitchen, single arm (sim.)', nameZh: '厨房单臂（仿真）', hrs: 2120, cat: 'head' },
    { nameEn: 'Humanoid A', nameZh: '人形机器人 A', hrs: 1618, cat: 'multi' },
    { nameEn: 'Egocentric human', nameZh: '第一视角人手', hrs: 1159, cat: 'human' },
    { nameEn: 'Humanoid B (sim.)', nameZh: '人形机器人 B（仿真）', hrs: 794, cat: 'head' },
    { nameEn: 'Tabletop, single arm (sim.)', nameZh: '桌面单臂（仿真）', hrs: 503, cat: 'multi' },
    { nameEn: 'Tabletop, dual arm & others (sim.)', nameZh: '桌面双臂等（仿真）', hrs: 468, cat: 'multi' },
    { nameEn: 'Handheld gripper', nameZh: '手持夹爪采集', hrs: 343, cat: 'multi' },
    { nameEn: 'Humanoid C', nameZh: '人形机器人 C', hrs: 103, cat: 'multi' },
    { nameEn: 'Benchmark A', nameZh: '评测基准 A', hrs: 55, cat: 'multi' },
    { nameEn: 'Benchmark B', nameZh: '评测基准 B', hrs: 34, cat: 'head' },
    { nameEn: 'Benchmark C', nameZh: '评测基准 C', hrs: 21, cat: 'multi' },
    { nameEn: 'Benchmark D', nameZh: '评测基准 D', hrs: 10, cat: 'multi' }
  ];

  // Exact checkpoint trajectories from RoboForcing distillation log (Fig progress)
  var PROG_CD = [
    { step: 'CD-100',  psnr: 0.96, kpt: 0.0890 },
    { step: 'CD-350',  psnr: 0.74, kpt: 0.0870 },
    { step: 'CD-700',  psnr: 0.50, kpt: 0.0823 },
    { step: 'CD-1050', psnr: 0.54, kpt: 0.0874 }
  ];
  var PROG_DMD = [
    { step: 'DMD-20',  psnr: 0.40, kpt: 0.0845 },
    { step: 'DMD-40',  psnr: 0.30, kpt: 0.0863 },
    { step: 'DMD-80',  psnr: -0.17, kpt: 0.0845 },
    { step: 'DMD-160', psnr: -0.25, kpt: 0.0773 },
    { step: 'DMD-300', psnr: -0.21, kpt: 0.0785 },
    { step: 'DMD-460', psnr: 0.00, kpt: 0.0769 },
    { step: 'DMD-600', psnr: 0.13, kpt: 0.0768 },
    { step: 'DMD-760', psnr: 0.35, kpt: 0.0789 },
    { step: 'DMD-900', psnr: 0.45, kpt: 0.0750 }
  ];

  // 30 held-out egocentric human cases sorted by RoboForcing error (matches fig_cosmos.webp)
  var COSMOS30 = [
    { gt: 0.030, rf: 0.044, nano: 0.090, sup: 0.062 },
    { gt: 0.038, rf: 0.052, nano: 0.244, sup: 0.201 },
    { gt: 0.039, rf: 0.054, nano: 0.376, sup: 0.177 },
    { gt: 0.044, rf: 0.056, nano: 0.483, sup: 0.248 },
    { gt: 0.030, rf: 0.059, nano: 0.400, sup: 0.461 },
    { gt: 0.049, rf: 0.061, nano: 0.456, sup: 0.590 },
    { gt: 0.037, rf: 0.063, nano: 0.277, sup: 0.204 },
    { gt: 0.064, rf: 0.064, nano: 0.144, sup: 0.165 },
    { gt: 0.051, rf: 0.064, nano: 0.136, sup: 0.115 },
    { gt: 0.040, rf: 0.065, nano: 0.349, sup: 0.215 },
    { gt: 0.045, rf: 0.066, nano: 0.160, sup: 0.173 },
    { gt: 0.048, rf: 0.070, nano: 0.207, sup: 0.327 },
    { gt: 0.052, rf: 0.074, nano: 0.752, sup: 0.727 },
    { gt: 0.053, rf: 0.074, nano: 0.199, sup: 0.395 },
    { gt: 0.069, rf: 0.075, nano: 0.106, sup: 0.088 },
    { gt: 0.062, rf: 0.077, nano: 0.333, sup: 0.324 },
    { gt: 0.057, rf: 0.080, nano: 0.219, sup: 0.247 },
    { gt: 0.073, rf: 0.083, nano: 0.277, sup: 0.230 },
    { gt: 0.045, rf: 0.085, nano: 0.192, sup: 0.229 },
    { gt: 0.047, rf: 0.086, nano: 0.610, sup: 0.501 },
    { gt: 0.048, rf: 0.088, nano: 0.186, sup: 0.279 },
    { gt: 0.057, rf: 0.094, nano: 0.366, sup: 0.325 },
    { gt: 0.071, rf: 0.097, nano: 0.252, sup: 0.324 },
    { gt: 0.042, rf: 0.099, nano: 0.195, sup: 0.223 },
    { gt: 0.078, rf: 0.100, nano: 0.141, sup: 0.340 },
    { gt: 0.069, rf: 0.103, nano: 0.209, sup: 0.248 },
    { gt: 0.092, rf: 0.106, nano: 0.181, sup: 0.123 },
    { gt: 0.104, rf: 0.107, nano: 0.164, sup: 0.148 },
    { gt: 0.064, rf: 0.109, nano: 0.314, sup: 0.442 },
    { gt: 0.059, rf: 0.112, nano: 0.317, sup: 0.272 }
  ];

  var CAT_COL = { multi: '#1D4ED8', head: '#64748B', human: '#0D9488' };

  function isZh() { return document.documentElement.dataset.lang === 'zh'; }

  // === 1. Interactive Data & Canvas Explorer ===
  window.RFFig = window.RFFig || {};
  window.RFFig.data = function (host) {
    var filter = 'all';
    var canvasMode = 'three';

    host.innerHTML =
      '<div class="rf-ctlbar">' +
        '<div class="rf-ctl-group">' +
          '<span class="rf-ctl-lbl"><span lang="en">Camera filter:</span><span lang="zh">视角筛选：</span></span>' +
          '<button type="button" class="rf-pill on" data-cat="all"><span lang="en">All (7,227h)</span><span lang="zh">全部 (7,227h)</span></button>' +
          '<button type="button" class="rf-pill" data-cat="multi"><span lang="en">Head + Wrist</span><span lang="zh">头部 + 双腕</span></button>' +
          '<button type="button" class="rf-pill" data-cat="head"><span lang="en">Head Only</span><span lang="zh">仅头部</span></button>' +
          '<button type="button" class="rf-pill" data-cat="human"><span lang="en">Egocentric Human</span><span lang="zh">人手第一视角</span></button>' +
        '</div>' +
        '<div class="rf-ctl-group">' +
          '<button type="button" class="rf-pill" data-cv="head"><span lang="en">Head 416×240</span><span lang="zh">单视角 416×240</span></button>' +
          '<button type="button" class="rf-pill on" data-cv="three"><span lang="en">3-View 416×368</span><span lang="zh">三视角 416×368</span></button>' +
        '</div>' +
      '</div>' +
      '<div class="rf-data-grid">' +
        '<div class="rf-data-left" data-k="bars"></div>' +
        '<div class="rf-data-right" data-k="canvas"></div>' +
      '</div>';

    var barsEl = host.querySelector('[data-k="bars"]');
    var cvEl = host.querySelector('[data-k="canvas"]');

    function renderBars() {
      var zh = isZh();
      var rows = CORPUS.filter(function (d) { return filter === 'all' || d.cat === filter; });
      var sum = rows.reduce(function (a, b) { return a + b.hrs; }, 0);
      var maxH = 2200;
      var html = '<div class="rf-data-sum">' +
        '<b>' + sum.toLocaleString() + (zh ? ' 小时' : ' hours') + '</b>' +
        '<span>' + rows.length + (zh ? ' 个来源组 · 总计 6.18M 片段' : ' source groups · 6.18M clips total') + '</span>' +
      '</div><div class="rf-barlist">';
      rows.forEach(function (d) {
        var pct = Math.max(1.2, (d.hrs / maxH) * 100);
        var share = ((d.hrs / 7227) * 100).toFixed(1);
        html += '<div class="rf-barrow" title="' + (zh ? d.nameZh : d.nameEn) + ': ' + d.hrs + 'h (' + share + '%)">' +
          '<div class="rf-barlbl">' + (zh ? d.nameZh : d.nameEn) + '</div>' +
          '<div class="rf-bartrack"><div class="rf-barfill rf-cat-' + d.cat + '" data-pct="' + pct + '"></div></div>' +
          '<div class="rf-barval">' + d.hrs.toLocaleString() + 'h <span>(' + share + '%)</span></div>' +
        '</div>';
      });
      html += '</div>';
      barsEl.innerHTML = html;
      Array.prototype.forEach.call(barsEl.querySelectorAll('.rf-barfill'), function (el) { el.style.width = el.getAttribute('data-pct') + '%'; });
    }

    function renderCanvas() {
      var zh = isZh();
      if (canvasMode === 'head') {
        cvEl.innerHTML =
          '<div class="rf-cvcard">' +
            '<div class="rf-cvhead">' + (zh ? '单视角画布 · 416 × 240' : 'Head-Only Canvas · 416 × 240') + '</div>' +
            '<svg viewBox="0 0 416 240" class="rf-svg rf-cvsvg-teal">' +
              '<rect width="416" height="240" fill="#F0FDFA"/>' +
              '<text x="208" y="110" text-anchor="middle" font-size="22" font-weight="700" fill="#33383D">' + (zh ? '头部主视角 (Head)' : 'Head Camera') + '</text>' +
              '<text x="208" y="140" text-anchor="middle" font-size="16" fill="#0F766E">416 × 240 · 26 × 15 latent tokens</text>' +
            '</svg>' +
            '<p class="rf-cvnote">' + (zh ? '用于单视角机器人和第一视角人手视频，叠加 42D 人手/夹爪关键点热图。' : 'Used for single-view robot and egocentric human videos with 42D keypoint heatmaps.') + '</p>' +
          '</div>';
      } else {
        cvEl.innerHTML =
          '<div class="rf-cvcard">' +
            '<div class="rf-cvhead">' + (zh ? '三视角拼接画布 · 416 × 368' : 'Three-View Mosaic Canvas · 416 × 368') + '</div>' +
            '<svg viewBox="0 0 416 368" class="rf-svg rf-cvsvg-cobalt">' +
              '<rect x="0" y="0" width="416" height="240" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="1.5"/>' +
              '<text x="208" y="112" text-anchor="middle" font-size="22" font-weight="700" fill="#33383D">' + (zh ? '头部主视角 (Head)' : 'Head Camera') + '</text>' +
              '<text x="208" y="142" text-anchor="middle" font-size="15" fill="#4A545E">416 × 240 · PRoPE View 0</text>' +
              '<rect x="0" y="240" width="208" height="128" fill="#F0FDFA" stroke="#0D9488" stroke-width="1.5"/>' +
              '<text x="104" y="298" text-anchor="middle" font-size="17" font-weight="700" fill="#33383D">' + (zh ? '左腕相机' : 'Left Wrist') + '</text>' +
              '<text x="104" y="322" text-anchor="middle" font-size="13.5" fill="#0F766E">208 × 128 · View 1</text>' +
              '<rect x="208" y="240" width="208" height="128" fill="#FFFBEB" stroke="#D97706" stroke-width="1.5"/>' +
              '<text x="312" y="298" text-anchor="middle" font-size="17" font-weight="700" fill="#33383D">' + (zh ? '右腕相机' : 'Right Wrist') + '</text>' +
              '<text x="312" y="322" text-anchor="middle" font-size="13.5" fill="#B45309">208 × 128 · View 2</text>' +
            '</svg>' +
            '<p class="rf-cvnote">' + (zh ? '单次前向同步生成头部与左右腕三路画面，PRoPE 显式编码三个相机的相对外参。' : 'Generates synchronized head and dual-wrist views in one forward pass with per-view PRoPE extrinsics.') + '</p>' +
          '</div>';
      }
    }

    Array.prototype.forEach.call(host.querySelectorAll('[data-cat]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        filter = b.getAttribute('data-cat');
        Array.prototype.forEach.call(host.querySelectorAll('[data-cat]'), function (x) { x.classList.toggle('on', x === b); });
        renderBars();
      };
    });
    Array.prototype.forEach.call(host.querySelectorAll('[data-cv]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        canvasMode = b.getAttribute('data-cv');
        Array.prototype.forEach.call(host.querySelectorAll('[data-cv]'), function (x) { x.classList.toggle('on', x === b); });
        renderCanvas();
      };
    });

    window.addEventListener('rf-lang-change', function () { renderBars(); renderCanvas(); });
    renderBars();
    renderCanvas();
    return { play: function () {}, pause: function () {} };
  };

  // === 2. Interactive Cosmos3 30-Case Scatter Chart ===
  window.RFCharts = window.RFCharts || {};
  window.RFCharts.mountCosmos = function (host) {
    var show = { sup: true, nano: true, rf: true, gt: true };
    var W = 680, H = 286, PL = 52, PR = 20, PT = 22, PB = 42;
    var CW = W - PL - PR, CH = H - PT - PB;
    var yMax = 0.8;
    function sx(i) { return PL + ((i + 0.5) / COSMOS30.length) * CW; }
    function sy(v) { return PT + (1 - v / yMax) * CH; }

    host.innerHTML =
      '<div class="rf-chart-bar">' +
        '<button type="button" class="rf-leg on" data-m="rf"><i class="dot-rf"></i><span lang="en">RoboForcing (0.075)</span><span lang="zh">RoboForcing (0.075)</span></button>' +
        '<button type="button" class="rf-leg on" data-m="nano"><i class="dot-nano"></i><span>Cosmos3 Nano (0.230)</span></button>' +
        '<button type="button" class="rf-leg on" data-m="sup"><i class="dot-sup"></i><span>Cosmos3 Super (0.245)</span></button>' +
        '<button type="button" class="rf-leg on" data-m="gt"><i class="dot-gt"></i><span lang="en">WiLoR GT (0.048)</span><span lang="zh">真值检测基线 (0.048)</span></button>' +
      '</div>' +
      '<div class="rf-svgwrap"><svg viewBox="0 0 ' + W + ' ' + H + '" class="rf-svg"></svg><div class="rf-tip" hidden></div></div>';

    var svg = host.querySelector('svg');
    var tip = host.querySelector('.rf-tip');

    function draw() {
      var zh = isZh();
      var g = '';
      // Grid & Y ticks
      [0, 0.2, 0.4, 0.6, 0.8].forEach(function (v) {
        var y = sy(v);
        g += '<line x1="' + PL + '" y1="' + y + '" x2="' + (W - PR) + '" y2="' + y + '" stroke="' + (v === 0 ? '#33383D' : '#ECEFF2') + '" stroke-width="' + (v === 0 ? 1.4 : 1) + '"/>';
        g += '<text x="' + (PL - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" fill="#7D848A">' + v.toFixed(1) + '</text>';
      });
      g += '<line x1="' + PL + '" y1="' + PT + '" x2="' + PL + '" y2="' + (H - PB) + '" stroke="#33383D" stroke-width="1.4"/>';
      g += '<text x="16" y="' + (PT + CH / 2) + '" text-anchor="middle" font-size="12" font-weight="600" fill="#474D53" transform="rotate(-90 16 ' + (PT + CH / 2) + ')">' + (zh ? '手部关键点误差 ↓' : 'Keypoint Error ↓') + '</text>';
      g += '<text x="' + (PL + CW / 2) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="12" fill="#7D848A">' + (zh ? '30 个留出第一视角人手样本（按 RoboForcing 误差升序排列，悬停查看单条）' : '30 held-out egocentric human cases sorted by RoboForcing error (hover any case)') + '</text>';

      // GT dotted curve
      if (show.gt) {
        var pts = COSMOS30.map(function (d, i) { return sx(i).toFixed(1) + ',' + sy(d.gt).toFixed(1); }).join(' ');
        g += '<polyline points="' + pts + '" fill="none" stroke="#555" stroke-width="1.8" stroke-dasharray="3 3"/>';
      }
      // Points & invisible hover columns
      COSMOS30.forEach(function (d, i) {
        var x = sx(i);
        if (show.sup) g += '<circle cx="' + x.toFixed(1) + '" cy="' + sy(d.sup).toFixed(1) + '" r="4.5" fill="#E11D48" opacity="0.9"/>';
        if (show.nano) g += '<circle cx="' + x.toFixed(1) + '" cy="' + sy(d.nano).toFixed(1) + '" r="4.5" fill="#F59E0B" opacity="0.9"/>';
        if (show.rf) g += '<circle cx="' + x.toFixed(1) + '" cy="' + sy(d.rf).toFixed(1) + '" r="5.2" fill="#1D4ED8" stroke="#fff" stroke-width="1.2"/>';
        g += '<rect class="rf-colhit rf-xhair" data-i="' + i + '" x="' + (x - CW / 60).toFixed(1) + '" y="' + PT + '" width="' + (CW / 30).toFixed(1) + '" height="' + CH + '" fill="transparent"/>';
      });
      g += '<line data-k="guide" x1="0" y1="' + PT + '" x2="0" y2="' + (H - PB) + '" stroke="#1D4ED8" stroke-width="1.2" stroke-dasharray="3 3" opacity="0"/>';
      svg.innerHTML = g;

      var guide = svg.querySelector('[data-k="guide"]');
      Array.prototype.forEach.call(svg.querySelectorAll('.rf-colhit'), function (r) {
        r.addEventListener('mouseenter', function () {
          var i = +r.getAttribute('data-i'), d = COSMOS30[i], x = sx(i);
          guide.setAttribute('x1', x); guide.setAttribute('x2', x); guide.setAttribute('opacity', '1');
          tip.hidden = false;
          tip.innerHTML = '<b>' + (zh ? '样本 #' : 'Case #') + (i + 1) + ' / 30</b><br>' +
            '<span class="t-rf">● RoboForcing: <b>' + d.rf.toFixed(3) + '</b></span><br>' +
            '<span class="t-nano">● Cosmos3 Nano: ' + d.nano.toFixed(3) + '</span><br>' +
            '<span class="t-sup">● Cosmos3 Super: ' + d.sup.toFixed(3) + '</span><br>' +
            '<span class="t-gt">⋯ GT WiLoR: ' + d.gt.toFixed(3) + '</span>';
          tip.style.left = Math.min(72, Math.max(4, (x / W) * 100 + (i > 18 ? -26 : 3))) + '%';
        });
      });
      svg.addEventListener('mouseleave', function () {
        guide.setAttribute('opacity', '0');
        tip.hidden = true;
      });
    }

    Array.prototype.forEach.call(host.querySelectorAll('[data-m]'), function (b) {
      b.onclick = function () {
        var m = b.getAttribute('data-m');
        show[m] = !show[m];
        b.classList.toggle('on', show[m]);
        draw();
      };
    });
    window.addEventListener('rf-lang-change', draw);
    draw();
  };

  // === 3. Interactive Distillation Progress Dual Line Chart ===
  window.RFCharts.mountProgress = function (host) {
    var ALL = PROG_CD.concat(PROG_DMD);
    var W = 980, H = 310;

    host.innerHTML =
      '<div class="rf-svgwrap"><svg viewBox="0 0 ' + W + ' ' + H + '" class="rf-svg"></svg><div class="rf-tip" hidden></div></div>';
    var svg = host.querySelector('svg');
    var tip = host.querySelector('.rf-tip');

    function draw() {
      var zh = isZh();
      var out = '';
      // Two side-by-side panels: Left (PSNR gain over Causal-TF), Right (Hand keypoint error)
      var panels = [
        { ox: 64, w: 390, title: zh ? '全帧 PSNR 相对 Causal-TF 增益 (dB) ↑' : 'Median PSNR Gain over Causal-TF (dB) ↑', key: 'psnr', yMin: -0.4, yMax: 1.4, ticks: [0.0, 0.5, 1.0], bi: 1.24, tf: 0.0, fmt: function (v) { return (v >= 0 ? '+' : '') + v.toFixed(2) + ' dB'; } },
        { ox: 556, w: 390, title: zh ? '人手关键点误差（30 样本）↓' : 'Hand Keypoint Error (30 Human Cases) ↓', key: 'kpt', yMin: 0.073, yMax: 0.091, ticks: [0.075, 0.080, 0.085], bi: 0.0773, tf: 0.0856, fmt: function (v) { return v.toFixed(4); } }
      ];
      var PT = 46, PB = 58, CH = H - PT - PB;

      panels.forEach(function (P, pi) {
        function px(idx) { return P.ox + (idx / (ALL.length - 1)) * P.w; }
        function py(v) { return PT + (1 - (v - P.yMin) / (P.yMax - P.yMin)) * CH; }

        out += '<text x="' + (P.ox + P.w / 2) + '" y="24" text-anchor="middle" font-size="14" font-weight="700" fill="#33383D">' + P.title + '</text>';
        // Axes
        out += '<line x1="' + P.ox + '" y1="' + PT + '" x2="' + P.ox + '" y2="' + (H - PB) + '" stroke="#33383D" stroke-width="1.3"/>';
        out += '<line x1="' + P.ox + '" y1="' + (H - PB) + '" x2="' + (P.ox + P.w) + '" y2="' + (H - PB) + '" stroke="#33383D" stroke-width="1.3"/>';
        P.ticks.forEach(function (tk) {
          var y = py(tk);
          out += '<line x1="' + P.ox + '" y1="' + y + '" x2="' + (P.ox + P.w) + '" y2="' + y + '" stroke="#EEF1F4" stroke-width="1"/>';
          out += '<text x="' + (P.ox - 8) + '" y="' + (y + 4) + '" text-anchor="end" font-size="11.5" fill="#7D848A">' + (pi === 0 ? tk.toFixed(1) : tk.toFixed(3)) + '</text>';
        });
        // Ref lines: Bi-SFT (blue-slate dashed) & Causal-TF (gray dashed)
        out += '<line x1="' + P.ox + '" y1="' + py(P.bi) + '" x2="' + (P.ox + P.w) + '" y2="' + py(P.bi) + '" stroke="#0D9488" stroke-width="1.6" stroke-dasharray="6 4"/>';
        out += '<text x="' + (P.ox + P.w) + '" y="' + (py(P.bi) - 5) + '" text-anchor="end" font-size="11" font-weight="700" fill="#0D9488">Bi-SFT</text>';
        out += '<line x1="' + P.ox + '" y1="' + py(P.tf) + '" x2="' + (P.ox + P.w) + '" y2="' + py(P.tf) + '" stroke="#8F969C" stroke-width="1.6" stroke-dasharray="5 4"/>';
        out += '<text x="' + (P.ox + P.w) + '" y="' + (py(P.tf) - 5) + '" text-anchor="end" font-size="11" font-weight="600" fill="#7D848A">Causal-TF</text>';

        // Divider between CD and DMD
        var xDiv = (px(3) + px(4)) / 2;
        out += '<line x1="' + xDiv + '" y1="' + PT + '" x2="' + xDiv + '" y2="' + (H - PB) + '" stroke="#C7CDD2" stroke-width="1.3" stroke-dasharray="3 3"/>';

        // Lines
        var cdPts = PROG_CD.map(function (d, i) { return px(i).toFixed(1) + ',' + py(d[P.key]).toFixed(1); }).join(' ');
        var dmdPts = PROG_DMD.map(function (d, i) { return px(i + 4).toFixed(1) + ',' + py(d[P.key]).toFixed(1); }).join(' ');
        out += '<polyline points="' + cdPts + '" fill="none" stroke="#D97706" stroke-width="2.4"/>';
        out += '<polyline points="' + dmdPts + '" fill="none" stroke="#1D4ED8" stroke-width="2.6"/>';

        // Markers + X labels
        ALL.forEach(function (d, idx) {
          var isCD = idx < 4;
          var x = px(idx), y = py(d[P.key]);
          var col = isCD ? '#D97706' : '#1D4ED8';
          var isFinal = idx === ALL.length - 1;
          out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (isFinal ? 6.2 : 4.6) + '" fill="' + col + '" stroke="#fff" stroke-width="1.4"/>';
          out += '<text x="' + x.toFixed(1) + '" y="' + (H - PB + 16) + '" text-anchor="end" font-size="10.5" fill="#7D848A" transform="rotate(-40 ' + x.toFixed(1) + ' ' + (H - PB + 16) + ')">' + d.step.replace('CD-', '').replace('DMD-', '') + '</text>';
          out += '<circle class="rf-pthit rf-ptr" data-idx="' + idx + '" data-p="' + pi + '" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13" fill="transparent"/>';
        });
      });

      // Legend footer
      out += '<circle cx="300" cy="296" r="5" fill="#D97706"/><text x="312" y="300" font-size="12" fill="#474D53">' + (zh ? 'Causal-CD 存盘步数' : 'Causal-CD checkpoints (steps)') + '</text>';
      out += '<circle cx="530" cy="296" r="5" fill="#1D4ED8"/><text x="542" y="300" font-size="12" fill="#474D53">' + (zh ? 'RoboForcing DMD 迭代步数（悬停圆点看精确值）' : 'RoboForcing DMD iterations (hover points)') + '</text>';

      svg.innerHTML = out;
      Array.prototype.forEach.call(svg.querySelectorAll('.rf-pthit'), function (c) {
        c.addEventListener('mouseenter', function () {
          var idx = +c.getAttribute('data-idx'), d = ALL[idx];
          tip.hidden = false;
          tip.innerHTML = '<b>' + d.step + '</b><br>' +
            (zh ? 'PSNR 增益：' : 'PSNR gain: ') + '<b>' + (d.psnr >= 0 ? '+' : '') + d.psnr.toFixed(2) + ' dB</b><br>' +
            (zh ? '手部关键点误差：' : 'Hand keypoint error: ') + '<b>' + d.kpt.toFixed(4) + '</b>';
          var cx = +c.getAttribute('cx');
          tip.style.left = Math.min(76, Math.max(4, (cx / W) * 100 + (cx > W * 0.7 ? -22 : 2))) + '%';
        });
      });
      svg.addEventListener('mouseleave', function () { tip.hidden = true; });
    }

    window.addEventListener('rf-lang-change', draw);
    draw();
  };
})();

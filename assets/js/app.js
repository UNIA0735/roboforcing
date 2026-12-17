/* RoboForcing Project Page Interactive Controller — Precision Robotics Lab Edition
   Strict-CSP compliant (zero inline styles/scripts). */
(function () {
  'use strict';

  var lang = document.documentElement.dataset.lang || 'en';

  /* ===== 1. Bilingual Toggle (EN / ZH) ===== */
  function setLang(l, save) {
    lang = l === 'zh' ? 'zh' : 'en';
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    Array.prototype.forEach.call(document.querySelectorAll('#langsw button'), function (b) {
      b.classList.toggle('on', b.getAttribute('data-lang') === lang);
    });
    if (save) {
      try { localStorage.setItem('rf-lang', lang); } catch (e) {}
    }
    window.dispatchEvent(new CustomEvent('rf-lang-change', { detail: { lang: lang } }));
  }
  Array.prototype.forEach.call(document.querySelectorAll('#langsw button'), function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang'), true); });
  });
  setLang(lang, false);

  /* ===== 2. Scroll Reveal & Spec Count-Up ===== */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var pre = el.getAttribute('data-prefix') || '';
    var suf = el.getAttribute('data-suffix') || '';
    var fmt = el.getAttribute('data-fmt') === 'comma';
    var t0 = performance.now(), dur = 1100;
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var v = to * (1 - Math.pow(1 - k, 3));
      var s = dec > 0 ? v.toFixed(dec) : String(Math.round(v));
      if (fmt) s = Number(s).toLocaleString();
      el.textContent = pre + s + suf;
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      Array.prototype.forEach.call(e.target.querySelectorAll('[data-count]'), countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.10 });
  Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) { io.observe(el); });

  /* ===== 3. Interactive Blueprint Schematic Stage (arch / distill / mask / data) ===== */
  var FIG_CAPS = {
    arch: {
      en: 'Blueprint architecture of the 30B-A3B MoE world model. Switch embodiments above to observe how 42D keypoint slot masks, 2D Gaussian heatmaps, per-view PRoPE, and dynamic top-8 of 128 MoE routing adapt live.',
      zh: '30B-A3B MoE 世界模型蓝图架构。切换上方具身按钮，实时观察 42D 关键点槽位掩码、2D 高斯热图、逐视角 PRoPE 与 128 选 8 稀疏专家路由。'
    },
    distill: {
      en: 'Three-stage post-training pipeline. Click any stage card to inspect compute budget, forward counts, PSNR, and keypoint error; the right schematic animates self-rollout score matching (s_real − s_fake).',
      zh: '三阶段后训练流程。点击左侧阶段卡片查看算力、前向次数与评测指标；右侧实时动画展示自回放双向评分匹配梯度（s_real − s_fake）。'
    },
    mask: {
      en: 'Interactive dual-copy block-causal attention mask. Hover or click any query row, or scrub the chunk slider, to inspect the exact clean-history receptive field with zero future leakage.',
      zh: '交互式双副本块因果注意力掩码。悬停、点击任意行或拖动滑条，查看每个噪声块的严格历史干净感受野。'
    },
    data: {
      en: 'Multi-embodiment training corpus (7,227 hours · 6.18M clips across 12 source groups). Filter by camera setup and compare Head-only (416×240) against Three-view mosaic (416×368) canvases.',
      zh: '多具身训练语料（7,227 小时 · 618 万段 · 12 个来源组）。支持按相机视角筛选，并切换单视角（416×240）与三视角拼接（416×368）画布。'
    }
  };
  var figBox = document.getElementById('figbox');
  var figCap = document.getElementById('figcap');
  var figTabs = document.querySelectorAll('[data-fig-tab]');
  var figInst = {}, curFig = 'arch', figVis = false;

  function syncFigs() {
    Object.keys(figInst).forEach(function (k) {
      if (k === curFig && figVis) figInst[k].ctl.play();
      else figInst[k].ctl.pause();
    });
  }
  function updateFigCap() {
    var c = FIG_CAPS[curFig];
    if (figCap && c) figCap.textContent = c[lang] || c.en;
  }
  function showFig(key) {
    curFig = key;
    Array.prototype.forEach.call(figTabs, function (b) {
      b.classList.toggle('on', b.getAttribute('data-fig-tab') === key);
    });
    if (!figInst[key] && window.RFFig && window.RFFig[key]) {
      var host = document.createElement('div');
      host.className = 'anim';
      figBox.appendChild(host);
      figInst[key] = { host: host, ctl: window.RFFig[key](host) };
    }
    Object.keys(figInst).forEach(function (k) { figInst[k].host.hidden = k !== key; });
    updateFigCap();
    syncFigs();
  }
  Array.prototype.forEach.call(figTabs, function (b) {
    b.addEventListener('click', function () { showFig(b.getAttribute('data-fig-tab')); });
  });
  if (figBox) {
    new IntersectionObserver(function (es) { figVis = es[0].isIntersecting; syncFigs(); }, { threshold: 0.05 }).observe(figBox);
    showFig('arch');
  }
  window.addEventListener('rf-lang-change', updateFigCap);

  /* ===== 4. Original 4-Step Chunk Denoising Stepper & Curved Causal Attention Arcs ===== */
  (function () {
    var deck = document.getElementById('denoise-deck');
    if (!deck) return;
    var stepEls = deck.querySelectorAll('.dd-step');
    var arcSvg = document.getElementById('dd-arcs');
    var arcReadout = document.getElementById('dd-arc-readout');
    var rfBar = document.getElementById('dd-rf-bar');
    var tfBar = document.getElementById('dd-tf-bar');
    var rfTxt = document.getElementById('dd-rf-txt');
    var tfTxt = document.getElementById('dd-tf-txt');
    var raceFoot = document.getElementById('dd-race-foot');
    var toggleBtn = document.getElementById('dd-toggle');
    var nextBtn = document.getElementById('dd-next');

    var SIGMAS = [1.0, 0.9, 0.75, 0.5, 0.0];
    var activeChunk = 6; // z1..z20
    var activeStep = 0;  // 0..4 (4 denoise steps + KV commit)
    var paused = false, vis = false;

    // Render procedural noise-to-sharp robot gripper silhouette on each mini canvas
    function paintMiniCanvas(cv, sigma, seedOffset) {
      var w = cv.width, h = cv.height, ctx = cv.getContext('2d');
      ctx.fillStyle = '#0F141A';
      ctx.fillRect(0, 0, w, h);
      // Clean scene signal: table surface + target block + dual-finger gripper + 3 keypoints
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, h * 0.58, w, h * 0.42);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(w * 0.42, h * 0.54, w * 0.16, h * 0.20);
      // Robotic gripper arms
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.18); ctx.lineTo(w * 0.36, h * 0.42); ctx.lineTo(w * 0.39, h * 0.58);
      ctx.moveTo(w * 0.84, h * 0.18); ctx.lineTo(w * 0.64, h * 0.42); ctx.lineTo(w * 0.61, h * 0.58);
      ctx.stroke();
      // Keypoint dots (cyan + rose)
      ctx.fillStyle = '#06B6D4'; ctx.beginPath(); ctx.arc(w * 0.37, h * 0.45, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F43F5E'; ctx.beginPath(); ctx.arc(w * 0.63, h * 0.45, 3.2, 0, Math.PI * 2); ctx.fill();

      if (sigma > 0) {
        var img = ctx.getImageData(0, 0, w, h), d = img.data;
        var s = (1337 + seedOffset * 97) | 0;
        var amp = sigma * 185;
        for (var i = 0; i < d.length; i += 4) {
          s = (s * 1664525 + 1013904223) | 0;
          var n1 = ((s >>> 16) & 255) - 128;
          s = (s * 1664525 + 1013904223) | 0;
          var n2 = ((s >>> 16) & 255) - 128;
          var g = (n1 + n2) * 0.5 * (amp / 128);
          d[i] = Math.max(0, Math.min(255, d[i] * (1 - sigma * 0.78) + 90 * sigma + g));
          d[i + 1] = Math.max(0, Math.min(255, d[i + 1] * (1 - sigma * 0.78) + 96 * sigma + g));
          d[i + 2] = Math.max(0, Math.min(255, d[i + 2] * (1 - sigma * 0.78) + 108 * sigma + g));
        }
        ctx.putImageData(img, 0, 0);
      }
    }

    Array.prototype.forEach.call(stepEls, function (el, i) {
      paintMiniCanvas(el.querySelector('canvas'), SIGMAS[i], i + 1);
      el.addEventListener('click', function () {
        paused = true;
        if (toggleBtn) toggleBtn.innerHTML = '<span lang="en">Play</span><span lang="zh">播放</span>';
        activeStep = i;
        renderState();
      });
    });

    // Build curved SVG causal attention arcs across chunks z0..z20
    var N_CH = 21;
    function renderArcs() {
      var W = 1080, H = 132, padX = 28, stepX = (W - 2 * padX) / (N_CH - 1);
      var baseY = 92;
      var out = '';
      // Draw curved causal Bezier arcs from every prior clean chunk j < activeChunk into activeChunk
      var tx = padX + activeChunk * stepX;
      for (var j = 0; j < activeChunk; j++) {
        var fx = padX + j * stepX;
        var span = activeChunk - j;
        var archH = Math.min(76, 16 + span * 3.4);
        var mx = (fx + tx) / 2;
        var isAnchor = j === 0;
        var col = isAnchor ? '#0D9488' : '#3B82F6';
        var op = isAnchor ? 0.9 : (0.18 + 0.55 * (j / Math.max(1, activeChunk)));
        var sw = isAnchor ? 2.2 : 1.5;
        out += '<path d="M ' + fx.toFixed(1) + ' ' + (baseY - 12) + ' Q ' + mx.toFixed(1) + ' ' + (baseY - 12 - archH).toFixed(1) + ' ' + tx.toFixed(1) + ' ' + (baseY - 12) + '" fill="none" stroke="' + col + '" stroke-width="' + sw + '" opacity="' + op.toFixed(2) + '"/>';
      }
      // Draw chunk nodes z0..z20
      for (var i = 0; i < N_CH; i++) {
        var cx = padX + i * stepX;
        var fill = '#E2E8F0', stroke = '#CBD5E1', tcol = '#64748B';
        if (i === 0) { fill = '#0D9488'; stroke = '#0F766E'; tcol = '#FFFFFF'; }
        else if (i < activeChunk) { fill = '#DBEAFE'; stroke = '#3B82F6'; tcol = '#1E40AF'; }
        else if (i === activeChunk) { fill = activeStep === 4 ? '#0D9488' : '#1D4ED8'; stroke = '#11161C'; tcol = '#FFFFFF'; }
        out += '<g class="dd-node rf-ptr" data-ci="' + i + '">' +
          '<rect x="' + (cx - 19).toFixed(1) + '" y="' + (baseY - 12) + '" width="38" height="26" rx="5" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (i === activeChunk ? 2.2 : 1.2) + '"/>' +
          '<text x="' + cx.toFixed(1) + '" y="' + (baseY + 5) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="' + tcol + '">z' + i + '</text>' +
        '</g>';
      }
      out += '<text x="28" y="126" font-size="11" font-weight="700" fill="#0F766E">z0 = Anchor (σ=0)</text>';
      out += '<text x="1052" y="126" text-anchor="end" font-size="11" font-weight="600" fill="#64748B">' +
        (lang === 'zh' ? '点击任意块 z1…z20 查看因果注意力弧线' : 'Click any chunk z1…z20 to inspect causal KV fan-in') + '</text>';
      arcSvg.innerHTML = out;

      Array.prototype.forEach.call(arcSvg.querySelectorAll('.dd-node'), function (g) {
        g.addEventListener('click', function () {
          var ci = +g.getAttribute('data-ci');
          if (ci >= 1) { activeChunk = ci; activeStep = 0; renderState(); }
        });
      });
    }

    function renderState() {
      Array.prototype.forEach.call(stepEls, function (el, i) {
        el.classList.toggle('active', i === activeStep);
      });
      var rfFwds = 1 + (activeChunk - 1) * 5 + (activeStep + 1);
      var tfFwds = 1 + (activeChunk - 1) * 81 + Math.round(((activeStep + 1) / 5) * 81);
      rfBar.style.width = Math.min(100, (rfFwds / 1621) * 100 * 5.2).toFixed(1) + '%';
      tfBar.style.width = Math.min(100, (tfFwds / 1621) * 100).toFixed(1) + '%';
      rfTxt.textContent = rfFwds + ' / 101';
      tfTxt.textContent = tfFwds + ' / 1,621';
      var frames = 1 + activeChunk * 4;
      raceFoot.innerHTML =
        '<span lang="en">Chunk z' + activeChunk + ' (' + frames + '/81 frames) · 16× fewer DiT block forwards than 40-step Causal-TF</span>' +
        '<span lang="zh">当前块 z' + activeChunk + '（已生成 ' + frames + '/81 帧）· 块前向次数仅为 40 步教师的 1/16</span>';
      arcReadout.innerHTML =
        '<span lang="en">Active chunk <b>z' + activeChunk + '</b> reads clean KV cache from <b>z0..z' + (activeChunk - 1) + '</b> (' + activeChunk + ' causal arcs)</span>' +
        '<span lang="zh">当前块 <b>z' + activeChunk + '</b> 读取 <b>z0..z' + (activeChunk - 1) + '</b> 的干净 KV 缓存（' + activeChunk + ' 条因果弧）</span>';
      renderArcs();
    }

    function advance() {
      activeStep++;
      if (activeStep > 4) {
        activeStep = 0;
        activeChunk = activeChunk >= 20 ? 1 : activeChunk + 1;
      }
      renderState();
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        paused = !paused;
        toggleBtn.innerHTML = paused
          ? '<span lang="en">Play</span><span lang="zh">播放</span>'
          : '<span lang="en">Pause</span><span lang="zh">暂停</span>';
      });
    }
    if (nextBtn) nextBtn.addEventListener('click', advance);

    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(deck);
    setInterval(function () { if (vis && !paused && !document.hidden) advance(); }, 650);
    window.addEventListener('rf-lang-change', renderState);
    renderState();
  })();

  /* ===== 5. Dark Obsidian Robotics Teleoperation Console (EEF Radar + Mechanical Gripper SVG) ===== */
  (function () {
    var box = document.getElementById('console');
    var v = document.getElementById('con-vid');
    var scrub = document.getElementById('con-scrub');
    var cmdGrid = document.getElementById('con-cmds');
    var radarSvg = document.getElementById('con-radar');
    var gripSvg = document.getElementById('con-gripper');
    if (!box || !v) return;

    var STREAMS = {
      g1: {
        src: 'assets/videos/streaming.mp4',
        poster: 'assets/videos/streaming_poster.webp',
        segs: [
          { t0: 0.000, t1: 0.875,  c: '1–5',   en: 'Idle (Hold)',        zh: '保持初始态', x:  0.000, y:  0.000, z: 0.000, grip: 100, lat: '0.52s' },
          { t0: 0.875, t1: 1.875,  c: '6–11',  en: 'Move Right 3 cm',    zh: '右移 3 cm',  x:  0.030, y:  0.000, z: 0.000, grip: 100, lat: '0.54s' },
          { t0: 1.875, t1: 3.542,  c: '12–21', en: 'Move Down 3 cm',     zh: '下移 3 cm',  x:  0.030, y:  0.030, z: 0.000, grip: 100, lat: '0.55s' },
          { t0: 3.542, t1: 4.875,  c: '22–29', en: 'Close Gripper',      zh: '夹爪闭合',   x:  0.030, y:  0.030, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 4.875, t1: 5.875,  c: '30–35', en: 'Move Up 3 cm',       zh: '上移 3 cm',  x:  0.030, y:  0.000, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 5.875, t1: 7.875,  c: '36–47', en: 'Move Left 6 cm',     zh: '左移 6 cm',  x: -0.030, y:  0.000, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 7.875, t1: 9.875,  c: '48–59', en: 'Move Forward 3 cm',  zh: '前移 3 cm',  x: -0.030, y:  0.000, z: 0.030, grip:  30, lat: '0.55s' },
          { t0: 9.875, t1: 10.875, c: '60–65', en: 'Open Gripper',       zh: '夹爪张开',   x: -0.030, y:  0.000, z: 0.030, grip: 100, lat: '0.55s' },
          { t0: 10.875,t1: 15.042, c: '66–90', en: 'Drag Flange Point',  zh: '拖动法兰点', x:  0.047, y:  0.036, z: 0.030, grip: 100, lat: '0.55s' }
        ]
      },
      a2: {
        src: 'assets/videos/humanoid.mp4',
        poster: 'assets/videos/humanoid_poster.webp',
        segs: [
          { t0: 0.000, t1: 0.875,  c: '1–5',   en: 'Idle (Hold)',        zh: '保持初始态', x:  0.000, y:  0.000, z: 0.000, grip: 100, lat: '0.51s' },
          { t0: 0.875, t1: 1.875,  c: '6–11',  en: 'Move Right 3 cm',    zh: '右移 3 cm',  x:  0.030, y:  0.000, z: 0.000, grip: 100, lat: '0.54s' },
          { t0: 1.875, t1: 3.542,  c: '12–21', en: 'Move Down 3 cm',     zh: '下移 3 cm',  x:  0.030, y:  0.030, z: 0.000, grip: 100, lat: '0.55s' },
          { t0: 3.542, t1: 4.875,  c: '22–29', en: 'Close Gripper',      zh: '夹爪闭合',   x:  0.030, y:  0.030, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 4.875, t1: 5.875,  c: '30–35', en: 'Move Up 3 cm',       zh: '上移 3 cm',  x:  0.030, y:  0.000, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 5.875, t1: 7.875,  c: '36–47', en: 'Move Left 6 cm',     zh: '左移 6 cm',  x: -0.030, y:  0.000, z: 0.000, grip:  30, lat: '0.55s' },
          { t0: 7.875, t1: 9.875,  c: '48–59', en: 'Move Forward 3 cm',  zh: '前移 3 cm',  x: -0.030, y:  0.000, z: 0.030, grip:  30, lat: '0.55s' },
          { t0: 9.875, t1: 10.875, c: '60–65', en: 'Open Gripper',       zh: '夹爪张开',   x: -0.030, y:  0.000, z: 0.030, grip: 100, lat: '0.55s' },
          { t0: 10.875,t1: 15.042, c: '66–90', en: 'Drag Flange Point',  zh: '拖动法兰点', x:  0.058, y:  0.055, z: 0.030, grip: 100, lat: '0.54s' }
        ]
      }
    };

    var curKey = 'g1', curIdx = -1, vis = false;
    var elCmd = document.getElementById('con-cmd');
    var elMeta = document.getElementById('con-meta');
    var elEef = document.getElementById('con-eef-val');
    var elGrip = document.getElementById('con-grip-val');

    function segs() { return STREAMS[curKey].segs; }

    function mapX(vx) { return 112 + (vx / 0.068) * 86; }
    function mapY(vy) { return 70 + (vy / 0.068) * 52; }

    function drawRadar(idx) {
      var data = segs(), d = data[idx];
      var out = '<rect width="264" height="148" rx="6" fill="#0B1016"/>';
      // Crosshair grid
      out += '<line x1="20" y1="70" x2="212" y2="70" stroke="#1E293B" stroke-width="1"/>';
      out += '<line x1="112" y1="12" x2="112" y2="132" stroke="#1E293B" stroke-width="1"/>';
      out += '<circle cx="112" cy="70" r="38" fill="none" stroke="#1E293B" stroke-width="1" stroke-dasharray="3 3"/>';
      // Full path dim
      var allPts = data.map(function (p) { return mapX(p.x).toFixed(1) + ',' + mapY(p.y).toFixed(1); }).join(' ');
      out += '<polyline points="' + allPts + '" fill="none" stroke="#334155" stroke-width="1.6" stroke-dasharray="4 3"/>';
      // Completed path bright cobalt/teal
      var donePts = data.slice(0, idx + 1).map(function (p) { return mapX(p.x).toFixed(1) + ',' + mapY(p.y).toFixed(1); }).join(' ');
      out += '<polyline points="' + donePts + '" fill="none" stroke="#38BDF8" stroke-width="2.6"/>';
      // Current EEF reticle
      var cx = mapX(d.x), cy = mapY(d.y);
      out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="11" fill="#38BDF8" opacity="0.22"/>';
      out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="4.5" fill="#34D399" stroke="#fff" stroke-width="1.5"/>';
      // Z-depth vertical bar on right
      out += '<rect x="228" y="18" width="14" height="106" rx="4" fill="#161D26" stroke="#26303D" stroke-width="1"/>';
      var zh = Math.round((d.z / 0.04) * 90);
      out += '<rect x="230" y="' + (122 - zh) + '" width="10" height="' + Math.max(4, zh) + '" rx="3" fill="#F59E0B"/>';
      out += '<text x="235" y="140" text-anchor="middle" font-size="9.5" fill="#94A3B8">ΔZ</text>';
      out += '<text x="16" y="140" font-size="9.5" fill="#64748B">X-Y Plane (cm)</text>';
      radarSvg.innerHTML = out;
    }

    function drawGripper(pct) {
      // Animate two mechanical parallel jaws opening/closing cleanly
      var spread = 8 + (pct / 100) * 28; // half-gap in px
      var cx = 82;
      var lx = cx - spread, rx = cx + spread;
      var col = pct < 60 ? '#F59E0B' : '#34D399';
      var out = '<rect width="164" height="148" rx="6" fill="#0B1016"/>';
      // Wrist mount & actuator body
      out += '<rect x="52" y="16" width="60" height="24" rx="4" fill="#334155" stroke="#475569" stroke-width="1.2"/>';
      out += '<rect x="34" y="40" width="96" height="14" rx="3" fill="#1E293B" stroke="#475569" stroke-width="1.2"/>';
      // Left jaw finger
      out += '<path d="M ' + (lx - 10) + ' 54 L ' + lx + ' 54 L ' + (lx + 3) + ' 114 L ' + (lx - 8) + ' 114 Z" fill="' + col + '" stroke="#0F141A" stroke-width="1.2"/>';
      // Right jaw finger
      out += '<path d="M ' + rx + ' 54 L ' + (rx + 10) + ' 54 L ' + (rx + 8) + ' 114 L ' + (rx - 3) + ' 114 Z" fill="' + col + '" stroke="#0F141A" stroke-width="1.2"/>';
      // Gap measurement line
      out += '<line x1="' + (lx + 3) + '" y1="92" x2="' + (rx - 3) + '" y2="92" stroke="#38BDF8" stroke-width="1.4" stroke-dasharray="3 2"/>';
      out += '<text x="82" y="138" text-anchor="middle" font-size="11" font-weight="700" fill="' + col + '">' + pct + '% ' + (pct < 60 ? 'CLOSED' : 'OPEN') + '</text>';
      gripSvg.innerHTML = out;
    }

    function buildUI() {
      var data = segs();
      scrub.innerHTML = data.map(function (d, i) {
        return '<button type="button" aria-label="cmd ' + (i + 1) + '"><i></i></button>';
      }).join('');
      cmdGrid.innerHTML = data.map(function (d, i) {
        return '<li data-ci="' + i + '"><span class="cn">0' + (i + 1) + ' · ' + d.t0.toFixed(1) + 's</span>' +
          '<span lang="en">' + d.en + '</span><span lang="zh">' + d.zh + '</span></li>';
      }).join('');
      Array.prototype.forEach.call(scrub.children, function (b, i) {
        b.addEventListener('click', function () { v.currentTime = data[i].t0 + 0.02; v.play().catch(function () {}); });
      });
      Array.prototype.forEach.call(cmdGrid.children, function (li, i) {
        li.addEventListener('click', function () { v.currentTime = data[i].t0 + 0.02; v.play().catch(function () {}); });
      });
    }

    function show(i) {
      var data = segs(), d = data[i];
      curIdx = i;
      elCmd.innerHTML = '<span lang="en">' + d.en + '</span><span lang="zh">' + d.zh + '</span>';
      elMeta.textContent = 'CHUNK ' + d.c + '/90 · ' + d.lat;
      var fmt = function (n) { return (n >= 0 ? '+' : '') + n.toFixed(3); };
      elEef.textContent = '(' + fmt(d.x) + ', ' + fmt(d.y) + ', ' + fmt(d.z) + ') m';
      elGrip.textContent = d.grip + '%';
      drawRadar(i);
      drawGripper(d.grip);
      Array.prototype.forEach.call(scrub.children, function (b, j) { b.classList.toggle('done', j < i); });
      Array.prototype.forEach.call(cmdGrid.children, function (li, j) { li.classList.toggle('active', j === i); });
    }

    function load(key) {
      curKey = key; curIdx = -1;
      Array.prototype.forEach.call(document.querySelectorAll('[data-stream]'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-stream') === key);
      });
      v.poster = STREAMS[key].poster;
      v.src = STREAMS[key].src;
      buildUI();
      show(0);
      if (vis) v.play().catch(function () {});
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-stream]'), function (b) {
      b.addEventListener('click', function () { load(b.getAttribute('data-stream')); });
    });

    function tick() {
      if (vis && v.readyState >= 1) {
        var data = segs(), t = v.currentTime, idx = 0;
        while (idx + 1 < data.length && t >= data[idx + 1].t0) idx++;
        if (idx !== curIdx) show(idx);
        var d = data[idx];
        var pct = Math.max(0, Math.min(100, (100 * (t - d.t0)) / (d.t1 - d.t0)));
        scrub.children[idx].firstChild.style.width = pct + '%';
        Array.prototype.forEach.call(scrub.children, function (b, j) {
          if (j !== idx) b.firstChild.style.width = '';
        });
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    new IntersectionObserver(function (es) {
      vis = es[0].isIntersecting;
      if (vis) v.play().catch(function () {});
      else v.pause();
    }, { rootMargin: '80px 0px' }).observe(box);

    load('g1');
  })();

  /* ===== 6. Switchable Spotlight / 2x2 Grid Live Synchronized Comparison Deck ===== */
  (function () {
    var grid = document.getElementById('cmp-grid');
    var spotStrip = document.getElementById('spot-strip');
    if (!grid) return;

    var ITEMS = [
      { id: 'emp_human',     w: 416, h: 240, ar: 'ar-head',  en: 'Egocentric Human · 42D Hand Keypoints', zh: '第一视角人手 · 42D 手部关键点', shortEn: 'Human', shortZh: '人手', meta: '416×240 · 6 clips' },
      { id: 'emp_dualarm',   w: 416, h: 368, ar: 'ar-3view', en: 'Dual-Arm Robot · 3-View Mosaic',        zh: '双臂机器人 · 头部+双腕三视角',  shortEn: 'Dual-Arm (3-View)', shortZh: '双臂三视角', meta: '416×368 · 6 clips' },
      { id: 'emp_singlearm', w: 416, h: 240, ar: 'ar-head',  en: 'Single-Arm Robot · Tabletop & Kitchen', zh: '单臂机器人 · 桌面与厨房操作',   shortEn: 'Single-Arm', shortZh: '单臂', meta: '416×240 · 6 clips' },
      { id: 'emp_humanoid',  w: 416, h: 240, ar: 'ar-head',  en: 'Humanoid · Bimanual Manipulation',      zh: '人形机器人 · 双手协同操作',     shortEn: 'Humanoid', shortZh: '人形', meta: '416×240 · 6 clips' }
    ];

    var RVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
    var tiles = [], queue = [], loading = 0, viewMode = 'grid', spotIdx = 0;

    function pump() {
      while (loading < 4 && queue.length) {
        (function (t) {
          var done = false;
          function fin() { if (!done) { done = true; loading--; pump(); } }
          loading++;
          t.v.addEventListener('canplay', fin, { once: true });
          t.v.addEventListener('error', fin, { once: true });
          t.v.src = t.src;
          if (t.vis) t.v.play().catch(function () {});
        })(queue.shift());
      }
    }

    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var t = e.target._t;
        t.vis = e.isIntersecting;
        if (!t.vis) { t.v.pause(); return; }
        if (!t.queued) { t.queued = true; queue.push(t); pump(); }
        else if (t.v.getAttribute('src')) t.v.play().catch(function () {});
      });
    }, { rootMargin: '120px 0px' });

    function setPos(t, e) {
      var r = t.el.getBoundingClientRect();
      t.pos = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
      var pct = (t.pos * 100) + '%';
      t.bar.style.left = pct;
      t.handle.style.left = pct;
      t.dirty = true;
    }

    ITEMS.forEach(function (it, idx) {
      var fig = document.createElement('figure');
      fig.className = 'cmp-tile';
      fig.setAttribute('data-ti', idx);
      fig.innerHTML =
        '<div class="compare ' + it.ar + '">' +
          '<img src="assets/compare/' + it.id + '.webp" alt="" loading="lazy">' +
          '<canvas width="' + it.w + '" height="' + it.h + '"></canvas>' +
          '<video muted loop playsinline preload="none"></video>' +
          '<div class="bar"></div><div class="handle">||</div>' +
          '<span class="lab l"><span lang="en">RoboForcing (4-step)</span><span lang="zh">RoboForcing（4 步）</span></span>' +
          '<span class="lab r"><span lang="en">Ground Truth</span><span lang="zh">真实视频</span></span>' +
        '</div>' +
        '<figcaption><span><span lang="en">' + it.en + '</span><span lang="zh">' + it.zh + '</span></span>' +
        '<span class="meta">' + it.meta + '</span></figcaption>';
      grid.appendChild(fig);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'rf-pill' + (idx === 0 ? ' on' : '');
      btn.innerHTML = '<span lang="en">' + it.shortEn + '</span><span lang="zh">' + it.shortZh + '</span>';
      btn.addEventListener('click', function () { spotIdx = idx; applyLayout(); });
      spotStrip.appendChild(btn);

      var el = fig.firstElementChild, cv = el.querySelector('canvas');
      var t = {
        fig: fig, el: el, w: it.w, h: it.h,
        src: 'assets/compare/' + it.id + '.mp4',
        v: el.querySelector('video'),
        cx: cv.getContext('2d'),
        bar: el.querySelector('.bar'),
        handle: el.querySelector('.handle'),
        pos: 0.52, vis: false, dirty: false, fresh: false, buf: null, bx: null
      };
      t.v.muted = true;
      if (RVFC) {
        var onFrame = function () { t.fresh = true; t.v.requestVideoFrameCallback(onFrame); };
        t.v.requestVideoFrameCallback(onFrame);
      }
      el._t = t;
      el.addEventListener('pointerdown', function (e) {
        el.setPointerCapture(e.pointerId);
        if (e.pointerType === 'mouse') setPos(t, e);
        if (t.vis && t.v.paused) t.v.play().catch(function () {});
      });
      el.addEventListener('pointermove', function (e) {
        if (el.hasPointerCapture(e.pointerId)) setPos(t, e);
      });
      tiles.push(t);
      tio.observe(el);
    });

    function applyLayout() {
      grid.classList.toggle('spotlight', viewMode === 'spotlight');
      spotStrip.classList.toggle('on', viewMode === 'spotlight');
      tiles.forEach(function (t, i) {
        t.fig.hidden = (viewMode === 'spotlight' && i !== spotIdx);
        if (!t.fig.hidden && t.vis && t.v.getAttribute('src')) t.v.play().catch(function () {});
      });
      Array.prototype.forEach.call(spotStrip.children, function (b, i) {
        b.classList.toggle('on', i === spotIdx);
      });
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-cmp-mode]'), function (b) {
      b.addEventListener('click', function () {
        viewMode = b.getAttribute('data-cmp-mode');
        Array.prototype.forEach.call(document.querySelectorAll('[data-cmp-mode]'), function (x) {
          x.classList.toggle('on', x === b);
        });
        applyLayout();
      });
    });

    function grab(t) {
      if (!t.buf) {
        t.buf = document.createElement('canvas');
        t.buf.width = 2 * t.w; t.buf.height = t.h;
        t.bx = t.buf.getContext('2d');
      }
      t.bx.drawImage(t.v, 0, 0, 2 * t.w, t.h);
      t.fresh = false; t.dirty = true;
    }
    function paint(t) {
      var split = Math.round(t.w * t.pos);
      if (split > 0) t.cx.drawImage(t.buf, 0, 0, split, t.h, 0, 0, split, t.h);
      if (split < t.w) t.cx.drawImage(t.buf, t.w + split, 0, t.w - split, t.h, split, 0, t.w - split, t.h);
      t.el.classList.add('live');
    }
    (function loop() {
      tiles.forEach(function (t) {
        if (!t.vis || t.fig.hidden || t.v.readyState < 2) return;
        if (t.fresh || !t.buf || (!RVFC && !t.v.paused)) grab(t);
        if (t.dirty && t.buf) { paint(t); t.dirty = false; }
      });
      requestAnimationFrame(loop);
    })();
  })();

  /* ===== 7. Results Tabs + Interactive Charts ===== */
  Array.prototype.forEach.call(document.querySelectorAll('[data-res-tab]'), function (b) {
    b.addEventListener('click', function () {
      var k = b.getAttribute('data-res-tab');
      Array.prototype.forEach.call(document.querySelectorAll('[data-res-tab]'), function (x) {
        x.classList.toggle('on', x === b);
      });
      Array.prototype.forEach.call(document.querySelectorAll('[data-res-panel]'), function (p) {
        p.hidden = p.getAttribute('data-res-panel') !== k;
      });
    });
  });

  if (window.RFCharts) {
    var cCos = document.getElementById('chart-cosmos');
    if (cCos) window.RFCharts.mountCosmos(cCos);
    var cProg = document.getElementById('chart-progress');
    if (cProg) window.RFCharts.mountProgress(cProg);
  }

  /* ===== 8. Human vs. Cosmos3 Speed + Case Strip ===== */
  var hv = document.getElementById('human-video');
  if (hv) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-speed]'), function (b) {
      b.addEventListener('click', function () {
        hv.playbackRate = parseFloat(b.getAttribute('data-speed'));
        Array.prototype.forEach.call(document.querySelectorAll('[data-speed]'), function (x) {
          x.classList.toggle('on', x === b);
        });
      });
    });
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-cos-case]'), function (b) {
    b.addEventListener('click', function () {
      var cid = b.getAttribute('data-cos-case');
      Array.prototype.forEach.call(document.querySelectorAll('[data-cos-case]'), function (x) {
        x.classList.toggle('on', x === b);
      });
      ['gt', 'nano', 'super', 'dmd'].forEach(function (k) {
        var img = document.getElementById('c-' + k);
        if (img) img.src = 'assets/cosmos/' + cid + '-' + k + '.webp';
      });
    });
  });

  /* ===== 9. Frame-80 5-Stage Strip + Interactive Swipe ===== */
  (function () {
    var curGrp = 'human', curBase = 'gt';
    var qIds = ['gt', 'bi', 'tf', 'cd', 'dmd'];
    var stage = document.getElementById('swipe-stage');
    var leftImg = document.getElementById('swipe-left-img');
    var rightImg = document.getElementById('swipe-right-img');
    var leftTag = document.getElementById('swipe-left-tag');
    var line = document.getElementById('swipe-line');
    var knob = document.getElementById('swipe-knob');
    if (!stage) return;

    var BASE_LBL = {
      gt: { en: 'Ground Truth', zh: '真实视频' },
      tf: { en: 'Causal-TF (40-step)', zh: 'Causal-TF（40 步）' },
      cd: { en: 'Causal-CD (4-step)', zh: 'Causal-CD（4 步）' }
    };

    function refreshQual() {
      qIds.forEach(function (m) {
        var img = document.getElementById('q-' + m);
        if (img) img.src = 'assets/qual/' + curGrp + '-' + m + '.webp';
      });
      leftImg.src = 'assets/qual/' + curGrp + '-' + curBase + '.webp';
      rightImg.src = 'assets/qual/' + curGrp + '-dmd.webp';
      leftTag.innerHTML = '<span lang="en">' + BASE_LBL[curBase].en + '</span><span lang="zh">' + BASE_LBL[curBase].zh + '</span>';
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-qual-group]'), function (b) {
      b.addEventListener('click', function () {
        curGrp = b.getAttribute('data-qual-group');
        Array.prototype.forEach.call(document.querySelectorAll('[data-qual-group]'), function (x) {
          x.classList.toggle('on', x === b);
        });
        refreshQual();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-swipe-base]'), function (b) {
      b.addEventListener('click', function () {
        curBase = b.getAttribute('data-swipe-base');
        Array.prototype.forEach.call(document.querySelectorAll('[data-swipe-base]'), function (x) {
          x.classList.toggle('on', x === b);
        });
        refreshQual();
      });
    });

    function moveSwipe(e) {
      var r = stage.getBoundingClientRect();
      var p = Math.max(0.02, Math.min(0.98, (e.clientX - r.left) / r.width));
      var pct = (p * 100) + '%';
      leftImg.style.clipPath = 'inset(0 ' + ((1 - p) * 100) + '% 0 0)';
      line.style.left = pct;
      knob.style.left = pct;
    }
    stage.addEventListener('pointerdown', function (e) { stage.setPointerCapture(e.pointerId); moveSwipe(e); });
    stage.addEventListener('pointermove', function (e) { if (stage.hasPointerCapture(e.pointerId)) moveSwipe(e); });
    refreshQual();
  })();

  /* ===== 10. Lightbox Zoom & BibTeX Copy ===== */
  var lb = document.getElementById('lb'), lbImg = document.getElementById('lbimg');
  if (lb && lbImg) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-zoom]'), function (img) {
      img.addEventListener('click', function () { lbImg.src = img.src; lb.classList.add('on'); });
    });
    lb.addEventListener('click', function () { lb.classList.remove('on'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') lb.classList.remove('on'); });
  }
  var copyBtn = document.getElementById('copy'), bibEl = document.getElementById('bib');
  if (copyBtn && bibEl) {
    copyBtn.addEventListener('click', function () {
      var t = Array.prototype.slice.call(bibEl.childNodes)
        .filter(function (n) { return n !== copyBtn; })
        .map(function (n) { return n.textContent; }).join('').trim();
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      copyBtn.innerHTML = '<span lang="en">Copied</span><span lang="zh">已复制</span>';
      setTimeout(function () { copyBtn.innerHTML = '<span lang="en">Copy</span><span lang="zh">复制</span>'; }, 2000);
    });
  }
})();

/* RoboForcing Project Page Interactive Controller (Strict-CSP compliant, zero inline styles/scripts). */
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

  /* ===== 2. Scroll Reveal & KPI Count-Up ===== */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    var pre = el.getAttribute('data-prefix') || '';
    var suf = el.getAttribute('data-suffix') || '';
    var fmt = el.getAttribute('data-fmt') === 'comma';
    var t0 = performance.now(), dur = 1200;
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
  }, { threshold: 0.12 });
  Array.prototype.forEach.call(document.querySelectorAll('.reveal'), function (el) { io.observe(el); });

  /* ===== 3. Interactive Method Figure Stage (arch / distill / mask / data) ===== */
  var FIG_CAPS = {
    arch: {
      en: 'Interactive 30B-A3B MoE architecture: switch between Human Hands, Dual-Arm Robot, and Humanoid above to inspect the shared 42D keypoint slot mask, per-view PRoPE camera conditioning, and dynamic top-8 of 128 MoE routing.',
      zh: '交互式 30B-A3B 稀疏 MoE 架构：在上方切换人手、双臂机器人与人形具身，实时查看统一 42D 关键点有效槽位掩码、逐视角 PRoPE 相机几何编码，以及 128 选 8 专家路由。'
    },
    distill: {
      en: 'Three-stage distillation flow: click any stage card to inspect compute budget, forward count, PSNR, and keypoint error. Right panel animates self-rollout bidirectional score matching (s_real − s_fake).',
      zh: '三阶段蒸馏流程：点击左侧任意阶段卡片查看算力消耗、前向次数、PSNR 与关键点误差；右侧动画展示自回放轨迹上的双向评分匹配梯度（s_real − s_fake）。'
    },
    mask: {
      en: 'Interactive block-causal attention mask: hover or click any row (or drag the chunk slider) to inspect which clean history frames and own noisy chunk each query attends to with zero future leakage.',
      zh: '交互式块因果注意力掩码：悬停或点击任意查询行（或拖动块滑条），实时查看每个噪声块仅关注历史干净 KV 缓存与自身噪声块，严格隔离未来帧。'
    },
    data: {
      en: 'Multi-embodiment training corpus (7,227 hours · 6.18M clips across 12 source groups). Filter by camera modality and toggle between Head-only (416×240) and Three-view mosaic (416×368) canvases.',
      zh: '多具身训练语料（7,227 小时 · 618 万片段 · 12 个来源组）。可按相机视角筛选柱状图，并切换单视角（416×240）与三视角拼接（416×368）画布结构。'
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
    Object.keys(figInst).forEach(function (k) {
      figInst[k].host.hidden = k !== key;
    });
    updateFigCap();
    syncFigs();
  }
  Array.prototype.forEach.call(figTabs, function (b) {
    b.addEventListener('click', function () { showFig(b.getAttribute('data-fig-tab')); });
  });
  if (figBox) {
    new IntersectionObserver(function (es) {
      figVis = es[0].isIntersecting;
      syncFigs();
    }, { threshold: 0.05 }).observe(figBox);
    showFig('arch');
  }
  window.addEventListener('rf-lang-change', updateFigCap);

  /* ===== 4. Rolling KV Cache Live Strip (Matrix-Game 4.0 style) ===== */
  (function () {
    var row = document.getElementById('kvrow');
    var kvcount = document.getElementById('kvcount');
    var kvToggle = document.getElementById('kv-toggle');
    var kvStepBtn = document.getElementById('kv-step');
    if (!row) return;

    function mkGrp(cls, n) {
      var g = document.createElement('div');
      g.className = 'grp';
      for (var i = 0; i < n; i++) {
        var sq = document.createElement('div');
        sq.className = 'sq ' + cls;
        g.appendChild(sq);
      }
      row.appendChild(g);
      return g;
    }
    var ancGrp = mkGrp('anchor', 1);
    mkGrp('txt', 2);
    var track = document.createElement('div');
    track.className = 'track';
    row.appendChild(track);

    var SLOT = 28, kvItems = [], kvN = 0, kvChunk = 0, kvVis = false, kvPaused = false;
    function place(it) {
      it.el.style.transform = 'translate(' + (it.i * SLOT + 18) + 'px, ' + (it.cur ? -10 : 0) + 'px)';
    }
    function layout() {
      var n = Math.max(5, Math.min(20, Math.floor((track.clientWidth - 18) / SLOT)));
      if (n === kvN) return;
      kvN = n; track.innerHTML = ''; kvItems = [];
      for (var i = 0; i < n; i++) {
        var it = { el: document.createElement('div'), i: i, cur: i === n - 1 };
        it.el.className = 'sq ' + (it.cur ? 'cur' : 'win');
        place(it);
        track.appendChild(it.el);
        kvItems.push(it);
      }
    }
    function updateCount() {
      var fwd = 1 + kvChunk * 5;
      kvcount.innerHTML =
        '<span lang="en">chunk #' + (kvChunk + 1) + ' · ' + (1 + 4 * kvChunk) + ' frames · ' + fwd + ' block fwds</span>' +
        '<span lang="zh">第 ' + (kvChunk + 1) + ' 块 · 已输出 ' + (1 + 4 * kvChunk) + ' 帧 · ' + fwd + ' 次块前向</span>';
    }
    function stepOnce() {
      layout();
      kvChunk = (kvChunk + 1) % 21;
      kvItems.forEach(function (it) {
        it.i--;
        if (it.cur) { it.cur = false; it.el.className = 'sq win'; }
        place(it);
      });
      var old = kvItems.shift();
      old.el.style.opacity = '0';
      setTimeout(function () { old.el.remove(); }, 600);
      var it = { el: document.createElement('div'), i: kvN - 1, cur: true };
      it.el.className = 'sq cur';
      it.el.style.opacity = '0';
      it.el.style.transform = 'translate(' + (it.i * SLOT + 18) + 'px, -36px)';
      track.appendChild(it.el);
      kvItems.push(it);
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { it.el.style.opacity = '1'; place(it); });
      });
      if (kvChunk === 0) {
        ancGrp.firstChild.classList.add('hit');
        setTimeout(function () { ancGrp.firstChild.classList.remove('hit'); }, 650);
      }
      updateCount();
    }
    layout(); updateCount();
    window.addEventListener('resize', function () { kvN = 0; layout(); });
    new IntersectionObserver(function (es) { kvVis = es[0].isIntersecting; }).observe(row);
    setInterval(function () { if (kvVis && !kvPaused && !document.hidden) stepOnce(); }, 1000);

    if (kvToggle) {
      kvToggle.addEventListener('click', function () {
        kvPaused = !kvPaused;
        kvToggle.innerHTML = kvPaused
          ? '<span lang="en">Play</span><span lang="zh">播放</span>'
          : '<span lang="en">Pause</span><span lang="zh">暂停</span>';
      });
    }
    if (kvStepBtn) kvStepBtn.addEventListener('click', stepOnce);
  })();

  /* ===== 5. Live Streaming & Teleoperation Command Sync Panel (.dp) ===== */
  (function () {
    var box = document.getElementById('dp');
    var v = document.getElementById('dpv');
    var segsEl = document.getElementById('dpsegs');
    var listEl = document.getElementById('dplist');
    var col = document.getElementById('dpcol');
    if (!box || !v) return;

    var STREAM_DATA = {
      g1: {
        src: 'assets/videos/streaming.mp4',
        poster: 'assets/videos/streaming_poster.webp',
        segs: [
          { t0: 0.000, t1: 0.875,  c0: 1,  c1: 5,  en: 'Idle (Hold)',        zh: '保持初始姿态', eef: '(+0.000, +0.000, +0.000)', grip: 100, lat: '0.52 s' },
          { t0: 0.875, t1: 1.875,  c0: 6,  c1: 11, en: 'Move Right 3 cm',    zh: '右移 3 cm',    eef: '(+0.030, +0.000, +0.000)', grip: 100, lat: '0.54 s' },
          { t0: 1.875, t1: 3.542,  c0: 12, c1: 21, en: 'Move Down 3 cm',     zh: '下移 3 cm',    eef: '(+0.030, +0.030, +0.000)', grip: 100, lat: '0.55 s' },
          { t0: 3.542, t1: 4.875,  c0: 22, c1: 29, en: 'Close Gripper',      zh: '夹爪闭合',     eef: '(+0.030, +0.030, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 4.875, t1: 5.875,  c0: 30, c1: 35, en: 'Move Up 3 cm',       zh: '上移 3 cm',    eef: '(+0.030, +0.000, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 5.875, t1: 7.875,  c0: 36, c1: 47, en: 'Move Left 6 cm',     zh: '左移 6 cm',    eef: '(-0.030, +0.000, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 7.875, t1: 9.875,  c0: 48, c1: 59, en: 'Move Forward 3 cm',  zh: '前移 3 cm',    eef: '(-0.030, +0.000, +0.030)', grip: 30,  lat: '0.55 s' },
          { t0: 9.875, t1: 10.875, c0: 60, c1: 65, en: 'Open Gripper',       zh: '夹爪张开',     eef: '(-0.030, +0.000, +0.030)', grip: 100, lat: '0.55 s' },
          { t0: 10.875,t1: 15.042, c0: 66, c1: 90, en: 'Drag Flange Point',  zh: '拖动法兰点',   eef: '(+0.047, +0.036, +0.030)', grip: 100, lat: '0.55 s' }
        ]
      },
      a2: {
        src: 'assets/videos/humanoid.mp4',
        poster: 'assets/videos/humanoid_poster.webp',
        segs: [
          { t0: 0.000, t1: 0.875,  c0: 1,  c1: 5,  en: 'Idle (Hold)',        zh: '保持初始姿态', eef: '(+0.000, +0.000, +0.000)', grip: 100, lat: '0.51 s' },
          { t0: 0.875, t1: 1.875,  c0: 6,  c1: 11, en: 'Move Right 3 cm',    zh: '右移 3 cm',    eef: '(+0.030, +0.000, +0.000)', grip: 100, lat: '0.54 s' },
          { t0: 1.875, t1: 3.542,  c0: 12, c1: 21, en: 'Move Down 3 cm',     zh: '下移 3 cm',    eef: '(+0.030, +0.030, +0.000)', grip: 100, lat: '0.55 s' },
          { t0: 3.542, t1: 4.875,  c0: 22, c1: 29, en: 'Close Gripper',      zh: '夹爪闭合',     eef: '(+0.030, +0.030, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 4.875, t1: 5.875,  c0: 30, c1: 35, en: 'Move Up 3 cm',       zh: '上移 3 cm',    eef: '(+0.030, +0.000, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 5.875, t1: 7.875,  c0: 36, c1: 47, en: 'Move Left 6 cm',     zh: '左移 6 cm',    eef: '(-0.030, +0.000, +0.000)', grip: 30,  lat: '0.55 s' },
          { t0: 7.875, t1: 9.875,  c0: 48, c1: 59, en: 'Move Forward 3 cm',  zh: '前移 3 cm',    eef: '(-0.030, +0.000, +0.030)', grip: 30,  lat: '0.55 s' },
          { t0: 9.875, t1: 10.875, c0: 60, c1: 65, en: 'Open Gripper',       zh: '夹爪张开',     eef: '(-0.030, +0.000, +0.030)', grip: 100, lat: '0.55 s' },
          { t0: 10.875,t1: 15.042, c0: 66, c1: 90, en: 'Drag Flange Point',  zh: '拖动法兰点',   eef: '(+0.058, +0.055, +0.030)', grip: 100, lat: '0.54 s' }
        ]
      }
    };

    var curKey = 'g1', curSeg = -1, vis = false;
    var elNo = document.getElementById('dpno');
    var elFr = document.getElementById('dpfr');
    var elChip = document.getElementById('dpchip');
    var elLat = document.getElementById('dplat');
    var elCmd = document.getElementById('dpcmd');
    var elEef = document.getElementById('dpeef');
    var elGripTxt = document.getElementById('dpgriptxt');
    var elGripBar = document.getElementById('dpgripbar');
    var elChunk = document.getElementById('dpchunk');

    function segs() { return STREAM_DATA[curKey].segs; }

    function buildUI() {
      var data = segs();
      segsEl.innerHTML = data.map(function (d, i) {
        return '<button type="button" aria-label="command ' + (i + 1) + '"><i></i></button>';
      }).join('');
      listEl.innerHTML = data.map(function (d, i) {
        return '<li data-si="' + i + '"><span><span lang="en">' + (i + 1) + '. ' + d.en + '</span><span lang="zh">' + (i + 1) + '. ' + d.zh + '</span></span>' +
          '<span class="tm">' + d.t0.toFixed(1) + '–' + d.t1.toFixed(1) + 's</span></li>';
      }).join('');
      Array.prototype.forEach.call(segsEl.children, function (b, i) {
        b.addEventListener('click', function () { v.currentTime = data[i].t0 + 0.02; v.play().catch(function () {}); });
      });
      Array.prototype.forEach.call(listEl.children, function (li, i) {
        li.addEventListener('click', function () { v.currentTime = data[i].t0 + 0.02; v.play().catch(function () {}); });
      });
    }

    function showSeg(i) {
      var data = segs(), d = data[i];
      curSeg = i;
      elNo.textContent = (i + 1) + ' / ' + data.length;
      elFr.innerHTML = '<span lang="en">chunks ' + d.c0 + '–' + d.c1 + ' · ' + d.t0.toFixed(1) + '–' + d.t1.toFixed(1) + ' s</span>' +
        '<span lang="zh">第 ' + d.c0 + '–' + d.c1 + ' 块 · ' + d.t0.toFixed(1) + '–' + d.t1.toFixed(1) + ' 秒</span>';
      elChip.innerHTML = '<span lang="en">' + d.en + '</span><span lang="zh">' + d.zh + '</span>';
      elLat.textContent = d.lat + ' / chunk';
      elCmd.innerHTML = '<span lang="en">' + d.en + '</span><span lang="zh">' + d.zh + '</span>';
      elEef.textContent = d.eef + ' m';
      elGripTxt.textContent = d.grip + '%';
      elGripBar.style.width = d.grip + '%';
      elChunk.textContent = d.c0 + '–' + d.c1 + ' / 90';
      Array.prototype.forEach.call(segsEl.children, function (b, j) { b.classList.toggle('done', j < i); });
      Array.prototype.forEach.call(listEl.children, function (li, j) { li.classList.toggle('active', j === i); });
      col.classList.add('flash');
      setTimeout(function () { col.classList.remove('flash'); }, 550);
    }

    function loadStream(key) {
      curKey = key; curSeg = -1;
      Array.prototype.forEach.call(document.querySelectorAll('[data-stream]'), function (b) {
        b.classList.toggle('on', b.getAttribute('data-stream') === key);
      });
      var S = STREAM_DATA[key];
      v.poster = S.poster;
      v.src = S.src;
      buildUI();
      showSeg(0);
      if (vis) v.play().catch(function () {});
    }

    Array.prototype.forEach.call(document.querySelectorAll('[data-stream]'), function (b) {
      b.addEventListener('click', function () { loadStream(b.getAttribute('data-stream')); });
    });

    function tick() {
      if (vis && v.readyState >= 1) {
        var data = segs(), t = v.currentTime, idx = 0;
        while (idx + 1 < data.length && t >= data[idx + 1].t0) idx++;
        if (idx !== curSeg) showSeg(idx);
        var d = data[idx];
        var pct = Math.max(0, Math.min(100, (100 * (t - d.t0)) / (d.t1 - d.t0)));
        segsEl.children[idx].firstChild.style.width = pct + '%';
        Array.prototype.forEach.call(segsEl.children, function (b, j) {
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

    loadStream('g1');
  })();

  /* ===== 6. 2x2 Live Synchronized Video Drag-to-Compare Grid (Matrix-Game 4.0 .compare) ===== */
  (function () {
    var gal = document.getElementById('gal');
    if (!gal) return;
    var ITEMS = [
      { id: 'emp_human',     w: 416, h: 240, ar: 'ar-head',  en: 'Egocentric Human · 42D Hand Keypoints', zh: '第一视角人手 · 42D 手部关键点', meta: '416×240 · 6 clips' },
      { id: 'emp_dualarm',   w: 416, h: 368, ar: 'ar-3view', en: 'Dual-Arm Robot · 3-View Mosaic',        zh: '双臂机器人 · 头部+双腕三视角',  meta: '416×368 · 6 clips' },
      { id: 'emp_singlearm', w: 416, h: 240, ar: 'ar-head',  en: 'Single-Arm Robot · Tabletop & Kitchen', zh: '单臂机器人 · 桌面与厨房操作',   meta: '416×240 · 6 clips' },
      { id: 'emp_humanoid',  w: 416, h: 240, ar: 'ar-head',  en: 'Humanoid · Bimanual Manipulation',      zh: '人形机器人 · 双手协同操作',     meta: '416×240 · 6 clips' }
    ];
    var RVFC = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;
    var tiles = [], queue = [], loading = 0;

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
      t.knob.style.left = pct;
      t.dirty = true;
    }

    ITEMS.forEach(function (it) {
      var fig = document.createElement('figure');
      fig.className = 'tile';
      fig.innerHTML =
        '<div class="compare ' + it.ar + '">' +
          '<img src="assets/compare/' + it.id + '.webp" alt="" loading="lazy">' +
          '<canvas width="' + it.w + '" height="' + it.h + '"></canvas>' +
          '<video muted loop playsinline preload="none"></video>' +
          '<div class="bar"></div><div class="knob">⇆</div>' +
          '<span class="lab l"><span lang="en">RoboForcing (4-step)</span><span lang="zh">RoboForcing（4 步）</span></span>' +
          '<span class="lab r"><span lang="en">Ground Truth</span><span lang="zh">真实视频</span></span>' +
        '</div>' +
        '<figcaption><span><span lang="en">' + it.en + '</span><span lang="zh">' + it.zh + '</span></span>' +
        '<span class="meta">' + it.meta + '</span></figcaption>';
      gal.appendChild(fig);

      var el = fig.firstElementChild;
      var cv = el.querySelector('canvas');
      var t = {
        el: el, w: it.w, h: it.h,
        src: 'assets/compare/' + it.id + '.mp4',
        v: el.querySelector('video'),
        cx: cv.getContext('2d'),
        bar: el.querySelector('.bar'),
        knob: el.querySelector('.knob'),
        pos: 0.52, vis: false, dirty: false, fresh: false, buf: null, bx: null
      };
      t.v.muted = true;
      t.bar.style.left = '52%';
      t.knob.style.left = '52%';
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

    function grab(t) {
      if (!t.buf) {
        t.buf = document.createElement('canvas');
        t.buf.width = 2 * t.w; t.buf.height = t.h;
        t.bx = t.buf.getContext('2d');
      }
      t.bx.drawImage(t.v, 0, 0, 2 * t.w, t.h);
      t.fresh = false;
      t.dirty = true;
    }
    function paint(t) {
      var split = Math.round(t.w * t.pos);
      if (split > 0) t.cx.drawImage(t.buf, 0, 0, split, t.h, 0, 0, split, t.h);
      if (split < t.w) t.cx.drawImage(t.buf, t.w + split, 0, t.w - split, t.h, split, 0, t.w - split, t.h);
      t.el.classList.add('live');
    }
    (function loop() {
      tiles.forEach(function (t) {
        if (!t.vis || t.v.readyState < 2) return;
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

  /* ===== 8. Human vs. Cosmos3 Video Speed Control ===== */
  var hv = document.getElementById('human-video');
  if (hv) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-speed]'), function (b) {
      b.addEventListener('click', function () {
        var sp = parseFloat(b.getAttribute('data-speed'));
        hv.playbackRate = sp;
        Array.prototype.forEach.call(document.querySelectorAll('[data-speed]'), function (x) {
          x.classList.toggle('on', x === b);
        });
      });
    });
  }

  /* ===== 8b. Cosmos3 Case-by-Case Frame Switcher ===== */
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
    stage.addEventListener('pointerdown', function (e) {
      stage.setPointerCapture(e.pointerId);
      moveSwipe(e);
    });
    stage.addEventListener('pointermove', function (e) {
      if (stage.hasPointerCapture(e.pointerId)) moveSwipe(e);
    });
    refreshQual();
  })();

  /* ===== 10. Lightbox Zoom & BibTeX Copy ===== */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbimg');
  if (lb && lbImg) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-zoom]'), function (img) {
      img.addEventListener('click', function () {
        lbImg.src = img.src;
        lb.classList.add('on');
      });
    });
    lb.addEventListener('click', function () { lb.classList.remove('on'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') lb.classList.remove('on');
    });
  }

  var copyBtn = document.getElementById('copy');
  var bibEl = document.getElementById('bib');
  if (copyBtn && bibEl) {
    copyBtn.addEventListener('click', function () {
      var t = Array.prototype.slice.call(bibEl.childNodes)
        .filter(function (n) { return n !== copyBtn; })
        .map(function (n) { return n.textContent; }).join('').trim();
      if (navigator.clipboard) navigator.clipboard.writeText(t);
      copyBtn.innerHTML = '<span lang="en">Copied</span><span lang="zh">已复制</span>';
      setTimeout(function () {
        copyBtn.innerHTML = '<span lang="en">Copy</span><span lang="zh">复制</span>';
      }, 2000);
    });
  }
})();

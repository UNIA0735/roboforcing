(() => {
  'use strict';

  // 1. Scroll reveal + KPI number count-up
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      entry.target.querySelectorAll('[data-count]').forEach(animateCount);
      io.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  function animateCount(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.dec || '0', 10);
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const start = performance.now();
    const dur = 1100;
    function tick(now) {
      const k = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      const val = (target * eased).toFixed(decimals);
      el.textContent = prefix + val + suffix;
      if (k < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // 2. Hero stage switcher
  const stageTabs = document.querySelectorAll('[data-stage-tab]');
  const stagePanels = document.querySelectorAll('[data-stage-panel]');
  const stageCaption = document.getElementById('stage-caption');
  const stageCaptions = {
    overview: 'Six-panel summary of RoboForcing: 7,227h multi-source data, unified 42-keypoint + PRoPE 30B MoE world model, three-stage causal distillation, streaming generation, and benchmark results.',
    streaming: 'Live streaming demo: RoboForcing generates 4-frame latent chunks sequentially from incoming hand/gripper actions and camera poses using a rolling KV cache.',
    robot: 'Held-out multi-embodiment robot rollouts across four robot families: ground truth (left) paired with 4-step RoboForcing predictions (right).'
  };

  stageTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.stageTab;
      stageTabs.forEach((b) => b.classList.toggle('on', b === btn));
      stagePanels.forEach((p) => {
        const active = p.dataset.stagePanel === id;
        p.classList.toggle('on', active);
        const v = p.querySelector('video');
        if (v) {
          if (active) v.play().catch(() => {});
          else v.pause();
        }
      });
      if (stageCaption && stageCaptions[id]) stageCaption.textContent = stageCaptions[id];
    });
  });

  // 3. Video Demo Theater
  const demoData = {
    robot: {
      src: 'assets/videos/robot.mp4',
      poster: 'assets/videos/robot_poster.webp',
      title: 'Multi-Embodiment Robot Rollouts',
      badge: '4 robot families · 4-step causal',
      note: 'Side-by-side ground truth and 4-step RoboForcing predictions across single-arm, dual-arm, and humanoid robot embodiments on three-view and head-only canvases.'
    },
    human: {
      src: 'assets/videos/human.mp4',
      poster: 'assets/videos/human_poster.webp',
      title: 'Egocentric Human Benchmark vs. Cosmos3',
      badge: '30 held-out cases · WiLoR skeletons',
      note: 'All 30 held-out egocentric human clips comparing Ground Truth, RoboForcing (4 steps), Cosmos3 Nano, and Cosmos3 Super with detected WiLoR hand skeletons overlaid.'
    },
    streaming: {
      src: 'assets/videos/streaming.mp4',
      poster: 'assets/videos/streaming_poster.webp',
      title: 'Interactive Streaming Manipulation',
      badge: 'Chunk-by-chunk KV cache',
      note: 'Online interactive streaming session showing RoboForcing generating each chunk sequentially as new action commands arrive.'
    },
    humanoid: {
      src: 'assets/videos/humanoid.mp4',
      poster: 'assets/videos/humanoid_poster.webp',
      title: 'Humanoid Manipulation Rollout',
      badge: 'Dual-hand control',
      note: 'Interactive humanoid manipulation conditioned on bimanual 2D keypoint heatmaps and relative projective camera geometry (PRoPE).'
    }
  };

  const theaterVideo = document.getElementById('theater-video');
  const theaterTitle = document.getElementById('theater-title');
  const theaterBadge = document.getElementById('theater-badge');
  const theaterNote = document.getElementById('theater-note');
  const demoTabs = document.querySelectorAll('[data-demo]');
  const speedBtns = document.querySelectorAll('[data-speed]');
  let currentSpeed = 1;

  function loadDemo(key, autoplay) {
    const item = demoData[key];
    if (!item || !theaterVideo) return;
    demoTabs.forEach((el) => el.classList.toggle('on', el.dataset.demo === key));
    theaterVideo.poster = item.poster;
    theaterVideo.src = item.src;
    theaterVideo.playbackRate = currentSpeed;
    theaterTitle.textContent = item.title;
    theaterBadge.textContent = item.badge;
    theaterNote.textContent = item.note;
    if (autoplay) {
      theaterVideo.play().catch(() => {});
    }
  }

  demoTabs.forEach((el) => {
    el.addEventListener('click', () => loadDemo(el.dataset.demo, true));
  });
  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSpeed = parseFloat(btn.dataset.speed);
      speedBtns.forEach((b) => b.classList.toggle('on', b === btn));
      if (theaterVideo) theaterVideo.playbackRate = currentSpeed;
    });
  });

  // 4. Interactive Block-Causal Streaming KV-Cache Simulator
  const kvTrack = document.getElementById('kv-track');
  const kvReadout = document.getElementById('kv-readout');
  const kvToggle = document.getElementById('kv-toggle');
  const kvStepBtn = document.getElementById('kv-step');
  const sigmas = ['1.00', '0.90', '0.75', '0.50', 'KV=0'];
  const totalChunks = 12; // display first 12 chunks cleanly, scale count up to 20 chunks
  let simChunk = 1;
  let simStep = 0; // 0..3 denoise, 4 writeback
  let simRunning = true;

  function renderKv() {
    if (!kvTrack) return;
    kvTrack.innerHTML = '';

    const gPrefix = document.createElement('div');
    gPrefix.className = 'kv-group';
    const c0 = document.createElement('div');
    c0.className = 'kv-cell anchor';
    c0.innerHTML = '<span>z<sub>0</sub></span>';
    c0.title = 'Clean first frame (prefilled at sigma = 0)';
    const ct = document.createElement('div');
    ct.className = 'kv-cell anchor';
    ct.textContent = 'TXT';
    ct.title = 'Text prompt tokens';
    gPrefix.appendChild(c0);
    gPrefix.appendChild(ct);
    kvTrack.appendChild(gPrefix);

    const gStream = document.createElement('div');
    gStream.className = 'kv-group';
    for (let m = 1; m <= totalChunks; m++) {
      const cell = document.createElement('div');
      if (m < simChunk) {
        cell.className = 'kv-cell cached';
        cell.innerHTML = `<span>z<sub>${m}</sub></span>`;
      } else if (m === simChunk) {
        cell.className = 'kv-cell active';
        cell.innerHTML = `<span>z<sub>${m}</sub></span>`;
      } else {
        cell.className = 'kv-cell future';
        cell.innerHTML = `<span>z<sub>${m}</sub></span>`;
      }
      gStream.appendChild(cell);
    }
    kvTrack.appendChild(gStream);

    const forwardsDone = 1 + (simChunk - 1) * 5 + (simStep + 1);
    const phaseText = simStep < 4
      ? `Denoise ${simStep + 1}/4 (σ=${sigmas[simStep]})`
      : 'Write clean KV (σ=0)';
    if (kvReadout) {
      kvReadout.textContent = `Chunk z${simChunk} · ${phaseText} · Forwards: ${forwardsDone} / 101 per 81-frame clip`;
    }
  }

  function advanceKv() {
    simStep += 1;
    if (simStep > 4) {
      simStep = 0;
      simChunk += 1;
      if (simChunk > totalChunks) simChunk = 1;
    }
    renderKv();
  }

  renderKv();
  let kvTimer = setInterval(() => {
    if (simRunning && !document.hidden) advanceKv();
  }, 650);

  if (kvToggle) {
    kvToggle.addEventListener('click', () => {
      simRunning = !simRunning;
      kvToggle.textContent = simRunning ? 'Pause' : 'Play';
    });
  }
  if (kvStepBtn) {
    kvStepBtn.addEventListener('click', () => {
      simRunning = false;
      if (kvToggle) kvToggle.textContent = 'Play';
      advanceKv();
    });
  }

  // 5. Method Figure Tabs
  const methodFigs = {
    arch: {
      src: 'assets/fig/model_overview.webp',
      cap: 'Unified action conditioning and 30B MoE Video DiT backbone (48 layers, 128 routed experts top-8 + 1 shared expert, 2.91B active params/token). Human hands and robot grippers share a 42-slot 2D keypoint heatmap space injected via zero-initialized layer projections, while PRoPE encodes relative camera geometry in every attention layer.'
    },
    recipe: {
      src: 'assets/fig/training_recipe.webp',
      cap: 'Three-stage training recipe. Stage I trains a bidirectional flow-matching model (Bi-SFT) on 7,227h of video. Stage II converts the shared initialization into a block-causal generator (Causal-TF) via teacher forcing. Stage III distills it to 4 steps via consistency distillation (Causal-CD) and self-rollout distribution matching (Causal-DMD) scored by the frozen bidirectional model.'
    },
    mask: {
      src: 'assets/fig/attention_mask.webp',
      cap: 'Block-causal teacher-forcing attention mask. Each cell represents one latent chunk (390 or 598 tokens). A noisy latent attends to all preceding clean latents, itself, and the text prompt; a clean latent attends causally to clean latents up to itself and the prompt.'
    },
    data: {
      src: 'assets/fig/training_data.webp',
      cap: 'Training pool of 6.18M clips (7,227 hours: 6,068h robot + 1,159h egocentric human) across 12 uniformly sampled source groups, trained half on the 416×240 head-only canvas and half on the 416×368 three-view canvas (head + left/right wrists).'
    }
  };

  const methodImg = document.getElementById('method-img');
  const methodCap = document.getElementById('method-cap');
  const methodTabs = document.querySelectorAll('[data-method-tab]');

  methodTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.methodTab;
      const item = methodFigs[k];
      if (!item || !methodImg) return;
      methodTabs.forEach((b) => b.classList.toggle('on', b === btn));
      methodImg.style.opacity = '0.25';
      setTimeout(() => {
        methodImg.src = item.src;
        methodCap.textContent = item.cap;
      }, 120);
      methodImg.onload = () => { methodImg.style.opacity = '1'; };
    });
  });

  // 6. Quantitative Results Tabs
  const resTabs = document.querySelectorAll('[data-res-tab]');
  const resPanels = document.querySelectorAll('[data-res-panel]');
  resTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.resTab;
      resTabs.forEach((b) => b.classList.toggle('on', b === btn));
      resPanels.forEach((p) => p.classList.toggle('on', p.dataset.resPanel === k));
    });
  });

  // 7. Qualitative 5-Model Comparison + Interactive Swipe Slider
  const qualGroups = {
    human: {
      prefix: 'assets/qual/human-',
      desc: 'Egocentric human manipulation (held-out clip, frame 80 / 3.3s, head-only canvas 416×240 with overlaid 2D hand keypoints).'
    },
    robot: {
      prefix: 'assets/qual/robot-',
      desc: 'Robot benchmark evaluation (held-out episode, frame 80 / 3.3s, three-view canvas 416×368 combining head and dual-wrist cameras).'
    },
    further: {
      prefix: 'assets/qual/further-',
      desc: 'Further robot source generalization (held-out clip, frame 80 / 3.3s, three-view canvas).'
    }
  };
  let curQualGroup = 'human';
  let curSwipeBaseline = 'gt';

  const qualDesc = document.getElementById('qual-desc');
  const qualTabs = document.querySelectorAll('[data-qual-group]');
  const swipeBaselineTabs = document.querySelectorAll('[data-swipe-base]');
  const swipeLeftImg = document.getElementById('swipe-left-img');
  const swipeRightImg = document.getElementById('swipe-right-img');
  const swipeLeftTag = document.getElementById('swipe-left-tag');
  const baselineLabels = {
    gt: 'Ground Truth',
    tf: 'Causal-TF (40-step)',
    cd: 'Causal-CD (4-step)'
  };

  function updateQual() {
    const g = qualGroups[curQualGroup];
    if (!g) return;
    ['gt', 'bi', 'tf', 'cd', 'dmd'].forEach((m) => {
      const el = document.getElementById('q-' + m);
      if (el) el.src = g.prefix + m + '.webp';
    });
    if (qualDesc) qualDesc.textContent = g.desc;
    if (swipeLeftImg) swipeLeftImg.src = g.prefix + curSwipeBaseline + '.webp';
    if (swipeRightImg) swipeRightImg.src = g.prefix + 'dmd.webp';
    if (swipeLeftTag) swipeLeftTag.textContent = baselineLabels[curSwipeBaseline];
  }

  qualTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      curQualGroup = btn.dataset.qualGroup;
      qualTabs.forEach((b) => b.classList.toggle('on', b === btn));
      updateQual();
    });
  });
  swipeBaselineTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      curSwipeBaseline = btn.dataset.swipeBase;
      swipeBaselineTabs.forEach((b) => b.classList.toggle('on', b === btn));
      updateQual();
    });
  });

  // Swipe pointer interaction
  const swipeStage = document.getElementById('swipe-stage');
  if (swipeStage) {
    const setPos = (pct) => {
      const clamped = Math.max(2, Math.min(98, pct));
      swipeStage.style.setProperty('--pos', clamped + '%');
    };
    const updateFromEvent = (e) => {
      const rect = swipeStage.getBoundingClientRect();
      setPos(((e.clientX - rect.left) / rect.width) * 100);
    };
    swipeStage.addEventListener('pointerdown', (e) => {
      swipeStage.setPointerCapture(e.pointerId);
      updateFromEvent(e);
    });
    swipeStage.addEventListener('pointermove', (e) => {
      if (e.buttons) updateFromEvent(e);
    });
  }

  // 8. Cosmos3 3-Case Comparison Tabs
  const cosmosTabs = document.querySelectorAll('[data-cosmos-case]');
  cosmosTabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = btn.dataset.cosmosCase;
      cosmosTabs.forEach((b) => b.classList.toggle('on', b === btn));
      ['gt', 'dmd', 'nano', 'super'].forEach((m) => {
        const el = document.getElementById('c-' + m);
        if (el) el.src = `assets/cosmos/case-${c}-${m}.webp`;
      });
    });
  });

  // 9. Lightbox Zoom
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  if (lb && lbImg) {
    document.querySelectorAll('[data-zoom]').forEach((img) => {
      img.addEventListener('click', () => {
        lbImg.src = img.src;
        lbImg.alt = img.alt || 'Enlarged figure';
        lb.classList.add('on');
      });
    });
    lb.addEventListener('click', () => lb.classList.remove('on'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') lb.classList.remove('on');
    });
  }

  // 10. Copy BibTeX
  const copyBtn = document.getElementById('copy-bib');
  const bibCode = document.getElementById('bib-code');
  if (copyBtn && bibCode) {
    copyBtn.addEventListener('click', () => {
      const text = bibCode.textContent.trim();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1800);
        }).catch(() => {});
      }
    });
  }
})();

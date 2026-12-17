/* RoboForcing Interactive Block-Causal Attention Matrix Component.
   Hover or click any query row (clean z0..z20, noisy z0..z20, or text) to inspect
   its exact causal receptive field in real time. */
(function () {
  'use strict';
  var N = 21; // z0..z20 (81 pixel frames = 1 anchor + 20 4-frame chunks)
  var TOT = N * 2 + 1; // 21 clean + 21 noisy + 1 text = 43

  window.RFFig = window.RFFig || {};
  window.RFFig.mask = function (host) {
    var activeRow = N + 6; // default: noisy z6
    var auto = true;
    var timer = 0;
    var visible = false;

    var CELL = 12, GAP = 1, STEP = CELL + GAP;
    var OX = 136, OY = 92;
    var GRID_W = TOT * STEP;

    var cellsHtml = '';
    for (var r = 0; r < TOT; r++) {
      for (var c = 0; c < TOT; c++) {
        var fill = '#F3F5F7';
        var kind = 'mask';
        if (c === TOT - 1) {
          // Text column: everyone attends to text
          fill = '#CBD2D8'; kind = 'text';
        } else if (r === TOT - 1) {
          // Text query: attends only to text
          fill = (c === TOT - 1) ? '#85799A' : '#F3F5F7';
          kind = (c === TOT - 1) ? 'text' : 'mask';
        } else if (r < N) {
          // Clean query z_r: attends to clean z_0..z_r (causal lower triangle) + text
          if (c <= r) { fill = '#BACCE0'; kind = 'clean'; }
        } else {
          // Noisy query z_k (k = r - N): attends to clean z_0..z_{k-1} + own noisy z_k + text
          var k = r - N;
          if (c < k) { fill = '#BACCE0'; kind = 'clean'; }
          else if (c === r) { fill = '#4A545E'; kind = 'noisy'; }
        }
        cellsHtml += '<rect class="mk-cell" data-r="' + r + '" data-c="' + c + '" data-kind="' + kind + '" ' +
          'x="' + (OX + c * STEP) + '" y="' + (OY + r * STEP) + '" width="' + CELL + '" height="' + CELL + '" rx="2" fill="' + fill + '"/>';
      }
    }

    // Section divider lines between clean (0..20), noisy (21..41), text (42)
    var split1 = OX + N * STEP - 0.5;
    var split2 = OX + (2 * N) * STEP - 0.5;
    var rsplit1 = OY + N * STEP - 0.5;
    var rsplit2 = OY + (2 * N) * STEP - 0.5;

    var svgHtml =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1120 690" class="rf-svg">' +
        '<rect width="1120" height="690" fill="#FFFFFF"/>' +
        // Top axis labels
        '<text x="' + (OX + GRID_W / 2) + '" y="30" text-anchor="middle" font-size="18" font-weight="700" fill="#33383D"><tspan lang="en">Key / Value Tokens</tspan><tspan lang="zh">Key / Value 序列</tspan></text>' +
        '<text x="' + (OX + (N * STEP) / 2) + '" y="74" text-anchor="middle" font-size="15" font-weight="600" fill="#4A545E"><tspan lang="en">clean z₀…z₂₀</tspan><tspan lang="zh">干净帧 z₀…z₂₀</tspan></text>' +
        '<text x="' + (OX + N * STEP + (N * STEP) / 2) + '" y="74" text-anchor="middle" font-size="15" font-weight="600" fill="#4A545E"><tspan lang="en">noisy z₀…z₂₀</tspan><tspan lang="zh">噪声帧 z₀…z₂₀</tspan></text>' +
        '<text x="' + (OX + 2 * N * STEP + 8) + '" y="74" text-anchor="middle" font-size="14" font-weight="600" fill="#85799A"><tspan lang="en">txt</tspan><tspan lang="zh">文</tspan></text>' +
        // Left axis labels
        '<text x="34" y="' + (OY + GRID_W / 2) + '" text-anchor="middle" font-size="18" font-weight="700" fill="#33383D" transform="rotate(-90 34 ' + (OY + GRID_W / 2) + ')"><tspan lang="en">Query Tokens</tspan><tspan lang="zh">Query 查询</tspan></text>' +
        '<text x="122" y="' + (OY + (N * STEP) / 2 + 5) + '" text-anchor="end" font-size="15" font-weight="600" fill="#4A545E"><tspan lang="en">clean</tspan><tspan lang="zh">干净</tspan></text>' +
        '<text x="122" y="' + (OY + N * STEP + (N * STEP) / 2 + 5) + '" text-anchor="end" font-size="15" font-weight="600" fill="#4A545E"><tspan lang="en">noisy</tspan><tspan lang="zh">噪声</tspan></text>' +
        '<text x="122" y="' + (OY + 2 * N * STEP + 10) + '" text-anchor="end" font-size="14" font-weight="600" fill="#85799A"><tspan lang="en">text</tspan><tspan lang="zh">文本</tspan></text>' +
        // Matrix cells
        '<g data-k="grid" class="rf-ptr">' + cellsHtml + '</g>' +
        // Border & split rules
        '<rect x="' + OX + '" y="' + OY + '" width="' + GRID_W + '" height="' + GRID_W + '" fill="none" stroke="#4A545E" stroke-width="2"/>' +
        '<line x1="' + split1 + '" y1="' + OY + '" x2="' + split1 + '" y2="' + (OY + GRID_W) + '" stroke="#4A545E" stroke-width="1.6"/>' +
        '<line x1="' + split2 + '" y1="' + OY + '" x2="' + split2 + '" y2="' + (OY + GRID_W) + '" stroke="#4A545E" stroke-width="1.6"/>' +
        '<line x1="' + OX + '" y1="' + rsplit1 + '" x2="' + (OX + GRID_W) + '" y2="' + rsplit1 + '" stroke="#4A545E" stroke-width="1.6"/>' +
        '<line x1="' + OX + '" y1="' + rsplit2 + '" x2="' + (OX + GRID_W) + '" y2="' + rsplit2 + '" stroke="#4A545E" stroke-width="1.6"/>' +
        // Active query highlight box
        '<rect data-k="hl" x="' + (OX - 3) + '" y="' + (OY + activeRow * STEP - 2) + '" width="' + (GRID_W + 6) + '" height="' + (CELL + 4) + '" rx="3" fill="none" stroke="#A9827A" stroke-width="2.8"/>' +
        // Right side legend & live inspector panel
        '<g transform="translate(736, 108)">' +
          '<rect width="352" height="534" rx="14" fill="#F7F8F9" stroke="#E3E6E9" stroke-width="1.5"/>' +
          '<text x="22" y="38" font-size="17" font-weight="700" fill="#33383D"><tspan lang="en">Block-Causal Mask Legend</tspan><tspan lang="zh">块因果掩码图例</tspan></text>' +
          '<rect x="22" y="60" width="26" height="16" rx="3" fill="#BACCE0"/>' +
          '<text x="58" y="73" font-size="14.5" fill="#474D53"><tspan lang="en">Cached clean history (σ=0)</tspan><tspan lang="zh">历史干净帧 KV 缓存（σ=0）</tspan></text>' +
          '<rect x="22" y="92" width="26" height="16" rx="3" fill="#4A545E"/>' +
          '<text x="58" y="105" font-size="14.5" fill="#474D53"><tspan lang="en">Own noisy chunk being denoised</tspan><tspan lang="zh">当前正在去噪的自身噪声块</tspan></text>' +
          '<rect x="22" y="124" width="26" height="16" rx="3" fill="#CBD2D8"/>' +
          '<text x="58" y="137" font-size="14.5" fill="#474D53"><tspan lang="en">Text prompt tokens (always visible)</tspan><tspan lang="zh">文本提示词 token（全程可见）</tspan></text>' +
          '<rect x="22" y="156" width="26" height="16" rx="3" fill="none" stroke="#A9827A" stroke-width="2.4"/>' +
          '<text x="58" y="169" font-size="14.5" fill="#474D53"><tspan lang="en">Selected query row (hover/click)</tspan><tspan lang="zh">当前选中的 Query 行（悬停/点击）</tspan></text>' +
          '<line x1="22" y1="196" x2="330" y2="196" stroke="#E3E6E9" stroke-width="1.5"/>' +
          // Live inspector values
          '<text x="22" y="230" font-size="13" font-weight="700" fill="#85799A" letter-spacing="1"><tspan lang="en">ACTIVE QUERY RECEPTIVE FIELD</tspan><tspan lang="zh">当前查询感受野</tspan></text>' +
          '<text data-k="qtitle" x="22" y="264" font-size="22" font-weight="800" fill="#33383D"></text>' +
          '<rect x="22" y="286" width="308" height="72" rx="10" fill="#FFFFFF" stroke="#E3E6E9" stroke-width="1.2"/>' +
          '<text x="36" y="312" font-size="12.5" font-weight="700" fill="#7D848A"><tspan lang="en">ATTENDS TO (VISIBLE KEYS)</tspan><tspan lang="zh">可见历史与当前键值</tspan></text>' +
          '<text data-k="qvis" x="36" y="340" font-size="15.5" font-weight="700" fill="#4A545E"></text>' +
          '<rect x="22" y="372" width="308" height="72" rx="10" fill="#FFFFFF" stroke="#E3E6E9" stroke-width="1.2"/>' +
          '<text x="36" y="398" font-size="12.5" font-weight="700" fill="#7D848A"><tspan lang="en">CAUSAL GUARANTEE</tspan><tspan lang="zh">因果隔离保证</tspan></text>' +
          '<text data-k="qblk" x="36" y="426" font-size="14.5" font-weight="600" fill="#7F8C75"></text>' +
          '<text x="22" y="476" font-size="13.5" fill="#7D848A"><tspan lang="en">Dual-copy layout lets training compute</tspan><tspan lang="zh">双副本掩码使训练可在单次前向内</tspan></text>' +
          '<text x="22" y="498" font-size="13.5" fill="#7D848A"><tspan lang="en">all 21 chunks in parallel while matching</tspan><tspan lang="zh">并行计算全部 21 块，并与推理时的</tspan></text>' +
          '<text x="22" y="520" font-size="13.5" fill="#7D848A"><tspan lang="en">exact streaming KV-cache inference.</tspan><tspan lang="zh">逐块滚窗 KV 缓存严格数值对齐。</tspan></text>' +
        '</g>' +
      '</svg>';

    host.innerHTML =
      '<div class="rf-ctlbar">' +
        '<div class="rf-ctl-group">' +
          '<span class="rf-ctl-lbl"><span lang="en">Scrub noisy chunk:</span><span lang="zh">滑动噪声块：</span></span>' +
          '<input type="range" class="rf-range" min="1" max="20" value="6" data-k="slider">' +
          '<span class="rf-ctl-val" data-k="sval">z₆</span>' +
        '</div>' +
        '<button type="button" class="rf-pill on" data-act="auto"><span lang="en">Auto-Scan: On</span><span lang="zh">自动扫描：开</span></button>' +
      '</div>' + svgHtml;

    var svg = host.querySelector('svg');
    var hl = svg.querySelector('[data-k="hl"]');
    var qtitle = svg.querySelector('[data-k="qtitle"]');
    var qvis = svg.querySelector('[data-k="qvis"]');
    var qblk = svg.querySelector('[data-k="qblk"]');
    var slider = host.querySelector('[data-k="slider"]');
    var sval = host.querySelector('[data-k="sval"]');
    var autoBtn = host.querySelector('[data-act="auto"]');

    function updateRow(r) {
      activeRow = Math.max(0, Math.min(TOT - 1, r));
      hl.setAttribute('y', OY + activeRow * STEP - 2);
      var zh = document.documentElement.dataset.lang === 'zh';
      if (activeRow === TOT - 1) {
        qtitle.textContent = zh ? '文本提示词 (Text)' : 'Text Prompt Query';
        qvis.textContent = zh ? '仅关注文本自身' : 'Text tokens only';
        qblk.textContent = zh ? '不泄露任何未来视频帧' : 'Zero leakage from video';
      } else if (activeRow < N) {
        qtitle.textContent = (zh ? '干净缓存帧 ' : 'Clean KV Frame ') + 'z' + activeRow;
        qvis.textContent = 'clean z0..z' + activeRow + ' + text (' + (activeRow + 2) + ' blocks)';
        qblk.textContent = zh ? '严格屏蔽未来帧 z' + (activeRow + 1) + '..z20' : 'Masks future z' + (activeRow + 1) + '..z20 & noisy';
      } else {
        var k = activeRow - N;
        slider.value = Math.max(1, k);
        sval.textContent = 'z' + k;
        qtitle.textContent = (zh ? '当前去噪块 ' : 'Noisy Chunk ') + 'z' + k;
        qvis.textContent = (k > 0 ? 'clean z0..z' + (k - 1) + ' + ' : '') + 'noisy z' + k + ' + text';
        qblk.textContent = zh ? '仅见历史干净 KV，不看自身干净真值' : 'Zero future leak · matches KV rollout';
      }
    }

    var grid = svg.querySelector('[data-k="grid"]');
    grid.addEventListener('mousemove', function (e) {
      var cell = e.target.closest ? e.target.closest('.mk-cell') : null;
      if (!cell) return;
      auto = false;
      autoBtn.classList.remove('on');
      autoBtn.innerHTML = '<span lang="en">Auto-Scan: Off</span><span lang="zh">自动扫描：关</span>';
      updateRow(+cell.getAttribute('data-r'));
    });
    grid.addEventListener('click', function (e) {
      e.stopPropagation();
      var cell = e.target.closest ? e.target.closest('.mk-cell') : null;
      if (cell) updateRow(+cell.getAttribute('data-r'));
    });

    slider.addEventListener('input', function () {
      auto = false;
      autoBtn.classList.remove('on');
      autoBtn.innerHTML = '<span lang="en">Auto-Scan: Off</span><span lang="zh">自动扫描：关</span>';
      updateRow(N + (+slider.value));
    });
    slider.addEventListener('click', function (e) { e.stopPropagation(); });

    autoBtn.onclick = function (e) {
      e.stopPropagation();
      auto = !auto;
      autoBtn.classList.toggle('on', auto);
      autoBtn.innerHTML = auto
        ? '<span lang="en">Auto-Scan: On</span><span lang="zh">自动扫描：开</span>'
        : '<span lang="en">Auto-Scan: Off</span><span lang="zh">自动扫描：关</span>';
    };

    function tick() {
      if (!visible || !auto || document.hidden) return;
      var k = activeRow >= N && activeRow < 2 * N ? (activeRow - N) : 0;
      k = (k % 20) + 1;
      updateRow(N + k);
    }

    updateRow(N + 6);
    window.addEventListener('rf-lang-change', function () { updateRow(activeRow); });
    return {
      play: function () { visible = true; if (!timer) timer = setInterval(tick, 750); },
      pause: function () { visible = false; clearInterval(timer); timer = 0; }
    };
  };
})();

/* ==========================================================================
   中国大学生角色设定图鉴 · 20人阵营 Lineup
   Zero-dependency interactive showcase controller (works via file:// & HTTP)
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants & Shape Language Metadata
     ------------------------------------------------------------------------ */

  const SHAPE_META = {
    circle: {
      key: 'circle',
      label: '圆形柔和',
      short: '圆形',
      order: 1,
      accent: '#687B57',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="2"/></svg>'
    },
    square: {
      key: 'square',
      label: '方形稳重',
      short: '方形',
      order: 2,
      accent: '#9A7442',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4.5" y="4.5" width="15" height="15" rx="2" stroke="currentColor" stroke-width="2"/></svg>'
    },
    triangle: {
      key: 'triangle',
      label: '三角锐利',
      short: '三角',
      order: 3,
      accent: '#B9624B',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><polygon points="12,3.8 20.5,19.2 3.5,19.2" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
    },
    rectangle: {
      key: 'rectangle',
      label: '矩形修长',
      short: '矩形',
      order: 4,
      accent: '#546A7E',
      svg: '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="7" y="3.2" width="10" height="17.6" rx="1.6" stroke="currentColor" stroke-width="2"/></svg>'
    }
  };

  const ZOOM_MIN = 1;
  const ZOOM_MAX = 3;
  const ZOOM_STEP = 0.25;

  // Height ruler ticks (0–200 cm) with extra 10cm detail in the 150–200cm standing head zone
  const RULER_TICKS = [
    { cm: 200, major: true, label: '200 cm' },
    { cm: 190, major: false, label: '190' },
    { cm: 180, major: true, label: '180' },
    { cm: 170, major: false, label: '170' },
    { cm: 160, major: true, label: '160' },
    { cm: 150, major: false, label: '150' },
    { cm: 120, major: false, label: '120' },
    { cm: 100, major: true, label: '100' },
    { cm: 50, major: false, label: '50' },
    { cm: 0, major: true, baseline: true, label: '0 cm' }
  ];

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */

  const allCharacters = Array.isArray(window.CHARACTERS)
    ? window.CHARACTERS.map(normalizeCharacter)
    : [];

  const state = {
    view: 'grid', // 'grid' | 'lineup'
    search: '',
    shape: 'all', // 'all' | 'circle' | 'square' | 'triangle' | 'rectangle'
    sort: 'id-asc',
    density: 'standard', // 'compact' | 'standard' | 'spacious'
    silhouette: false,
    filtered: [],
    modalOpen: false,
    activeIndex: -1,
    fullFrame: false,
    zoom: 1,
    panX: 0,
    panY: 0,
    lastFocusedEl: null
  };

  /* ------------------------------------------------------------------------
     DOM References
     ------------------------------------------------------------------------ */

  const dom = {
    characterCount: document.getElementById('characterCount'),
    btnGridView: document.getElementById('btnGridView'),
    btnLineupView: document.getElementById('btnLineupView'),
    searchInput: document.getElementById('searchInput'),
    searchKbd: document.getElementById('searchKbd'),
    searchClear: document.getElementById('searchClear'),
    shapeFilters: document.getElementById('shapeFilters'),
    sortSelect: document.getElementById('sortSelect'),

    gridView: document.getElementById('gridView'),
    characterGrid: document.getElementById('characterGrid'),

    lineupView: document.getElementById('lineupView'),
    lineupRangeNote: document.getElementById('lineupRangeNote'),
    lineupSheet: document.querySelector('.lineup-sheet'),
    lineupScrollContainer: document.getElementById('lineupScrollContainer'),
    heightRulerRail: document.getElementById('heightRulerRail'),
    rulerGridLines: document.getElementById('rulerGridLines'),
    lineupFigures: document.getElementById('lineupFigures'),
    btnSilhouette: document.getElementById('btnSilhouette'),
    lineupScrollLeft: document.getElementById('lineupScrollLeft'),
    lineupScrollRight: document.getElementById('lineupScrollRight'),

    emptyState: document.getElementById('emptyState'),
    emptyTitle: document.getElementById('emptyTitle'),
    emptyDesc: document.getElementById('emptyDesc'),
    btnResetFilters: document.getElementById('btnResetFilters'),

    detailModal: document.getElementById('detailModal'),
    modalDialog: document.getElementById('modalDialog'),
    modalPlateCode: document.getElementById('modalPlateCode'),
    modalPosition: document.getElementById('modalPosition'),
    modalPrev: document.getElementById('modalPrev'),
    modalNext: document.getElementById('modalNext'),
    modalClose: document.getElementById('modalClose'),

    modalStage: document.getElementById('modalStage'),
    modalStageHeight: document.getElementById('modalStageHeight'),
    zoomViewport: document.getElementById('zoomViewport'),
    zoomLayer: document.getElementById('zoomLayer'),
    stageTip: document.getElementById('stageTip'),
    btnZoomOut: document.getElementById('btnZoomOut'),
    btnZoomIn: document.getElementById('btnZoomIn'),
    zoomLevel: document.getElementById('zoomLevel'),
    btnZoomReset: document.getElementById('btnZoomReset'),
    btnFullFrame: document.getElementById('btnFullFrame'),

    modalInfo: document.getElementById('modalInfo'),
    modalCharName: document.getElementById('modalCharName'),
    modalCharNickname: document.getElementById('modalCharNickname'),
    modalMetaGrid: document.getElementById('modalMetaGrid'),
    modalTagline: document.getElementById('modalTagline'),
    modalTags: document.getElementById('modalTags'),
    modalShapeCard: document.getElementById('modalShapeCard'),
    modalPaletteBar: document.getElementById('modalPaletteBar'),
    modalPaletteSwatches: document.getElementById('modalPaletteSwatches'),
    modalEquipGrid: document.getElementById('modalEquipGrid'),
    modalNotes: document.getElementById('modalNotes'),

    toast: document.getElementById('toast')
  };

  /* ------------------------------------------------------------------------
     Data Normalization & Utilities
     ------------------------------------------------------------------------ */

  function normalizeHex(hex) {
    if (!hex || typeof hex !== 'string') return '#887F73';
    const trimmed = hex.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed)) return trimmed.toUpperCase();
    if (/^[0-9a-fA-F]{3,8}$/.test(trimmed)) return ('#' + trimmed).toUpperCase();
    return '#887F73';
  }

  function normalizeCharacter(raw, idx) {
    const id = Number(raw.id) || idx + 1;
    const padded = String(id).padStart(2, '0');
    const code = raw.code || ('char_' + padded);
    const shapeKey = SHAPE_META[raw.shapeCategory] ? raw.shapeCategory : 'circle';
    const palette = Array.isArray(raw.colorPalette)
      ? raw.colorPalette.map(function (c) {
          return {
            name: (c && c.name) ? String(c.name) : '主色',
            hex: normalizeHex(c && c.hex)
          };
        })
      : [];

    const shapeLanguage = raw.shapeLanguage && typeof raw.shapeLanguage === 'object'
      ? {
          primaryShape: raw.shapeLanguage.primaryShape || SHAPE_META[shapeKey].label,
          silhouetteNote: raw.shapeLanguage.silhouetteNote || '',
          proportionNote: raw.shapeLanguage.proportionNote || ''
        }
      : {
          primaryShape: SHAPE_META[shapeKey].label,
          silhouetteNote: '',
          proportionNote: ''
        };

    const heightNum = Number(raw.heightCm);
    const heightCm = Number.isFinite(heightNum) ? Math.min(200, Math.max(130, heightNum)) : 170;

    return {
      id: id,
      code: code,
      image: raw.image || ('images/' + code + '.png'),
      name: raw.name || ('角色 ' + padded),
      nickname: raw.nickname || '',
      gender: raw.gender || '',
      grade: raw.grade || '',
      major: raw.major || '',
      college: raw.college || '',
      hometown: raw.hometown || '',
      heightCm: heightCm,
      tagline: raw.tagline || '',
      tags: Array.isArray(raw.tags) ? raw.tags.map(String) : [],
      shapeCategory: shapeKey,
      shapeLanguage: shapeLanguage,
      colorPalette: palette,
      outfit: raw.outfit || '',
      props: raw.props || '',
      personality: raw.personality || '',
      designNotes: raw.designNotes || ''
    };
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPlateNumber(id) {
    return 'NO.' + String(id).padStart(2, '0');
  }

  function buildSearchHaystack(char) {
    const shapeMeta = SHAPE_META[char.shapeCategory] || SHAPE_META.circle;
    const outfitText = Array.isArray(char.outfit) ? char.outfit.join(' ') : char.outfit;
    const propsText = Array.isArray(char.props) ? char.props.join(' ') : char.props;
    const paletteText = char.colorPalette.map(function (c) { return c.name + ' ' + c.hex; }).join(' ');

    return [
      char.code,
      char.name,
      char.nickname,
      char.gender,
      char.grade,
      char.major,
      char.college,
      char.hometown,
      String(char.heightCm),
      char.tagline,
      char.tags.join(' '),
      shapeMeta.label,
      char.shapeCategory,
      char.shapeLanguage.primaryShape,
      char.shapeLanguage.silhouetteNote,
      char.shapeLanguage.proportionNote,
      outfitText,
      propsText,
      char.personality,
      char.designNotes,
      paletteText
    ]
      .join(' ')
      .toLowerCase();
  }

  // Pre-compute search index for crisp instant filtering
  const searchIndex = new Map();
  allCharacters.forEach(function (char) {
    searchIndex.set(char.id, buildSearchHaystack(char));
  });

  /* ------------------------------------------------------------------------
     Toast Feedback
     ------------------------------------------------------------------------ */

  let toastTimer = null;

  function showToast(message) {
    if (!dom.toast) return;
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove('is-visible');
    }, 2200);
  }

  function copyToClipboard(text, label) {
    const done = function () {
      showToast('已复制 ' + text + (label ? ' · ' + label : ''));
    };

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(done).catch(function () {
        fallbackCopy(text, done);
      });
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, onDone) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      onDone();
    } catch (e) {
      showToast('色值：' + text);
    }
    document.body.removeChild(ta);
  }

  /* ------------------------------------------------------------------------
     Graceful Artwork & Stylized Fallback Builder
     ------------------------------------------------------------------------ */

  function createFallbackNode(char, variant) {
    const shape = SHAPE_META[char.shapeCategory] || SHAPE_META.circle;
    const primaryColor = (char.colorPalette[0] && char.colorPalette[0].hex) || shape.accent;

    const wrap = document.createElement('div');
    wrap.className = 'art-fallback' + (variant ? ' art-fallback--' + variant : '');
    wrap.setAttribute('role', 'img');
    wrap.setAttribute('aria-label', char.name + ' 角色立绘占位卡');

    const swatchesHtml = char.colorPalette
      .slice(0, 4)
      .map(function (c) {
        return '<span class="fallback-swatch" style="background:' + escapeHtml(c.hex) + '"></span>';
      })
      .join('');

    wrap.innerHTML =
      '<div class="fallback-shape-emblem" style="color:' + escapeHtml(primaryColor) + '">' +
        shape.svg +
      '</div>' +
      '<div class="fallback-code">' + escapeHtml(char.code) + '</div>' +
      '<div class="fallback-name">' + escapeHtml(char.name) + '</div>' +
      '<div class="fallback-status">手绘立绘绘制中</div>' +
      (swatchesHtml ? '<div class="fallback-swatches">' + swatchesHtml + '</div>' : '');

    return wrap;
  }

  function createArtworkElement(char, variant) {
    const img = document.createElement('img');
    img.src = char.image;
    img.alt = char.name + '（' + char.major + '，' + char.heightCm + 'cm）全身手绘设定图';
    img.decoding = 'async';
    img.loading = 'eager';
    img.draggable = false;

    if (variant === 'grid') {
      img.className = 'card-art-img';
    } else if (variant === 'lineup') {
      img.className = 'lineup-art-img';
    } else {
      img.className = 'modal-art-img';
    }

    img.addEventListener('error', function () {
      if (img.parentNode) {
        img.parentNode.replaceChild(createFallbackNode(char, variant), img);
      }
    });

    return img;
  }

  /* ------------------------------------------------------------------------
     Filtering, Sorting & Counts
     ------------------------------------------------------------------------ */

  function getSearchFilteredCharacters() {
    const query = state.search.trim().toLowerCase();
    if (!query) return allCharacters.slice();

    const terms = query.split(/\s+/).filter(Boolean);
    return allCharacters.filter(function (char) {
      const hay = searchIndex.get(char.id) || '';
      return terms.every(function (term) {
        return hay.indexOf(term) !== -1;
      });
    });
  }

  function sortCharacters(list) {
    const sorted = list.slice();
    switch (state.sort) {
      case 'height-asc':
        sorted.sort(function (a, b) {
          return a.heightCm - b.heightCm || a.id - b.id;
        });
        break;
      case 'height-desc':
        sorted.sort(function (a, b) {
          return b.heightCm - a.heightCm || a.id - b.id;
        });
        break;
      case 'shape':
        sorted.sort(function (a, b) {
          const oa = (SHAPE_META[a.shapeCategory] && SHAPE_META[a.shapeCategory].order) || 99;
          const ob = (SHAPE_META[b.shapeCategory] && SHAPE_META[b.shapeCategory].order) || 99;
          return oa - ob || a.id - b.id;
        });
        break;
      case 'id-asc':
      default:
        sorted.sort(function (a, b) {
          return a.id - b.id;
        });
        break;
    }
    return sorted;
  }

  function recomputeAndRender() {
    const searchMatched = getSearchFilteredCharacters();

    // Update shape filter pill counts reflecting current search query
    const counts = { all: searchMatched.length, circle: 0, square: 0, triangle: 0, rectangle: 0 };
    searchMatched.forEach(function (char) {
      if (Object.prototype.hasOwnProperty.call(counts, char.shapeCategory)) {
        counts[char.shapeCategory] += 1;
      }
    });

    dom.shapeFilters.querySelectorAll('[data-count]').forEach(function (el) {
      const key = el.getAttribute('data-count');
      if (Object.prototype.hasOwnProperty.call(counts, key)) {
        el.textContent = String(counts[key]);
      }
    });

    // Apply shape filter
    const shapeMatched = state.shape === 'all'
      ? searchMatched
      : searchMatched.filter(function (char) {
          return char.shapeCategory === state.shape;
        });

    state.filtered = sortCharacters(shapeMatched);

    // Update header character count badge
    const total = allCharacters.length;
    const shown = state.filtered.length;
    if (total === 0) {
      dom.characterCount.textContent = '等待角色数据';
    } else if (shown === total) {
      dom.characterCount.textContent = total + ' 位角色';
    } else {
      dom.characterCount.textContent = '显示 ' + shown + ' / ' + total + ' 位';
    }

    // Handle empty / missing data states
    if (total === 0) {
      dom.gridView.hidden = true;
      dom.lineupView.hidden = true;
      dom.emptyState.hidden = false;
      dom.emptyTitle.textContent = '尚未载入角色设定数据';
      dom.emptyDesc.textContent = '请确认同目录下存在 data/characters.js 并定义了 window.CHARACTERS 数组。';
      dom.btnResetFilters.hidden = true;
      return;
    }

    if (shown === 0) {
      dom.gridView.hidden = true;
      dom.lineupView.hidden = true;
      dom.emptyState.hidden = false;
      dom.emptyTitle.textContent = '未找到匹配的角色';
      dom.emptyDesc.textContent = '当前检索条件暂无结果，尝试更换关键词或切换回“全部”几何造型分类。';
      dom.btnResetFilters.hidden = false;
      return;
    }

    dom.emptyState.hidden = true;
    dom.gridView.hidden = state.view !== 'grid';
    dom.lineupView.hidden = state.view !== 'lineup';

    renderGridView();
    renderLineupView();
  }

  /* ------------------------------------------------------------------------
     Render: Grid Gallery View (图鉴网格视图)
     ------------------------------------------------------------------------ */

  function renderGridView() {
    const frag = document.createDocumentFragment();

    state.filtered.forEach(function (char, index) {
      const shape = SHAPE_META[char.shapeCategory] || SHAPE_META.circle;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'char-card';
      card.setAttribute('aria-label', '查看 ' + char.name + ' 的角色设定细节');
      card.addEventListener('click', function () {
        openModal(index, card);
      });

      // Art Stage
      const stage = document.createElement('div');
      stage.className = 'card-art-stage';

      const topBadges = document.createElement('div');
      topBadges.className = 'card-top-badges';
      topBadges.innerHTML =
        '<span class="card-index">' + escapeHtml(formatPlateNumber(char.id)) + '</span>' +
        '<div class="card-badge-group">' +
          '<span class="height-badge">' + escapeHtml(char.heightCm) + ' cm</span>' +
          '<span class="shape-badge shape-' + escapeHtml(shape.key) + '" title="' + escapeHtml(shape.label) + '">' +
            shape.svg +
            '<span>' + escapeHtml(shape.short) + '</span>' +
          '</span>' +
        '</div>';

      stage.appendChild(topBadges);
      stage.appendChild(createArtworkElement(char, 'grid'));

      const hint = document.createElement('span');
      hint.className = 'card-inspect-hint';
      hint.textContent = '点击放大检视';
      stage.appendChild(hint);

      // Editorial Footer
      const footer = document.createElement('div');
      footer.className = 'card-footer';

      const paletteDotsHtml = char.colorPalette
        .slice(0, 5)
        .map(function (c) {
          return (
            '<span class="palette-dot" style="background:' +
            escapeHtml(c.hex) +
            '" title="' +
            escapeHtml(c.name + ' ' + c.hex) +
            '"></span>'
          );
        })
        .join('');

      footer.innerHTML =
        '<div class="card-title-row">' +
          '<h2 class="card-name">' + escapeHtml(char.name) + '</h2>' +
          (char.nickname ? '<span class="card-nickname">「' + escapeHtml(char.nickname) + '」</span>' : '') +
        '</div>' +
        '<div class="card-major-row">' +
          '<span class="card-major">' + escapeHtml(char.major) + '</span>' +
          (char.grade ? '<span class="card-grade">' + escapeHtml(char.grade) + '</span>' : '') +
        '</div>' +
        '<div class="card-bottom-row">' +
          '<div class="palette-dots" aria-label="角色色彩系统">' + paletteDotsHtml + '</div>' +
          (char.hometown ? '<span class="card-hometown">' + escapeHtml(char.hometown) + '</span>' : '') +
        '</div>';

      card.appendChild(stage);
      card.appendChild(footer);
      frag.appendChild(card);
    });

    dom.characterGrid.innerHTML = '';
    dom.characterGrid.appendChild(frag);
  }

  /* ------------------------------------------------------------------------
     Render: Horizontal Studio Height Lineup View (阵营身高站队视图)
     ------------------------------------------------------------------------ */

  function buildHeightRulerOnce() {
    if (!dom.heightRulerRail || !dom.rulerGridLines) return;
    if (dom.heightRulerRail.childElementCount > 0) return;

    const railFrag = document.createDocumentFragment();
    const linesFrag = document.createDocumentFragment();

    RULER_TICKS.forEach(function (tick) {
      const bottomExpr = 'calc(var(--caption-height) + (' + tick.cm + ' / 200) * var(--ruler-height))';

      const labelEl = document.createElement('span');
      labelEl.className = 'ruler-tick-label' +
        (tick.major ? ' is-major' : '') +
        (tick.baseline ? ' is-baseline' : '');
      labelEl.style.bottom = bottomExpr;
      labelEl.textContent = tick.label;
      railFrag.appendChild(labelEl);

      const lineEl = document.createElement('div');
      lineEl.className = 'ruler-line' +
        (tick.major ? ' is-major' : '') +
        (tick.baseline ? ' is-baseline' : '');
      lineEl.style.bottom = bottomExpr;
      linesFrag.appendChild(lineEl);
    });

    dom.heightRulerRail.appendChild(railFrag);
    dom.rulerGridLines.appendChild(linesFrag);
  }

  function renderLineupView() {
    buildHeightRulerOnce();

    // Update dynamic height range summary
    if (state.filtered.length > 0 && dom.lineupRangeNote) {
      let minH = Infinity;
      let maxH = -Infinity;
      state.filtered.forEach(function (c) {
        if (c.heightCm < minH) minH = c.heightCm;
        if (c.heightCm > maxH) maxH = c.heightCm;
      });
      dom.lineupRangeNote.textContent =
        '当前站队 ' +
        state.filtered.length +
        ' 位角色 · 身高跨度 ' +
        minH +
        '–' +
        maxH +
        ' cm · 横向拖拽或滚动对比剪影与体态';
    }

    const frag = document.createDocumentFragment();

    state.filtered.forEach(function (char, index) {
      const shape = SHAPE_META[char.shapeCategory] || SHAPE_META.circle;

      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'lineup-slot';
      slot.style.setProperty('--height-cm', String(char.heightCm));
      slot.setAttribute('aria-label', char.name + '，身高 ' + char.heightCm + ' cm，点击查看设定详情');
      slot.addEventListener('click', function () {
        if (lineupDragState.justDragged) return;
        openModal(index, slot);
      });

      const figureBox = document.createElement('div');
      figureBox.className = 'lineup-figure-box';

      const headGuide = document.createElement('div');
      headGuide.className = 'lineup-head-guide';
      headGuide.innerHTML = '<span class="lineup-head-callout">' + escapeHtml(char.heightCm) + ' cm</span>';

      figureBox.appendChild(headGuide);
      figureBox.appendChild(createArtworkElement(char, 'lineup'));

      const caption = document.createElement('div');
      caption.className = 'lineup-caption';
      caption.innerHTML =
        '<div class="lineup-caption-top">' +
          '<span class="lineup-shape-dot shape-' + escapeHtml(shape.key) + '" title="' + escapeHtml(shape.label) + '">' +
            shape.svg +
          '</span>' +
          '<span class="lineup-char-name">' + escapeHtml(char.name) + '</span>' +
        '</div>' +
        '<span class="lineup-char-height">' + escapeHtml(char.heightCm) + ' cm</span>' +
        '<span class="lineup-char-major">' + escapeHtml(char.major) + '</span>';

      slot.appendChild(figureBox);
      slot.appendChild(caption);
      frag.appendChild(slot);
    });

    dom.lineupFigures.innerHTML = '';
    dom.lineupFigures.appendChild(frag);
  }

  /* ------------------------------------------------------------------------
     Lineup Drag-to-Scroll Interaction
     ------------------------------------------------------------------------ */

  const lineupDragState = {
    active: false,
    startX: 0,
    startScrollLeft: 0,
    moved: false,
    justDragged: false
  };

  function setupLineupDragScroll() {
    const el = dom.lineupScrollContainer;
    if (!el) return;

    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      lineupDragState.active = true;
      lineupDragState.moved = false;
      lineupDragState.startX = e.clientX;
      lineupDragState.startScrollLeft = el.scrollLeft;
    });

    window.addEventListener('pointermove', function (e) {
      if (!lineupDragState.active) return;
      const dx = e.clientX - lineupDragState.startX;
      if (!lineupDragState.moved && Math.abs(dx) > 6) {
        lineupDragState.moved = true;
        el.classList.add('is-dragging');
      }
      if (lineupDragState.moved) {
        el.scrollLeft = lineupDragState.startScrollLeft - dx;
      }
    });

    window.addEventListener('pointerup', function () {
      if (!lineupDragState.active) return;
      lineupDragState.active = false;
      el.classList.remove('is-dragging');
      if (lineupDragState.moved) {
        lineupDragState.justDragged = true;
        setTimeout(function () {
          lineupDragState.justDragged = false;
        }, 60);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Click-to-Inspect Detail Modal + Interactive Zoom & Pan
     ------------------------------------------------------------------------ */

  function openModal(index, triggerEl) {
    if (index < 0 || index >= state.filtered.length) return;
    state.lastFocusedEl = triggerEl || document.activeElement;
    state.activeIndex = index;
    state.modalOpen = true;
    state.fullFrame = false;

    dom.detailModal.hidden = false;
    document.body.classList.add('modal-open');

    renderModalCharacter();
    dom.modalClose.focus();
  }

  function closeModal() {
    if (!state.modalOpen) return;
    state.modalOpen = false;
    dom.detailModal.hidden = true;
    document.body.classList.remove('modal-open');
    resetZoom(false);

    if (state.lastFocusedEl && typeof state.lastFocusedEl.focus === 'function') {
      state.lastFocusedEl.focus();
    }
    state.lastFocusedEl = null;
  }

  function stepModal(delta) {
    if (!state.modalOpen || state.filtered.length <= 1) return;
    const len = state.filtered.length;
    state.activeIndex = (state.activeIndex + delta + len) % len;
    renderModalCharacter();
  }

  function renderEquipBody(value) {
    if (Array.isArray(value)) {
      return (
        '<ul class="equip-list">' +
        value.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') +
        '</ul>'
      );
    }
    return '<p class="equip-body">' + escapeHtml(value || '—') + '</p>';
  }

  function renderModalCharacter() {
    const char = state.filtered[state.activeIndex];
    if (!char) return;

    const shape = SHAPE_META[char.shapeCategory] || SHAPE_META.circle;
    const total = state.filtered.length;
    const posStr = String(state.activeIndex + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');

    // Top bar
    dom.modalPlateCode.textContent = char.code.toUpperCase();
    dom.modalPosition.textContent = posStr;
    dom.modalPrev.disabled = total <= 1;
    dom.modalNext.disabled = total <= 1;

    // Left Visual Stage
    dom.modalStageHeight.textContent = char.heightCm + ' cm';
    dom.modalStage.classList.toggle('is-full-frame', state.fullFrame);
    dom.btnFullFrame.classList.toggle('is-active', state.fullFrame);
    dom.btnFullFrame.setAttribute('aria-pressed', String(state.fullFrame));

    dom.zoomLayer.innerHTML = '';
    dom.zoomLayer.appendChild(createArtworkElement(char, 'modal'));
    resetZoom(false);

    // Right Panel Header
    dom.modalCharName.textContent = char.name;
    if (char.nickname) {
      dom.modalCharNickname.textContent = '「' + char.nickname + '」';
      dom.modalCharNickname.hidden = false;
    } else {
      dom.modalCharNickname.hidden = true;
    }

    const metaItems = [
      { label: '年级与专业', value: [char.grade, char.major].filter(Boolean).join(' · ') || '—' },
      { label: '所属学院 / 院校', value: char.college || '—' },
      { label: '身高比例', value: char.heightCm + ' cm', mono: true },
      { label: '性别 / 家乡', value: [char.gender, char.hometown].filter(Boolean).join(' · ') || '—' }
    ];

    dom.modalMetaGrid.innerHTML = metaItems
      .map(function (item) {
        return (
          '<div class="meta-item">' +
            '<span class="meta-label">' + escapeHtml(item.label) + '</span>' +
            '<span class="meta-value' + (item.mono ? ' is-mono' : '') + '">' + escapeHtml(item.value) + '</span>' +
          '</div>'
        );
      })
      .join('');

    if (char.tagline) {
      dom.modalTagline.textContent = '“' + char.tagline + '”';
      dom.modalTagline.hidden = false;
    } else {
      dom.modalTagline.hidden = true;
    }

    dom.modalTags.innerHTML = char.tags
      .map(function (tag) {
        return '<span class="detail-tag">#' + escapeHtml(tag) + '</span>';
      })
      .join('');

    // Section 01: Shape Language
    dom.modalShapeCard.innerHTML =
      '<div class="shape-hero-row">' +
        '<div class="shape-emblem-box shape-' + escapeHtml(shape.key) + '">' + shape.svg + '</div>' +
        '<div class="shape-primary-meta">' +
          '<span class="shape-cat-pill">几何归类 · ' + escapeHtml(shape.label) + '</span>' +
          '<span class="shape-primary-title">' + escapeHtml(char.shapeLanguage.primaryShape) + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="shape-notes-list">' +
        (char.shapeLanguage.silhouetteNote
          ? '<div class="shape-note-item"><span class="shape-note-label">剪影特征</span>' +
            escapeHtml(char.shapeLanguage.silhouetteNote) +
            '</div>'
          : '') +
        (char.shapeLanguage.proportionNote
          ? '<div class="shape-note-item"><span class="shape-note-label">比例节奏</span>' +
            escapeHtml(char.shapeLanguage.proportionNote) +
            '</div>'
          : '') +
      '</div>';

    // Section 02: Color Palette
    dom.modalPaletteBar.innerHTML = char.colorPalette
      .map(function (c) {
        return '<span class="palette-bar-seg" style="background:' + escapeHtml(c.hex) + '"></span>';
      })
      .join('');

    dom.modalPaletteSwatches.innerHTML = '';
    char.colorPalette.forEach(function (swatch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.setAttribute('aria-label', '复制颜色 ' + swatch.name + ' ' + swatch.hex);
      btn.innerHTML =
        '<div class="swatch-chip" style="background:' + escapeHtml(swatch.hex) + '">' +
          '<span class="swatch-copy-hint">复制</span>' +
        '</div>' +
        '<div class="swatch-meta">' +
          '<span class="swatch-name">' + escapeHtml(swatch.name) + '</span>' +
          '<span class="swatch-hex">' + escapeHtml(swatch.hex) + '</span>' +
        '</div>';

      btn.addEventListener('click', function () {
        copyToClipboard(swatch.hex, swatch.name);
      });

      dom.modalPaletteSwatches.appendChild(btn);
    });

    // Section 03: Outfit & Campus Props
    dom.modalEquipGrid.innerHTML =
      '<div class="equip-card">' +
        '<div class="equip-card-head">' +
          '<svg class="equip-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
            '<path d="M7.2 3.5L10 5.4L12.8 3.5L16.5 5.8L15 9.5L13.5 8.8V16.5H6.5V8.8L5 9.5L3.5 5.8L7.2 3.5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>' +
          '</svg>' +
          '<span>穿搭设定 · Outfit</span>' +
        '</div>' +
        renderEquipBody(char.outfit) +
      '</div>' +
      '<div class="equip-card">' +
        '<div class="equip-card-head">' +
          '<svg class="equip-icon equip-icon--props" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
            '<rect x="4" y="6.5" width="12" height="10.5" rx="2.5" stroke="currentColor" stroke-width="1.5"/>' +
            '<path d="M7.5 6.5V5C7.5 3.6 8.6 2.5 10 2.5C11.4 2.5 12.5 3.6 12.5 5V6.5" stroke="currentColor" stroke-width="1.5"/>' +
            '<path d="M7 11.2H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
          '</svg>' +
          '<span>校园随身道具 · Campus Props</span>' +
        '</div>' +
        renderEquipBody(char.props) +
      '</div>';

    // Section 04: Personality & Design Notes
    dom.modalNotes.innerHTML =
      '<div class="note-block">' +
        '<div class="note-label"><span class="note-dot"></span><span>人物性格 · Personality</span></div>' +
        '<p class="note-text">' + escapeHtml(char.personality || '—') + '</p>' +
      '</div>' +
      '<div class="note-block note-block--design">' +
        '<div class="note-label"><span class="note-dot note-dot--design"></span><span>VisDev 设计思路 · Design Notes</span></div>' +
        '<p class="note-text">' + escapeHtml(char.designNotes || '—') + '</p>' +
      '</div>';

    // Reset right panel scroll to top when switching character
    dom.modalInfo.scrollTop = 0;
  }

  /* ------------------------------------------------------------------------
     Zoom & Pan Engine (1x – 3x)
     ------------------------------------------------------------------------ */

  function clampPan(panX, panY, scale) {
    if (scale <= 1.001) return { x: 0, y: 0 };
    const rect = dom.zoomViewport.getBoundingClientRect();
    const maxOffsetX = (rect.width * (scale - 1)) * 0.52;
    const maxOffsetY = (rect.height * (scale - 1)) * 0.52;
    return {
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, panX)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, panY))
    };
  }

  function applyZoomTransform() {
    const clamped = clampPan(state.panX, state.panY, state.zoom);
    state.panX = clamped.x;
    state.panY = clamped.y;

    dom.zoomLayer.style.transform =
      'translate3d(' + state.panX.toFixed(1) + 'px, ' + state.panY.toFixed(1) + 'px, 0) scale(' + state.zoom.toFixed(3) + ')';

    const pct = Math.round(state.zoom * 100);
    dom.zoomLevel.textContent = pct + '%';
    dom.btnZoomOut.disabled = state.zoom <= ZOOM_MIN + 0.001;
    dom.btnZoomIn.disabled = state.zoom >= ZOOM_MAX - 0.001;
    const isZoomed = state.zoom > 1.01;
    dom.zoomViewport.classList.toggle('is-zoomed', isZoomed);
    dom.modalStage.classList.toggle('is-zoomed', isZoomed);
  }

  function setZoom(targetScale, focusClientX, focusClientY) {
    const prevScale = state.zoom;
    const nextScale = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, Math.round(targetScale * 100) / 100));

    if (nextScale <= 1.001) {
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      applyZoomTransform();
      return;
    }

    if (typeof focusClientX === 'number' && typeof focusClientY === 'number') {
      const rect = dom.zoomViewport.getBoundingClientRect();
      const offsetX = focusClientX - (rect.left + rect.width / 2);
      const offsetY = focusClientY - (rect.top + rect.height / 2);
      const ratio = nextScale / prevScale;
      state.panX = state.panX * ratio - offsetX * (ratio - 1);
      state.panY = state.panY * ratio - offsetY * (ratio - 1);
    } else if (prevScale > 0) {
      const ratio = nextScale / prevScale;
      state.panX *= ratio;
      state.panY *= ratio;
    }

    state.zoom = nextScale;
    applyZoomTransform();
  }

  function resetZoom(announce) {
    state.zoom = 1;
    state.panX = 0;
    state.panY = 0;
    applyZoomTransform();
    if (announce) {
      showToast('已重置视角至 100%');
    }
  }

  function toggleFullFrame() {
    state.fullFrame = !state.fullFrame;
    dom.modalStage.classList.toggle('is-full-frame', state.fullFrame);
    dom.btnFullFrame.classList.toggle('is-active', state.fullFrame);
    dom.btnFullFrame.setAttribute('aria-pressed', String(state.fullFrame));
    dom.stageTip.textContent = state.fullFrame
      ? '原图完整画框模式 · 可清晰查看角色原图裁切边界'
      : '点击画面或滚轮放大 · 放大后拖拽检视面容、笔触与道具细节';
    resetZoom(false);
  }

  function setupZoomAndPanEvents() {
    const vp = dom.zoomViewport;
    if (!vp) return;

    const pointer = {
      down: false,
      pointerId: null,
      startX: 0,
      startY: 0,
      originPanX: 0,
      originPanY: 0,
      movedDist: 0
    };

    vp.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      pointer.down = true;
      pointer.pointerId = e.pointerId;
      pointer.startX = e.clientX;
      pointer.startY = e.clientY;
      pointer.originPanX = state.panX;
      pointer.originPanY = state.panY;
      pointer.movedDist = 0;
      vp.setPointerCapture(e.pointerId);
    });

    vp.addEventListener('pointermove', function (e) {
      if (!pointer.down || e.pointerId !== pointer.pointerId) return;
      const dx = e.clientX - pointer.startX;
      const dy = e.clientY - pointer.startY;
      pointer.movedDist = Math.hypot(dx, dy);

      if (state.zoom > 1.01 && pointer.movedDist >= 4) {
        vp.classList.add('is-panning');
        state.panX = pointer.originPanX + dx;
        state.panY = pointer.originPanY + dy;
        applyZoomTransform();
      }
    });

    function finishPointer(e) {
      if (!pointer.down || e.pointerId !== pointer.pointerId) return;
      pointer.down = false;
      vp.classList.remove('is-panning');
      try {
        vp.releasePointerCapture(e.pointerId);
      } catch (err) {
        // Ignore if capture already released
      }

      // Click-to-toggle zoom (1x -> 2x at clicked point; >1x -> 1x reset)
      if (pointer.movedDist < 5) {
        if (state.zoom <= 1.01) {
          setZoom(2, e.clientX, e.clientY);
        } else {
          resetZoom(false);
        }
      }
    }

    vp.addEventListener('pointerup', finishPointer);
    vp.addEventListener('pointercancel', finishPointer);

    // Mouse wheel smooth zoom toward cursor
    vp.addEventListener(
      'wheel',
      function (e) {
        e.preventDefault();
        const direction = e.deltaY < 0 ? 1 : -1;
        const step = Math.abs(e.deltaY) > 60 ? 0.25 : 0.15;
        setZoom(state.zoom + direction * step, e.clientX, e.clientY);
      },
      { passive: false }
    );
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */

  function setView(viewName) {
    if (state.view === viewName) return;
    state.view = viewName;

    const isGrid = viewName === 'grid';
    dom.btnGridView.classList.toggle('is-active', isGrid);
    dom.btnGridView.setAttribute('aria-selected', String(isGrid));
    dom.btnLineupView.classList.toggle('is-active', !isGrid);
    dom.btnLineupView.setAttribute('aria-selected', String(!isGrid));

    if (state.filtered.length > 0) {
      dom.gridView.hidden = !isGrid;
      dom.lineupView.hidden = isGrid;
    }
  }

  function resetAllFilters() {
    state.search = '';
    state.shape = 'all';
    state.sort = 'id-asc';

    dom.searchInput.value = '';
    dom.searchClear.hidden = true;
    dom.searchKbd.hidden = false;
    dom.sortSelect.value = 'id-asc';

    dom.shapeFilters.querySelectorAll('.filter-pill').forEach(function (pill) {
      pill.classList.toggle('is-active', pill.getAttribute('data-shape') === 'all');
    });

    recomputeAndRender();
  }

  function bindEvents() {
    // View switcher
    dom.btnGridView.addEventListener('click', function () { setView('grid'); });
    dom.btnLineupView.addEventListener('click', function () { setView('lineup'); });

    // Search input
    dom.searchInput.addEventListener('input', function () {
      state.search = dom.searchInput.value;
      const hasVal = state.search.length > 0;
      dom.searchClear.hidden = !hasVal;
      dom.searchKbd.hidden = hasVal;
      recomputeAndRender();
    });

    dom.searchClear.addEventListener('click', function () {
      state.search = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      dom.searchKbd.hidden = false;
      dom.searchInput.focus();
      recomputeAndRender();
    });

    // Shape filter pills
    dom.shapeFilters.addEventListener('click', function (e) {
      const btn = e.target.closest('.filter-pill');
      if (!btn) return;
      const shape = btn.getAttribute('data-shape') || 'all';
      state.shape = shape;
      dom.shapeFilters.querySelectorAll('.filter-pill').forEach(function (pill) {
        pill.classList.toggle('is-active', pill === btn);
      });
      recomputeAndRender();
    });

    // Sort select
    dom.sortSelect.addEventListener('change', function () {
      state.sort = dom.sortSelect.value;
      recomputeAndRender();
    });

    // Empty state reset
    dom.btnResetFilters.addEventListener('click', resetAllFilters);

    // Lineup density controls
    document.querySelectorAll('.density-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const density = btn.getAttribute('data-density') || 'standard';
        state.density = density;
        document.querySelectorAll('.density-btn').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        dom.lineupSheet.classList.remove('density-compact', 'density-standard', 'density-spacious');
        dom.lineupSheet.classList.add('density-' + density);
      });
    });

    // Lineup silhouette toggle
    dom.btnSilhouette.addEventListener('click', function () {
      state.silhouette = !state.silhouette;
      dom.btnSilhouette.classList.toggle('is-active', state.silhouette);
      dom.btnSilhouette.setAttribute('aria-pressed', String(state.silhouette));
      dom.lineupSheet.classList.toggle('is-silhouette', state.silhouette);
    });

    // Lineup scroll left / right buttons
    dom.lineupScrollLeft.addEventListener('click', function () {
      const step = Math.max(280, dom.lineupScrollContainer.clientWidth * 0.65);
      dom.lineupScrollContainer.scrollBy({ left: -step, behavior: 'smooth' });
    });

    dom.lineupScrollRight.addEventListener('click', function () {
      const step = Math.max(280, dom.lineupScrollContainer.clientWidth * 0.65);
      dom.lineupScrollContainer.scrollBy({ left: step, behavior: 'smooth' });
    });

    // Modal controls
    dom.modalClose.addEventListener('click', closeModal);
    dom.modalPrev.addEventListener('click', function () { stepModal(-1); });
    dom.modalNext.addEventListener('click', function () { stepModal(1); });

    dom.detailModal.addEventListener('click', function (e) {
      if (e.target === dom.detailModal) {
        closeModal();
      }
    });

    // Modal zoom toolbar
    dom.btnZoomIn.addEventListener('click', function () { setZoom(state.zoom + ZOOM_STEP); });
    dom.btnZoomOut.addEventListener('click', function () { setZoom(state.zoom - ZOOM_STEP); });
    dom.btnZoomReset.addEventListener('click', function () { resetZoom(false); });
    dom.btnFullFrame.addEventListener('click', toggleFullFrame);

    // Keyboard shortcuts
    document.addEventListener('keydown', function (e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      const isEditing = tag === 'input' || tag === 'textarea' || tag === 'select';

      if (state.modalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepModal(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepModal(1);
        } else if (e.key === '+' || e.key === '=') {
          e.preventDefault();
          setZoom(state.zoom + ZOOM_STEP);
        } else if (e.key === '-' || e.key === '_') {
          e.preventDefault();
          setZoom(state.zoom - ZOOM_STEP);
        } else if (e.key === '0') {
          e.preventDefault();
          resetZoom(false);
        }
        return;
      }

      // Focus search with '/' when modal is closed
      if (e.key === '/' && !isEditing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        dom.searchInput.focus();
      }
    });

    // Re-clamp pan when window resizes while zoomed
    window.addEventListener('resize', function () {
      if (state.modalOpen && state.zoom > 1) {
        applyZoomTransform();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */

  function init() {
    dom.lineupSheet.classList.add('density-standard');
    setupLineupDragScroll();
    setupZoomAndPanEvents();
    bindEvents();
    recomputeAndRender();
  }

  init();
})();

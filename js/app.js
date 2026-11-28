(function () {
  'use strict';

  const CATEGORY_MAP = {
    all: '全部',
    tech: '科技',
    finance: '财经',
    sports: '体育',
    entertainment: '娱乐',
    international: '国际',
    society: '社会',
    game: '游戏',
    auto: '汽车'
  };

  const state = {
    news: [],
    filteredNews: [],
    currentCategory: 'all',
    currentSort: 'hot',
    searchKeyword: '',
    debounceTimer: null
  };

  function resolveDataPath() {
    const base = document.querySelector('base')?.getAttribute('href') || '';
    return base + 'data/data.json';
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);
    if (diffMin < 1) return '刚刚';
    if (diffMin < 60) return `${diffMin}分钟前`;
    if (diffHour < 24) return `${diffHour}小时前`;
    if (diffDay < 7) return `${diffDay}天前`;
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatHotScore(score) {
    if (score >= 10000) {
      return (score / 10000).toFixed(1).replace(/\.0$/, '') + '万';
    }
    if (score >= 1000) {
      return (score / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }
    return String(score);
  }

  function debounce(fn, delay) {
    return function (...args) {
      clearTimeout(state.debounceTimer);
      state.debounceTimer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function initTheme() {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      applyTheme(savedTheme);
      return;
    }
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(current === 'light' ? 'dark' : 'light');
  }

  function showLoading() {
    document.getElementById('loadingState').classList.remove('hidden');
    document.getElementById('emptyState').classList.add('hidden');
    document.getElementById('errorState').classList.add('hidden');
    document.getElementById('newsGrid').innerHTML = '';
    document.getElementById('resultInfo').textContent = '';
  }

  function showError(message) {
    document.getElementById('loadingState').classList.add('hidden');
    document.getElementById('emptyState').classList.add('hidden');
    document.getElementById('errorState').classList.remove('hidden');
    document.getElementById('newsGrid').innerHTML = '';
    document.getElementById('resultInfo').textContent = '';
    if (message) {
      document.getElementById('errorText').textContent = message;
    }
  }

  function loadNewsData() {
    showLoading();
    fetch(resolveDataPath(), { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) {
          throw new Error('HTTP ' + res.status);
        }
        return res.json();
      })
      .then(function (data) {
        if (!Array.isArray(data)) {
          throw new Error('数据格式错误');
        }
        state.news = data;
        applyFilters();
        document.getElementById('loadingState').classList.add('hidden');
        document.getElementById('errorState').classList.add('hidden');
      })
      .catch(function (err) {
        console.error('加载数据失败:', err);
        showError('无法加载资讯数据：' + err.message);
      });
  }

  function applyFilters() {
    let result = state.news.slice();
    if (state.currentCategory !== 'all') {
      result = result.filter(function (item) {
        return item.category === state.currentCategory;
      });
    }
    const keyword = state.searchKeyword.trim().toLowerCase();
    if (keyword) {
      result = result.filter(function (item) {
        const title = (item.title || '').toLowerCase();
        const summary = (item.summary || '').toLowerCase();
        const source = (item.source || '').toLowerCase();
        return title.indexOf(keyword) > -1 ||
               summary.indexOf(keyword) > -1 ||
               source.indexOf(keyword) > -1;
      });
    }
    if (state.currentSort === 'hot') {
      result.sort(function (a, b) {
        return (b.hotScore || 0) - (a.hotScore || 0);
      });
    } else {
      result.sort(function (a, b) {
        return new Date(b.publishDate || 0) - new Date(a.publishDate || 0);
      });
    }
    state.filteredNews = result;
    renderNews();
  }

  function renderNews() {
    const grid = document.getElementById('newsGrid');
    const emptyState = document.getElementById('emptyState');
    const resultInfo = document.getElementById('resultInfo');
    const list = state.filteredNews;

    if (!list.length) {
      grid.innerHTML = '';
      emptyState.classList.remove('hidden');
      resultInfo.textContent = '';
      return;
    }

    emptyState.classList.add('hidden');
    const frag = document.createDocumentFragment();
    list.forEach(function (item, index) {
      frag.appendChild(createCardElement(item, index));
    });
    grid.innerHTML = '';
    grid.appendChild(frag);

    resultInfo.textContent = '共 ' + list.length + ' 条资讯';
  }

  function createCardElement(item, index) {
    const card = document.createElement('article');
    card.className = 'news-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('data-id', item.id || index);

    const cover = document.createElement('img');
    cover.className = 'card-cover';
    cover.alt = item.title || '';
    cover.loading = 'lazy';
    cover.src = item.coverUrl || '';
    cover.onerror = function () {
      this.src = generatePlaceholder(item.category);
    };
    if (!item.coverUrl) {
      cover.src = generatePlaceholder(item.category);
    }
    card.appendChild(cover);

    const body = document.createElement('div');
    body.className = 'card-body';

    const title = document.createElement('h3');
    title.className = 'card-title';
    title.textContent = item.title || '无标题';
    body.appendChild(title);

    const summary = document.createElement('p');
    summary.className = 'card-summary';
    summary.textContent = item.summary || '';
    body.appendChild(summary);

    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const meta = document.createElement('div');
    meta.className = 'card-meta';
    const source = document.createElement('span');
    source.className = 'card-source';
    source.textContent = item.source || '未知来源';
    const dot = document.createElement('span');
    dot.textContent = '·';
    const date = document.createElement('span');
    date.className = 'card-date';
    date.textContent = formatDate(item.publishDate);
    meta.appendChild(source);
    meta.appendChild(dot);
    meta.appendChild(date);
    footer.appendChild(meta);

    const tags = document.createElement('div');
    tags.className = 'card-tags';
    if (item.category) {
      const catTag = document.createElement('span');
      catTag.className = 'category-tag ' + item.category;
      catTag.textContent = CATEGORY_MAP[item.category] || item.category;
      tags.appendChild(catTag);
    }
    if (item.hotScore !== undefined && item.hotScore !== null) {
      const hotTag = document.createElement('span');
      hotTag.className = 'hot-tag';
      hotTag.textContent = formatHotScore(item.hotScore);
      tags.appendChild(hotTag);
    }
    footer.appendChild(tags);

    body.appendChild(footer);
    card.appendChild(body);

    card.addEventListener('click', function () {
      openModal(item);
    });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openModal(item);
      }
    });

    return card;
  }

  function generatePlaceholder(category) {
    const colors = {
      tech: ['#1890ff', '#69c0ff'],
      finance: ['#52c41a', '#95de64'],
      sports: ['#fa8c16', '#ffc069'],
      entertainment: ['#eb2f96', '#ff85c0'],
      international: ['#722ed1', '#b37feb'],
      society: ['#13c2c2', '#5cdbd3'],
      game: ['#f5222d', '#ff7875'],
      auto: ['#2f54eb', '#85a5ff']
    };
    const pair = colors[category] || ['#8f959e', '#bfbfbf'];
    const label = CATEGORY_MAP[category] || '资讯';
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="225">' +
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0%" stop-color="' + pair[0] + '"/>' +
      '<stop offset="100%" stop-color="' + pair[1] + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="400" height="225" fill="url(#g)"/>' +
      '<text x="50%" y="50%" fill="white" font-size="48" font-weight="bold" ' +
      'text-anchor="middle" dominant-baseline="central" font-family="sans-serif">' +
      label + '</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function openModal(item) {
    const modal = document.getElementById('newsModal');
    document.getElementById('modalTitle').textContent = item.title || '无标题';
    document.getElementById('modalSource').textContent = item.source || '未知来源';
    document.getElementById('modalDate').textContent = formatDate(item.publishDate);
    const catEl = document.getElementById('modalCategory');
    if (item.category) {
      catEl.className = 'modal-category ' + item.category;
      catEl.textContent = CATEGORY_MAP[item.category] || item.category;
      catEl.style.display = '';
    } else {
      catEl.style.display = 'none';
    }
    const hotEl = document.getElementById('modalHot');
    if (item.hotScore !== undefined && item.hotScore !== null) {
      hotEl.textContent = formatHotScore(item.hotScore);
      hotEl.style.display = '';
    } else {
      hotEl.style.display = 'none';
    }
    const cover = document.getElementById('modalCover');
    if (item.coverUrl) {
      cover.src = item.coverUrl;
      cover.style.display = '';
      cover.onerror = function () {
        this.src = generatePlaceholder(item.category);
      };
    } else {
      cover.src = generatePlaceholder(item.category);
      cover.style.display = '';
    }
    const contentEl = document.getElementById('modalContent');
    const contentText = item.content || item.summary || '暂无详细内容';
    contentEl.innerHTML = contentText.split(/\n{2,}/).map(function (p) {
      return '<p>' + p.replace(/\n/g, '<br>') + '</p>';
    }).join('');
    const urlBtn = document.getElementById('modalUrl');
    if (item.url) {
      urlBtn.href = item.url;
      urlBtn.style.display = '';
    } else {
      urlBtn.style.display = 'none';
    }
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = document.getElementById('newsModal');
    modal.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function initModalEvents() {
    const modal = document.getElementById('newsModal');
    modal.addEventListener('click', function (e) {
      if (e.target.getAttribute('data-close') === 'true') {
        closeModal();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
        closeModal();
      }
    });
  }

  function initCategoryTabs() {
    const tabs = document.querySelectorAll('#categoryTabs .category-tab');
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        tabs.forEach(function (t) { t.classList.remove('active'); });
        tab.classList.add('active');
        state.currentCategory = tab.getAttribute('data-category') || 'all';
        applyFilters();
      });
    });
  }

  function initSortSelect() {
    const select = document.getElementById('sortSelect');
    select.addEventListener('change', function () {
      state.currentSort = this.value || 'hot';
      applyFilters();
    });
  }

  function initSearch() {
    const input = document.getElementById('searchInput');
    const debouncedSearch = debounce(function () {
      state.searchKeyword = input.value || '';
      applyFilters();
    }, 300);
    input.addEventListener('input', debouncedSearch);
  }

  function initBackToTop() {
    const btn = document.getElementById('backToTop');
    function toggle() {
      if (window.scrollY > 300) {
        btn.classList.remove('hidden');
      } else {
        btn.classList.add('hidden');
      }
    }
    window.addEventListener('scroll', toggle, { passive: true });
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    toggle();
  }

  function initRetry() {
    document.getElementById('retryBtn').addEventListener('click', function () {
      loadNewsData();
    });
  }

  function initThemeToggle() {
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    try {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        if (!localStorage.getItem('theme-force')) {
          const saved = localStorage.getItem('theme');
          if (!saved) {
            applyTheme(e.matches ? 'dark' : 'light');
          }
        }
      });
    } catch (e) {}
  }

  function init() {
    initTheme();
    initThemeToggle();
    initCategoryTabs();
    initSortSelect();
    initSearch();
    initModalEvents();
    initBackToTop();
    initRetry();
    loadNewsData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

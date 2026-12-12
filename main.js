/* 홈페이지 동작 — 보통은 고칠 필요 없습니다. 프로젝트는 projects.js에서 관리하세요. */
(function () {
  'use strict';

  var CATEGORIES = [
    { value: 'GAME', label: '게임' },
    { value: 'APP', label: '앱' },
    { value: 'ARCHIVE', label: '아카이브' },
    { value: 'SPECIAL', label: '기념 프로젝트' },
    { value: 'ETC', label: '기타' },
  ];
  var MEMBERS = ['단체', '카르멘', '지우', '유하', '스텔라', '주은', '에이나', '이안', '예온'];

  var $ = function (id) { return document.getElementById(id); };
  var grid = $('grid'), countEl = $('count'), q = $('q'), memberSel = $('member');
  var category = 'ALL';

  function el(tag, props) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v; // 항상 textContent → XSS 방지
      else if (k.indexOf('on') === 0) node.addEventListener(k.slice(2), v);
      else node.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      node.append(c instanceof Node ? c : document.createTextNode(String(c)));
    }
    return node;
  }

  function safeUrl(v) {
    if (!v) return null;
    try {
      var u = new URL(String(v).trim());
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch (e) { return null; }
  }
  function safeImage(v) {
    if (!v) return null;
    v = String(v).trim();
    if (/^images\/[^"'<>\\]+$/.test(v) && v.indexOf('..') === -1) return encodeURI(v);
    return safeUrl(v);
  }

  /* 데이터 정리 */
  var raw = Array.isArray(window.PROJECTS) ? window.PROJECTS : [];
  var projects = raw
    .map(function (p, i) {
      return {
        title: String(p.title || '').trim(),
        category: CATEGORIES.some(function (c) { return c.value === p.category; }) ? p.category : 'ETC',
        members: Array.isArray(p.members) ? p.members.filter(function (m) { return MEMBERS.indexOf(m) !== -1; }) : [],
        description: String(p.description || '').trim().slice(0, 150),
        image: safeImage(p.image),
        url: safeUrl(p.url),
        featured: p.featured === true,
        published: p.published !== false,
        order: i,
      };
    })
    .filter(function (p) { return p.title && p.published; })
    .sort(function (a, b) { return (b.featured - a.featured) || (a.order - b.order); });

  /* 필터 UI */
  [{ value: 'ALL', label: '전체' }].concat(CATEGORIES).forEach(function (f) {
    var b = el('button', { type: 'button', class: 'filter', 'aria-pressed': String(f.value === 'ALL'), 'data-value': f.value, text: f.label });
    b.addEventListener('click', function () { setCategory(f.value); });
    $('filters').append(b);
  });
  function setCategory(v) {
    category = v;
    Array.prototype.forEach.call($('filters').children, function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-value') === v));
    });
    render();
  }
  memberSel.append(new Option('전체 멤버', ''));
  MEMBERS.forEach(function (m) { memberSel.append(new Option(m, m)); });
  q.addEventListener('input', render);
  memberSel.addEventListener('change', render);

  var norm = function (s) { return String(s || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim(); };

  function card(p, index) {
    var label = p.title + ' 열기 (새 탭)';
    var inner = p.image
      ? el('img', { src: p.image, alt: p.title + ' 대표 이미지', loading: 'lazy', decoding: 'async' })
      : el('div', { class: 'cover-type', 'aria-hidden': 'true' },
          el('small', { text: 'BS—' + String(index + 1).padStart(3, '0') }),
          el('strong', { text: p.title }),
          el('small', { text: p.category }));
    var cover = p.url
      ? el('a', { class: 'cover', href: p.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': label }, inner)
      : el('div', { class: 'cover' }, inner);
    if (p.featured) cover.prepend(el('span', { class: 'badge', text: 'FEATURED' }));

    var node = el('article', { class: 'card' },
      cover,
      el('p', { class: 'card-meta' },
        p.category === 'SPECIAL' ? 'SPECIAL PROJECT' : p.category,
        p.members.length ? el('span', { class: 'members', text: ' · ' + p.members.join(', ') }) : null),
      el('h3', { class: 'card-title', text: p.title }));

    if (p.description) {
      var desc = el('p', { class: 'card-desc', text: p.description });
      var more = el('button', { type: 'button', class: 'more', hidden: true, 'aria-expanded': 'false', text: '더보기' });
      more.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var open = desc.classList.toggle('open');
        more.textContent = open ? '접기' : '더보기';
        more.setAttribute('aria-expanded', String(open));
      });
      node.append(desc, more);
      requestAnimationFrame(function () { if (desc.scrollHeight > desc.clientHeight + 1) more.hidden = false; });
    }

    node.append(p.url
      ? el('a', { class: 'card-link', href: p.url, target: '_blank', rel: 'noopener noreferrer', 'aria-label': label, text: 'VIEW PROJECT ↗' })
      : el('span', { class: 'card-link disabled', text: '준비 중' }));
    return node;
  }

  function render() {
    var term = norm(q.value), tight = term.replace(/ /g, ''), member = memberSel.value;
    var rows = projects.filter(function (p) {
      if (category !== 'ALL' && p.category !== category) return false;
      if (member && p.members.indexOf(member) === -1) return false;
      if (term) {
        var hay = norm(p.title) + ' ' + norm(p.title).replace(/ /g, '') + ' ' + norm(p.description);
        if (hay.indexOf(term) === -1 && hay.indexOf(tight) === -1) return false;
      }
      return true;
    });
    countEl.textContent = '(' + String(rows.length).padStart(2, '0') + ')';
    grid.replaceChildren();
    if (!rows.length) {
      var filtered = q.value || member || category !== 'ALL';
      var box = el('div', { class: 'empty' },
        el('strong', { text: filtered ? '조건에 맞는 프로젝트가 없습니다.' : '아직 등록된 프로젝트가 없습니다.' }),
        filtered ? '검색어나 필터를 바꿔 보세요.' : '곧 새로운 작업으로 찾아올게요.');
      if (filtered) {
        var reset = el('button', { type: 'button', class: 'btn ghost', text: '필터 초기화' });
        reset.addEventListener('click', function () { q.value = ''; memberSel.value = ''; setCategory('ALL'); });
        box.append(el('div', {}, reset));
      }
      grid.append(box);
      return;
    }
    rows.forEach(function (p) { grid.append(card(p, projects.indexOf(p))); });
  }

  render();
})();

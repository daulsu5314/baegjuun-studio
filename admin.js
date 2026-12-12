/* baegjuun studio. 관리자 — GitHub 저장소의 projects.js와 이미지를 직접 고칩니다. */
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
  var MAX_DESC = 150;
  var MAX_SIDE = 1600;
  var API = 'https://api.github.com';
  var STORE = 'bs-admin';
  var HEADER = "/* =====================================================================\n   프로젝트 목록 — 이 파일만 고치면 홈페이지가 바뀝니다.\n\n   ▸ 추가: { ... }, 덩어리 하나를 복사해서 아래에 붙이고 내용을 바꾸세요.\n   ▸ 순서: 이 목록에 적힌 순서대로 나옵니다. (featured: true 는 항상 맨 앞)\n   ▸ 숨기기: published: false\n   ▸ 삭제: 덩어리를 통째로 지우세요.\n\n   각 항목 설명\n   - title       프로젝트명 (필수)\n   - category    'GAME' | 'APP' | 'ARCHIVE' | 'SPECIAL' | 'ETC'\n                 (게임 / 앱 / 아카이브 / 기념 프로젝트 / 기타)\n   - members     ['단체','카르멘','지우','유하','스텔라','주은','에이나','이안','예온'] 중 골라서\n                 여러 명 가능. 없으면 []\n   - description 짧은 설명 (150자 이내). 없으면 ''\n   - image       대표 이미지 경로. images/projects 폴더에 넣고 파일 이름을 적으세요.\n                 예: 'images/projects/tamagotchi.png'   없으면 ''\n   - url         프로젝트 주소 (https:// 로 시작). 없으면 '' → \"준비 중\" 표시\n   - featured    true 면 맨 앞 + FEATURED 표시\n   - published   false 면 홈페이지에 안 보임\n\n   ※ 글자는 꼭 '작은따옴표' 안에, 덩어리 끝에는 쉼표(,)를 잊지 마세요.\n   ===================================================================== */";

  var $ = function (id) { return document.getElementById(id); };
  var catLabel = function (v) { var c = CATEGORIES.filter(function (x) { return x.value === v; })[0]; return c ? c.label : v; };

  function el(tag, props) {
    var node = document.createElement(tag);
    props = props || {};
    Object.keys(props).forEach(function (k) {
      var v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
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
    if (!v) return '';
    try {
      var u = new URL(String(v).trim());
      return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null;
    } catch (e) { return null; }
  }

  /* ================= 화면 전환 / 알림 ================= */
  function show(view) {
    ['loading', 'login', 'app'].forEach(function (v) { $('view-' + v).hidden = v !== view; });
    $('logout').hidden = view !== 'app';
  }
  var toastTimer;
  function toast(msg, err) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.toggle('err', !!err);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, err ? 6000 : 3000);
  }
  function loginError(msg) { $('login-error').textContent = msg || ''; $('login-error').hidden = !msg; }

  /* ================= 저장된 로그인 정보 ================= */
  function loadAuth() { try { return JSON.parse(localStorage.getItem(STORE)) || null; } catch (e) { return null; } }
  function saveAuth(a) { try { localStorage.setItem(STORE, JSON.stringify(a)); } catch (e) {} }
  function clearAuth() { try { localStorage.removeItem(STORE); } catch (e) {} }

  /* ================= GitHub API ================= */
  var auth = null; // { token, repo: 'owner/name', branch, base }

  async function gh(path, opts) {
    opts = opts || {};
    var res = await fetch(API + path, {
      method: opts.method || 'GET',
      headers: {
        Authorization: 'Bearer ' + auth.token,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store',
    });
    if (!res.ok) {
      var detail = '';
      try { detail = (await res.json()).message || ''; } catch (e) {}
      var err = new Error(detail || ('HTTP ' + res.status));
      err.status = res.status;
      throw err;
    }
    return res.status === 204 ? null : res.json();
  }

  function explain(err) {
    var s = err && err.status;
    if (s === 401) return '토큰이 올바르지 않거나 만료됐어요. 새 토큰으로 다시 로그인해 주세요.';
    if (s === 403) return '토큰에 쓰기 권한이 없어요. Contents 권한을 Read and write로 설정해 주세요.';
    if (s === 404) return '저장소를 찾지 못했어요. 토큰이 이 저장소에 접근할 수 있는지 확인해 주세요.';
    if (s === 409 || s === 422) return '그사이 저장소가 바뀌었어요. 새로고침한 뒤 다시 시도해 주세요.';
    if (err instanceof TypeError) return '네트워크 오류예요. 인터넷 연결을 확인해 주세요.';
    return (err && err.message) || '알 수 없는 오류가 발생했어요.';
  }

  var encodePath = function (p) { return p.split('/').map(encodeURIComponent).join('/'); };

  function b64ToText(b64) {
    var bin = atob(b64.replace(/\s/g, ''));
    var bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }
  async function blobToB64(blob) {
    var buf = new Uint8Array(await blob.arrayBuffer());
    var out = '';
    for (var i = 0; i < buf.length; i += 0x8000) out += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(out);
  }

  /* 저장소 안에서 사이트 폴더(projects.js + main.js 가 있는 곳)를 찾기 */
  async function locateSite(repo) {
    var info = await gh('/repos/' + repo);
    var branch = info.default_branch;
    var tree = await gh('/repos/' + repo + '/git/trees/' + encodeURIComponent(branch) + '?recursive=1');
    var paths = tree.tree.filter(function (t) { return t.type === 'blob'; }).map(function (t) { return t.path; });
    var candidates = paths.filter(function (p) { return /(^|\/)projects\.js$/.test(p); })
      .map(function (p) { return p.slice(0, -'projects.js'.length); })
      .filter(function (base) { return paths.indexOf(base + 'main.js') !== -1 && paths.indexOf(base + 'index.html') !== -1; })
      .sort(function (a, b) { return a.length - b.length; });
    if (!candidates.length) {
      var e = new Error('이 저장소에서 사이트 파일(projects.js · main.js · index.html)을 찾지 못했어요.');
      e.status = 0;
      throw e;
    }
    return { branch: branch, base: candidates[0] };
  }

  async function findRepo() {
    var repos = await gh('/user/repos?per_page=100&sort=updated');
    return repos.filter(function (r) { return r.permissions && r.permissions.push; }).map(function (r) { return r.full_name; });
  }

  function parseRepo(v) {
    v = String(v || '').trim().replace(/\.git$/, '').replace(/\/+$/, '');
    var m = v.match(/github\.com\/([^/\s]+)\/([^/\s]+)/) || v.match(/^([^/\s]+)\/([^/\s]+)$/);
    return m ? m[1] + '/' + m[2] : null;
  }

  /* ================= 상태 ================= */
  var items = [];
  var loadedSha = null;        // 불러온 projects.js 의 blob sha
  var pending = {};            // 새 이미지: path -> { file, url }
  var originalImages = [];     // 불러올 때 있던 이미지 경로
  var dirty = false;
  var busy = false;

  function setDirty(v) { dirty = v; $('dirty').hidden = !v; }

  function normalize(list) {
    return (Array.isArray(list) ? list : []).map(function (p) {
      return {
        title: String(p.title || '').trim(),
        category: CATEGORIES.some(function (c) { return c.value === p.category; }) ? p.category : 'ETC',
        members: Array.isArray(p.members) ? p.members.filter(function (m) { return MEMBERS.indexOf(m) !== -1; }) : [],
        description: String(p.description || '').trim().slice(0, MAX_DESC),
        image: String(p.image || '').trim(),
        url: String(p.url || '').trim(),
        featured: p.featured === true,
        published: p.published !== false,
      };
    });
  }
  function ordered(list) {
    return list.filter(function (p) { return p.featured; }).concat(list.filter(function (p) { return !p.featured; }));
  }
  function imageSrc(path) {
    if (!path) return null;
    if (pending[path]) return pending[path].url;
    if (/^https?:\/\//.test(path)) return path;
    return '/' + encodeURI(path.replace(/^\/+/, ''));
  }

  /* ================= 로그인 흐름 ================= */
  async function connect(a, fromForm) {
    auth = a;
    show('loading');
    $('loading-text').textContent = '저장소를 확인하는 중…';
    try {
      var user = await gh('/user');
      if (!auth.repo) {
        var repos = await findRepo();
        if (repos.length === 1) auth.repo = repos[0];
        else {
          show('login');
          $('repo-field').hidden = false;
          $('login-repo').focus();
          loginError(repos.length ? '저장소가 여러 개예요. 사이트 저장소 이름을 적어 주세요.' : '토큰으로 쓸 수 있는 저장소를 찾지 못했어요. 저장소 이름을 적어 주세요.');
          return;
        }
      }
      var site = await locateSite(auth.repo);
      auth.branch = site.branch;
      auth.base = site.base;
      saveAuth({ token: auth.token, repo: auth.repo });
      await loadProjects();
      $('repo-line').replaceChildren('저장소 ', el('strong', { text: auth.repo }), ' · ' + auth.branch + (auth.base ? ' · ' + auth.base : '') + ' · ' + (user.login || ''));
      show('app');
    } catch (err) {
      console.error(err);
      if (err.status === 401) clearAuth();
      show('login');
      if (!fromForm && err.status !== 401 && err.status !== 0) $('login-token').value = auth.token;
      loginError(explain(err));
    }
  }

  async function loadProjects() {
    $('loading-text').textContent = '프로젝트를 불러오는 중…';
    var file = await gh('/repos/' + auth.repo + '/contents/' + encodePath(auth.base + 'projects.js') + '?ref=' + encodeURIComponent(auth.branch));
    var text = b64ToText(file.content);
    var shim = {};
    try { new Function('window', text)(shim); } catch (e) { shim.PROJECTS = null; }
    if (!Array.isArray(shim.PROJECTS)) {
      var err = new Error('projects.js를 읽지 못했어요. 파일에 따옴표나 쉼표가 빠졌는지 확인해 주세요.');
      err.status = 0;
      throw err;
    }
    loadedSha = file.sha;
    items = normalize(shim.PROJECTS);
    originalImages = items.map(function (p) { return p.image; }).filter(Boolean);
    Object.keys(pending).forEach(function (k) { URL.revokeObjectURL(pending[k].url); });
    pending = {};
    setDirty(false);
    render();
  }

  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    loginError('');
    var token = $('login-token').value.trim();
    if (!token) return loginError('토큰을 붙여 넣어 주세요.');
    var repo = null;
    if (!$('repo-field').hidden) {
      repo = parseRepo($('login-repo').value);
      if (!repo) return loginError('저장소는 「아이디/저장소이름」 형식으로 적어 주세요.');
    }
    connect({ token: token, repo: repo }, true);
  });

  $('logout').addEventListener('click', function () {
    if (dirty && !window.confirm('저장하지 않은 변경 사항이 사라져요. 로그아웃할까요?')) return;
    clearAuth();
    auth = null; items = []; setDirty(false);
    $('login-token').value = '';
    $('repo-field').hidden = true;
    show('login');
    toast('로그아웃했어요. 이 브라우저에서 토큰을 지웠어요.');
  });

  /* ================= 목록 ================= */
  function render() {
    items = ordered(items);
    $('s-total').textContent = items.length;
    $('s-pub').textContent = items.filter(function (p) { return p.published; }).length;
    $('s-priv').textContent = items.filter(function (p) { return !p.published; }).length;
    $('s-feat').textContent = items.filter(function (p) { return p.featured; }).length;
    var feat = items.filter(function (p) { return p.featured; });
    var norm = items.filter(function (p) { return !p.featured; });
    $('list-featured').replaceChildren.apply($('list-featured'), feat.map(function (p, i) { return row(p, i, feat.length); }));
    $('list-normal').replaceChildren.apply($('list-normal'), norm.map(function (p, i) { return row(p, i, norm.length); }));
  }

  function row(p, index, size) {
    var warn = [];
    if (!p.image) warn.push('대표 이미지 없음');
    if (!p.url) warn.push('주소 없음');
    var src = imageSrc(p.image), thumb = null;
    if (src) {
      thumb = el('img', { src: src, alt: '' });
      thumb.addEventListener('error', function () { thumb.replaceWith(el('span', { text: '파일 없음' })); });
    }
    return el('li', { class: 'row' + (p.published ? '' : ' unpublished') },
      el('span', { class: 'num', text: String(index + 1) }),
      el('div', { class: 'thumb' }, thumb || el('span', { text: 'NO IMG' })),
      el('div', { class: 'row-info' },
        el('p', { class: 'row-title', text: p.title }),
        el('p', { class: 'row-meta' }, el('span', { class: 'cat', text: catLabel(p.category) }), ' · ' + (p.members.join(', ') || '멤버 없음')),
        warn.length ? el('p', { class: 'row-warn', text: warn.join(' · ') }) : null),
      el('div', { class: 'row-actions' },
        el('button', { type: 'button', class: 'icon-btn star', 'aria-pressed': String(p.featured), title: p.featured ? '메인 해제' : '메인 지정', 'aria-label': p.featured ? '메인 프로젝트 해제' : '메인 프로젝트로 지정', text: p.featured ? '★' : '☆',
          onclick: function () {
            items.splice(items.indexOf(p), 1);
            p.featured = !p.featured;
            items.push(p);
            setDirty(true); render();
            toast(p.featured ? '메인 프로젝트로 지정했어요.' : '메인 프로젝트에서 해제했어요.');
          } }),
        el('button', { type: 'button', class: 'icon-btn status', 'aria-pressed': String(p.published), title: '공개 상태 전환', text: p.published ? '공개' : '비공개',
          onclick: function () { p.published = !p.published; setDirty(true); render(); } }),
        el('button', { type: 'button', class: 'icon-btn', 'aria-label': '위로', title: '위로', text: '↑', disabled: index === 0, onclick: function () { move(p, -1); } }),
        el('button', { type: 'button', class: 'icon-btn', 'aria-label': '아래로', title: '아래로', text: '↓', disabled: index === size - 1, onclick: function () { move(p, 1); } }),
        el('button', { type: 'button', class: 'icon-btn text-btn', text: '수정', onclick: function () { openEditor(p); } }),
        el('button', { type: 'button', class: 'icon-btn text-btn del', text: '삭제', onclick: function () { askDelete(p); } })));
  }

  function move(p, dir) {
    var group = items.filter(function (x) { return x.featured === p.featured; });
    var i = group.indexOf(p), j = i + dir;
    if (j < 0 || j >= group.length) return;
    var a = items.indexOf(group[i]), b = items.indexOf(group[j]);
    items[a] = group[j]; items[b] = group[i];
    setDirty(true); render();
  }

  /* ================= 삭제 ================= */
  var deleting = null;
  function askDelete(p) {
    deleting = p;
    $('confirm-text').textContent = '“' + p.title + '”을(를) 목록에서 지워요. 「저장」을 눌러야 사이트에 반영돼요.';
    $('confirm').showModal();
  }
  $('confirm-cancel').addEventListener('click', function () { $('confirm').close(); });
  $('confirm-ok').addEventListener('click', function () {
    if (deleting) {
      items.splice(items.indexOf(deleting), 1);
      deleting = null;
      setDirty(true); render();
      toast('삭제했어요. 저장을 눌러 반영하세요.');
    }
    $('confirm').close();
  });

  /* ================= 이미지 ================= */
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없어요.')); };
      img.src = url;
    });
  }
  /* 긴 변 1600px, WEBP로 압축 (GIF는 움직임 유지를 위해 그대로) */
  async function prepareImage(file) {
    if (file.type === 'image/gif') return file;
    var img = await loadImage(file);
    var scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    if (scale === 1 && file.size <= 600 * 1024) return file;
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    var blob = await new Promise(function (r) { canvas.toBlob(r, 'image/webp', 0.86); });
    if (blob && blob.type === 'image/webp' && (blob.size < file.size || scale < 1)) return new File([blob], 'image.webp', { type: 'image/webp' });
    return file;
  }
  function slug(name) {
    var base = name.replace(/\.[^.]+$/, '').normalize('NFC')
      .replace(/[\\/"'<>:*?|#%&{}^~`\[\]]+/g, '').replace(/\s+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
    return base || 'project';
  }
  function extOf(type) { return { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif' }[type] || 'png'; }

  /* ================= 에디터 ================= */
  var form = $('form');
  var editing = null;
  var imagePath = '';

  CATEGORIES.forEach(function (c) { $('f-category').append(new Option(c.label, c.value)); });
  MEMBERS.forEach(function (m) {
    $('f-members').append(el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'members', value: m }), el('span', { text: m })));
  });

  var desc = $('f-desc');
  function updateCount() {
    $('f-count').textContent = desc.value.length + ' / ' + MAX_DESC;
    $('f-count').classList.toggle('full', desc.value.length >= MAX_DESC);
  }
  desc.addEventListener('input', updateCount);
  function formError(msg) { $('form-error').textContent = msg || ''; $('form-error').hidden = !msg; }

  function setPreview(src) {
    var box = $('f-preview');
    if (src) {
      var img = el('img', { src: src, alt: '대표 이미지 미리보기' });
      img.addEventListener('error', function () { box.replaceChildren(el('span', { class: 'muted', text: '이미지를 불러올 수 없어요' })); });
      box.replaceChildren(img);
    } else box.replaceChildren(el('span', { class: 'muted', text: '이미지 없음' }));
    $('f-image-remove').hidden = !src;
    $('f-image-label').textContent = src ? '이미지 바꾸기' : '이미지 선택';
  }

  $('f-image').addEventListener('change', async function (e) {
    var file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) return formError('PNG, JPG, WEBP, GIF 이미지만 쓸 수 있어요.');
    if (file.size > 15 * 1024 * 1024) return formError('이미지는 15MB 이하로 올려 주세요.');
    formError('');
    try {
      var ready = await prepareImage(file);
      if (ready.size > 8 * 1024 * 1024) return formError('압축 후에도 너무 커요. 더 작은 이미지를 사용해 주세요.');
      var path = 'images/projects/' + slug(file.name) + '-' + Date.now().toString(36) + '.' + extOf(ready.type);
      pending[path] = { file: ready, url: URL.createObjectURL(ready) };
      imagePath = path;
      setPreview(pending[path].url);
    } catch (err) {
      formError(err.message);
    }
  });
  $('f-image-remove').addEventListener('click', function () { imagePath = ''; setPreview(null); });

  function openEditor(p) {
    editing = p || null;
    form.reset(); formError('');
    $('editor-title').textContent = p ? '프로젝트 수정' : '프로젝트 추가';
    $('f-title').value = p ? p.title : '';
    desc.value = p ? p.description : '';
    $('f-url').value = p ? p.url : '';
    $('f-category').value = p ? p.category : 'GAME';
    Array.prototype.forEach.call(form.querySelectorAll('input[name=members]'), function (b) { b.checked = !!(p && p.members.indexOf(b.value) !== -1); });
    $('f-featured').checked = !!(p && p.featured);
    $('f-published').checked = p ? p.published : true;
    imagePath = p ? p.image : '';
    setPreview(imageSrc(imagePath));
    updateCount();
    $('editor').showModal();
    $('f-title').focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', function () { $('editor').close(); }); });
  $('add').addEventListener('click', function () { openEditor(null); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = $('f-title').value.trim();
    var url = safeUrl($('f-url').value);
    if (!title) return formError('프로젝트명을 입력해 주세요.');
    if (url === null) return formError('주소는 http:// 또는 https:// 로 시작해야 해요.');
    var data = {
      title: title,
      category: $('f-category').value,
      members: Array.prototype.map.call(form.querySelectorAll('input[name=members]:checked'), function (b) { return b.value; }),
      description: desc.value.trim().slice(0, MAX_DESC),
      image: imagePath,
      url: url,
      featured: $('f-featured').checked,
      published: $('f-published').checked,
    };
    var wasEditing = !!editing;
    if (editing) {
      var moved = editing.featured !== data.featured;
      Object.assign(editing, data);
      if (moved) { items.splice(items.indexOf(editing), 1); items.push(editing); }
    } else items.push(data);
    $('editor').close();
    setDirty(true); render();
    toast(wasEditing ? '수정했어요. 저장을 눌러 반영하세요.' : '추가했어요. 저장을 눌러 반영하세요.');
  });

  /* ================= 저장 (한 번의 커밋) ================= */
  function q(s) { return "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ') + "'"; }
  function build() {
    var body = ordered(items).map(function (p) {
      return '  {\n' +
        '    title: ' + q(p.title) + ',\n' +
        '    category: ' + q(p.category) + ',\n' +
        '    members: [' + p.members.map(q).join(', ') + '],\n' +
        '    description: ' + q(p.description) + ',\n' +
        '    image: ' + q(p.image) + ',\n' +
        '    url: ' + q(p.url) + ',\n' +
        '    featured: ' + p.featured + ',\n' +
        '    published: ' + p.published + ',\n' +
        '  },';
    }).join('\n');
    return HEADER + '\n\nwindow.PROJECTS = [\n' + body + '\n];\n';
  }

  $('save').addEventListener('click', async function () {
    if (busy) return;
    if (!dirty) return toast('바뀐 내용이 없어요.');
    busy = true;
    var btn = $('save');
    btn.disabled = true; btn.textContent = '저장 중…';
    var note = $('saving-note');
    note.hidden = false; note.textContent = '저장소에 올리는 중…';
    try {
      var repo = '/repos/' + auth.repo;
      var ref = await gh(repo + '/git/ref/heads/' + encodeURIComponent(auth.branch));
      var headSha = ref.object.sha;
      var head = await gh(repo + '/git/commits/' + headSha);

      // 그사이 다른 곳에서 projects.js가 바뀌었는지 확인
      var current = await gh(repo + '/contents/' + encodePath(auth.base + 'projects.js') + '?ref=' + headSha);
      if (current.sha !== loadedSha) {
        var e1 = new Error('다른 곳에서 projects.js가 바뀌었어요. 새로고침해서 최신 내용을 불러온 뒤 다시 고쳐 주세요.');
        e1.status = 0;
        throw e1;
      }

      var used = items.map(function (p) { return p.image; }).filter(Boolean);
      var entries = [];

      // 새 이미지 (실제로 쓰이는 것만)
      var newPaths = Object.keys(pending).filter(function (pth) { return used.indexOf(pth) !== -1; });
      for (var i = 0; i < newPaths.length; i++) {
        note.textContent = '이미지 올리는 중… (' + (i + 1) + '/' + newPaths.length + ')';
        var blob = await gh(repo + '/git/blobs', { method: 'POST', body: { content: await blobToB64(pending[newPaths[i]].file), encoding: 'base64' } });
        entries.push({ path: auth.base + newPaths[i], mode: '100644', type: 'blob', sha: blob.sha });
      }

      // 더 이상 쓰지 않는 기존 이미지 정리 (images/projects 안의 것만)
      originalImages.forEach(function (pth) {
        if (used.indexOf(pth) === -1 && /^images\/projects\/[^/]+$/.test(pth)) {
          entries.push({ path: auth.base + pth, mode: '100644', type: 'blob', sha: null });
        }
      });

      note.textContent = '목록 저장 중…';
      var listBlob = await gh(repo + '/git/blobs', { method: 'POST', body: { content: build(), encoding: 'utf-8' } });
      entries.push({ path: auth.base + 'projects.js', mode: '100644', type: 'blob', sha: listBlob.sha });

      var tree = await gh(repo + '/git/trees', { method: 'POST', body: { base_tree: head.tree.sha, tree: entries } });
      var commit = await gh(repo + '/git/commits', { method: 'POST', body: { message: '관리자 페이지에서 프로젝트 수정', tree: tree.sha, parents: [headSha] } });
      await gh(repo + '/git/refs/heads/' + encodeURIComponent(auth.branch), { method: 'PATCH', body: { sha: commit.sha } });

      loadedSha = listBlob.sha;
      originalImages = used.slice();
      newPaths.forEach(function (pth) { /* 업로드 끝 — 미리보기 주소는 배포 전까지 유지 */ pending[pth].uploaded = true; });
      setDirty(false);
      note.textContent = '저장했어요. 1~2분 뒤 사이트에 반영돼요.';
      toast('저장했어요. 1~2분 뒤 사이트에 반영돼요.');
    } catch (err) {
      console.error(err);
      note.textContent = '';
      note.hidden = true;
      toast('저장하지 못했어요. ' + explain(err), true);
    } finally {
      busy = false;
      btn.disabled = false; btn.textContent = '저장';
    }
  });

  window.addEventListener('beforeunload', function (e) {
    if (dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  /* ================= 시작 ================= */
  var saved = loadAuth();
  if (saved && saved.token) connect({ token: saved.token, repo: saved.repo || null }, false);
  else show('login');
})();

/* =====================================================================
   ARCANA · GAMES ENGINE
   Nine mini-games over the user's own question banks.
   Games 1-6 read qbanks/*.json at runtime (nothing is inlined).
   Games 7-9 read games/gen-seq.json + games/gen-cases.json, which were
   built only from sentences that already exist in the AI bank.
   All scores live under their own localStorage key (arcana_games_v1);
   the site's progress key is never touched.
   ===================================================================== */
(function () {
  'use strict';

  var STORE_KEY = 'arcana_games_v1';
  var QB = './qbanks/';
  var GEN_SEQ = './games/gen-seq.json';
  var GEN_CASES = './games/gen-cases.json';

  var GAMES = [
    { id: 'match', cover: './images/games/game-match.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15.5 3.5a2.5 2.5 0 0 1 5 0V6h1.5a1 1 0 0 1 1 1v3.5a2.5 2.5 0 0 0 0 5V19a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-1.5a2 2 0 0 0-4 0V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h1.5a2 2 0 0 0 0-4H3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h4.5a1 1 0 0 1 1 1v1a2 2 0 0 0 4 0V5a1 1 0 0 1 1-1z\"/></svg></i>', ar: 'المطابقة',            desc: 'اسحب كل مصطلح على تعريفه الصح',            gen: false },
    { id: 'memory', cover: './images/games/game-memory.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"7\" width=\"11\" height=\"14\" rx=\"2\"/><path d=\"M7 7V5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2\"/><path d=\"M6.5 12.5h4M6.5 16.5h4\"/></svg></i>', ar: 'كروت الذاكرة',        desc: 'اقلب الكروت ووصّل كل سؤال بإجابته',        gen: false },
    { id: 'tf', cover: './images/games/game-truefalse.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M8 7h13\"/><path d=\"M17 3l4 4-4 4\"/><path d=\"M16 17H3\"/><path d=\"M7 21l-4-4 4-4\"/></svg></i>', ar: 'صح ولا غلط',          desc: 'اسحب يمين أو شمال وابنِ كومبو',            gen: false },
    { id: 'falling', cover: './images/games/game-falling.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h12\"/><path d=\"M18 21H6\"/><path d=\"M7 3v3a5 5 0 0 0 5 5 5 5 0 0 0 5-5V3\"/><path d=\"M7 21v-3a5 5 0 0 1 5-5 5 5 0 0 1 5 5v3\"/></svg></i>', ar: 'الأسئلة اللي بتنزل',   desc: 'جاوب قبل ما السؤال ينزل',                  gen: false },
    { id: 'lecture', cover: './images/games/game-guess-lecture.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"11\" cy=\"11\" r=\"7\"/><path d=\"M21 21l-4.5-4.5\"/></svg></i>', ar: 'خمّن المحاضرة',       desc: '٣ كلمات مفتاحية وانت تعرف المحاضرة',       gen: false },
    { id: 'missing', cover: './images/games/game-missing-word.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"6\" cy=\"6\" r=\"2.4\"/><circle cx=\"6\" cy=\"18\" r=\"2.4\"/><path d=\"M8.2 7.6 20 19\"/><path d=\"M8.2 16.4 20 5\"/></svg></i>', ar: 'الكلمة المفقودة',      desc: 'جملة من المحاضرة ناقصة كلمة',              gen: false },
    { id: 'struct', cover: './images/games/game-order-structure.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"4\" width=\"8\" height=\"5\" rx=\"1\"/><rect x=\"13\" y=\"4\" width=\"8\" height=\"5\" rx=\"1\"/><rect x=\"3\" y=\"11\" width=\"8\" height=\"5\" rx=\"1\"/><rect x=\"13\" y=\"11\" width=\"8\" height=\"5\" rx=\"1\"/><rect x=\"8\" y=\"18\" width=\"8\" height=\"4\" rx=\"1\"/></svg></i>', ar: 'رتّب التركيب',         desc: 'رتّب المراحل أو أجزاء التركيب بالترتيب الصح', gen: true },
    { id: 'steps', cover: './images/games/game-order-steps.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 20h5v-5h5v-5h5V5\"/><path d=\"M3 20h2\"/></svg></i>', ar: 'رتّب الخطوات',        desc: 'رتّب خطوات pathway أو mechanism بالترتيب',  gen: true },
    { id: 'case', cover: './images/games/game-build-case.webp', icon: '<i class="g-ico-svg"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3v5a4 4 0 0 0 8 0V3\"/><path d=\"M10 12v3a5 5 0 0 0 10 0v-2\"/><circle cx=\"20\" cy=\"10\" r=\"2.2\"/></svg></i>', ar: 'بناء الحالة',         desc: 'مريض وأعراض، وكل اختيار بياخدك لمسار',     gen: true }
  ];

  var MODULES = [
    { id: 'all',   ar: 'كل المواد' },
    { id: 'med2',  ar: 'Medicine II' },
    { id: 'obs1',  ar: 'Obstetrics I' },
    { id: 'peds1', ar: 'Pediatrics I' }
  ];
  var MOD_NAME = { med2: 'Medicine II', obs1: 'Obstetrics I', peds1: 'Pediatrics I' };

  var QB_SUBJECTS = { med2: ['cardio', 'endo', 'neuro'], obs1: ['obs'], peds1: ['peds1', 'peds2'] };
  var AI_MODULE_KEYS = { med2: ['cardio', 'endo', 'neuro'], obs1: ['obs1'], peds1: ['peds1'] };

  var CAP_PER_TOPIC = Infinity; // every question in the range is playable

  // ---------------- storage ----------------
  var S = loadStore();

  function blankStore() {
    return { v: 1, stats: {}, prefs: {} };
  }

  function loadStore() {
    var s = blankStore();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          s.stats = (p.stats && typeof p.stats === 'object') ? p.stats : {};
          s.prefs = (p.prefs && typeof p.prefs === 'object') ? p.prefs : {};
        }
      }
    } catch (e) { }
    return s;
  }

  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(S)); } catch (e) { }
  }

  function statsFor(id) {
    var st = S.stats[id];
    if (!st || typeof st !== 'object') st = { best: 0, bestStreak: 0, plays: 0, last: 0 };
    return st;
  }

  function prefsFor(id) {
    var p = S.prefs[id];
    if (!p || typeof p !== 'object') p = { module: 'all', sel: [] };
    if (!p.module) p.module = 'all';
    if (!Array.isArray(p.sel)) p.sel = [];
    // sel = explicit lecture keys. Empty = every lecture in the module.
    // NONE_KEY (ticked-and-cleared) = nothing selected.
    return p;
  }

  // ---------------- small helpers ----------------
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function shuffle(a) {
    var arr = a.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function sample(arr, n) { return shuffle(arr).slice(0, n); }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function uniqBy(arr, fn) {
    var seen = {}, out = [];
    arr.forEach(function (x) {
      var k = fn(x);
      if (!seen[k]) { seen[k] = 1; out.push(x); }
    });
    return out;
  }

  function goodTerm(s) {
    s = String(s || '').trim();
    if (s.length < 12 || s.length > 88) return false;
    if (s.split(/\s+/).length < 2) return false;
    var digits = (s.match(/[0-9]/g) || []).length;
    if (digits / s.length > 0.28) return false;
    if (/^(true|false|none|all of the above)$/i.test(s)) return false;
    if (/^[0-9]/.test(s)) return false;
    return true;
  }

  function trimText(s, n) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (s.length <= n) return s;
    return s.slice(0, n - 1).replace(/[\s,;:.]+$/, '') + '…';
  }

  var SFX = { correct: './audio/games-correct.mp3', wrong: './audio/games-wrong.mp3' };
  var sfxEls = {};

  function sfxMuted() {
    if (S.sfxMuted === true) return true;
    if (typeof window.state !== 'undefined' && window.state && window.state.soundEnabled === false) return true;
    return false;
  }

  function playSfx(kind) {
    if (sfxMuted()) return;
    var src = SFX[kind];
    if (!src) return;
    try {
      var el = sfxEls[kind];
      if (!el) {
        el = new Audio(src);
        el.preload = 'auto';
        el.volume = 0.55;
        sfxEls[kind] = el;
      }
      el.currentTime = 0;
      var pr = el.play();
      if (pr && pr.catch) pr.catch(function () { });
    } catch (e) { }
  }

  function toggleSfx() {
    S.sfxMuted = !S.sfxMuted;
    saveStore();
    render();
    if (!S.sfxMuted) playSfx('correct');
  }

  function toast(msg) {
    var old = document.querySelector('.g-toast');
    if (old) old.remove();
    var d = document.createElement('div');
    d.className = 'g-toast';
    d.textContent = msg;
    document.body.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.remove(); }, 1600);
  }

  function arabicNum(n) {
    return String(n);
  }

  // ---------------- bank loading ----------------
  var bankCache = {};        // url -> parsed json
  var poolCache = {};        // module id -> { items: [], topics: [] }
  var genCache = { seq: null, cases: {} };

  function fetchJSON(url, keep) {
    if (bankCache[url]) return Promise.resolve(bankCache[url]);
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (keep) bankCache[url] = j;   // only small generated files stay cached
      return j;
    }).catch(function () { return null; });
  }

  function normFromQbank(mod, topicKey, topicTitle, q, idx) {
    if (!q || !Array.isArray(q.options) || q.options.length < 3) return null;
    if (typeof q.answer_index !== 'number' || q.answer_index < 0 || q.answer_index >= q.options.length) return null;
    var stem = String(q.stem || q.question || '').trim();
    if (stem.length < 12) return null;
    return {
      m: mod, tk: topicKey, t: topicTitle,
      q: stem,
      o: q.options.map(function (x) { return String(x == null ? '' : x).trim(); }),
      a: q.answer_index,
      e: trimText(q.explanation || '', 230),
      src: 'qb',
      uid: mod + '|' + topicKey + '|' + (q.id || idx)
    };
  }

  function normFromAi(mod, topicKey, topicTitle, q, idx) {
    if (!q || !q.o || typeof q.o !== 'object') return null;
    var letters = Object.keys(q.o);
    if (letters.length < 3) return null;
    var ans = String(q.a || '').trim().toUpperCase();
    var ai = letters.indexOf(ans);
    if (ai < 0) return null;
    var stem = String(q.q || '').trim();
    if (stem.length < 12) return null;
    return {
      m: mod, tk: topicKey, t: topicTitle,
      q: stem,
      o: letters.map(function (k) { return String(q.o[k] == null ? '' : q.o[k]).trim(); }),
      a: ai,
      e: trimText(q.e || '', 230),
      src: 'ai',
      uid: mod + '|' + topicKey + '|ai' + (q.n || idx)
    };
  }

  function pushTopic(topics, seen, mod, title) {
    var key = mod + '|' + title;
    if (!seen[key]) { seen[key] = 1; topics.push({ key: key, m: mod, title: title }); }
    return key;
  }

  function loadPool(mod) {
    if (poolCache[mod]) return Promise.resolve(poolCache[mod]);
    var mods = mod === 'all' ? ['med2', 'obs1', 'peds1'] : [mod];
    var items = [];
    var topics = [];
    var seen = {};
    var chain = Promise.resolve();

    mods.forEach(function (m) {
      (QB_SUBJECTS[m] || []).forEach(function (subj) {
        chain = chain.then(function () {
          return fetchJSON(QB + subj + '.json', false).then(function (d) {
            if (!d || !Array.isArray(d.chapters)) return;
            d.chapters.forEach(function (ch) {
              var title = String(ch.title || '—').trim();
              var key = pushTopic(topics, seen, m, title);
              var n = 0;
              (ch.questions || []).forEach(function (q, i) {
                if (n >= CAP_PER_TOPIC) return;
                var it = normFromQbank(m, key, title, q, i);
                if (it) { items.push(it); n++; }
              });
            });
          });
        });
      });
    });

    chain = chain.then(function () {
      return fetchJSON(QB + 'ai_bank.json', false).then(function (bank) {
        if (!Array.isArray(bank)) return;
        bank.forEach(function (mm) {
          var mid = null;
          Object.keys(AI_MODULE_KEYS).forEach(function (k) {
            if (AI_MODULE_KEYS[k].indexOf(mm.id) >= 0) mid = k;
          });
          if (!mid || mods.indexOf(mid) < 0) return;
          (mm.lectures || []).forEach(function (lec) {
            var title = String(lec.title || '—').trim();
            var key = pushTopic(topics, seen, mid, title);
            var n = 0;
            (lec.mcqs || []).forEach(function (q, i) {
              if (n >= CAP_PER_TOPIC) return;
              var it = normFromAi(mid, key, title, q, i);
              if (it) { items.push(it); n++; }
            });
          });
        });
      });
    });

    return chain.then(function () {
      var pool = { items: items, topics: topics };
      poolCache[mod] = pool;
      return pool;
    });
  }

  function loadGen(kind) {
    if (genCache[kind]) return Promise.resolve(genCache[kind]);
    return fetchJSON(GEN_SEQ, true).then(function (d) {
      genCache.seq = d || { items: [] };
      return genCache.seq;
    });
  }

  // cases ship as one file per module so a phone only downloads the one it needs
  function loadCases(module) {
    if (genCache.cases[module]) return Promise.resolve(genCache.cases[module]);
    var mods = module === 'all' ? ['med2', 'obs1', 'peds1'] : [module];
    return Promise.all(mods.map(function (m) { return fetchJSON('./games/cases-' + m + '.json', true); }))
      .then(function (list) {
        var cases = [];
        list.forEach(function (d) { if (d && d.cases) cases = cases.concat(d.cases); });
        var out = { v: 1, cases: cases };
        genCache.cases[module] = out;
        return out;
      });
  }

  // topics for a given module selection, in bank order
  function topicsFor(pool, mod) {
    return pool.topics.filter(function (t) { return mod === 'all' || t.m === mod; });
  }

  // ticked lectures -> lookup of keys; null means "every lecture in the module"
  var NONE_KEY = '__none__';
  function selSet(prefs) {
    if (!prefs.sel || !prefs.sel.length) return null;
    var m = {};
    prefs.sel.forEach(function (k) { m[k] = 1; });
    return m;
  }
  function pickedTopics(topics, prefs) {
    var want = selSet(prefs);
    if (!want) return topics.slice();
    return topics.filter(function (t) { return want[t.key]; });
  }
  function allTicked(prefs, topics) {
    return !selSet(prefs) || pickedTopics(topics, prefs).length >= topics.length;
  }

  function poolFor(pool, prefs) {
    var topics = topicsFor(pool, prefs.module);
    if (!topics.length) return { items: [], topics: topics, picked: [] };
    var picked = pickedTopics(topics, prefs);
    var keys = {};
    picked.forEach(function (t) { keys[t.key] = 1; });
    var items = pool.items.filter(function (it) { return keys[it.tk]; });
    return { items: items, topics: topics, picked: picked };
  }

  // ---------------- text helpers for games 5 & 6 ----------------
  var STOP = ('the a an and or of in on for with to from by as is are was were be been being that this these those it its ' +
    'which what when where who whom whose how why not no nor but if then than so such at into over under between within ' +
    'can may might must should would could will shall do does did done has have had having also more most less least very ' +
    'other others another each every both all any some few many much own same only just also than then there their them ' +
    'these those such because while during after before above below up down out off again further once here').split(' ');

  var STOP_SET = {};
  STOP.forEach(function (w) { STOP_SET[w] = 1; });

  function tokens(text) {
    var out = [];
    var re = /[A-Za-z][A-Za-z\-']{2,}/g;
    var m;
    while ((m = re.exec(String(text || '')))) {
      var w = m[0].toLowerCase().replace(/^[-']+|[-']+$/g, '');
      if (w.length < 4 || STOP_SET[w]) continue;
      out.push(w);
    }
    return out;
  }

  function sentenceList(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return [];
    var parts = t.split(/(?<=[.!?])\s+/);
    return parts.filter(function (s) { return s.length >= 55 && s.length <= 240; });
  }

  var GENERIC = ('patient patients case cases type types level levels increase increased decreases decreased ' +
    'normal abnormal common most least first second third study studies result results findings finding ' +
    'associated association caused causes cause risk risks high higher low lower early late large small ' +
    'usually typically commonly rarely often may can should must will also both either neither another ' +
    'which there their these those about above after again against because before being below between ' +
    'during before under while where when what with within without would could other others same such ' +
    'than then them this that from have has had were was are is not yes day days week weeks month months ' +
    'year years time times test tests level value values show shows shown seen present presents presented').split(' ').reduce(function (o, w) { o[w] = 1; return o; }, {});

  var kwCache = {};

  function keywordsForTopic(pool, topicKey, items) {
    if (kwCache[topicKey]) return kwCache[topicKey];
    var df = {};
    var tf = {};
    items.forEach(function (it) {
      var seen = {};
      tokens(it.q + ' ' + it.o.join(' ') + ' ' + it.e).forEach(function (w) {
        tf[w] = (tf[w] || 0) + 1;
        if (!seen[w]) { seen[w] = 1; df[w] = (df[w] || 0) + 1; }
      });
    });
    var nTopics = Math.max(2, pool.topics.length);
    var scored = Object.keys(tf).map(function (w) {
      var d = df[w] || 1;
      var idf = Math.log(1 + nTopics / (1 + d));
      return { w: w, s: (tf[w] || 1) * idf, len: w.length, share: d / nTopics };
    }).filter(function (x) {
      return x.len >= 5 && x.s > 0 && x.share <= 0.22 && !GENERIC[x.w];
    });
    scored.sort(function (a, b) { return b.s - a.s; });
    var out = scored.slice(0, 3).map(function (x) { return x.w; });
    kwCache[topicKey] = out;
    return out;
  }

  // =====================================================================
  //  RUNTIME (current run + view)
  // =====================================================================
  var root = null;
  var view = { name: 'home', game: null };
  var run = null;
  var timers = [];

  function clearTimers() {
    timers.forEach(function (t) { clearTimeout(t); clearInterval(t); cancelAnimationFrame(t); });
    timers = [];
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function every(fn, ms) { var t = setInterval(fn, ms); timers.push(t); return t; }

  function gameById(id) {
    for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i];
    return null;
  }

  function paneHidden() {
    var pane = document.getElementById('pane-games');
    return !pane || pane.classList.contains('hidden') || pane.offsetParent === null;
  }

  window.ArcanaGames = {
    ensure: function (pane) {
      if (!pane) return;
      root = pane.querySelector('.g-root');
      if (!root) {
        pane.innerHTML = '<div class="g-root"></div>';
        root = pane.querySelector('.g-root');
        render();
      }
    },
    stop: function () { clearTimers(); }
  };
  // =====================================================================
  //  VIEWS
  // =====================================================================
  function render() {
    if (!root) return;
    clearTimers();
    if (view.name === 'home') root.innerHTML = homeHTML();
    else if (view.name === 'setup') root.innerHTML = setupHTML();
    else if (view.name === 'play') { root.innerHTML = playShellHTML(); startCurrentGame(); }
    else if (view.name === 'result') root.innerHTML = resultHTML();
    bindShell();
  }

  function bestLine(id) {
    var st = statsFor(id);
    if (!st.plays) return '<span>لسه مالعبتش</span>';
    return '<span>أفضل نتيجة: <b>' + arabicNum(st.best) + '</b></span>' +
      '<span class="sep">·</span><span>أطول كومبو: <b>' + arabicNum(st.bestStreak) + '</b></span>';
  }

  function homeHTML() {
    var cards = GAMES.map(function (g) {
      return '' +
        '<div class="g-card">' +
        '<div class="g-cover"><img src="' + g.cover + '" alt="" width="700" height="393" loading="lazy" decoding="async"></div>' +
        '<span class="g-badge' + (g.gen ? ' gen' : '') + '">' + (g.gen ? 'متولّد من بنكك' : 'من بنكك') + '</span>' +
        '<div class="g-body">' +
        '<div class="g-head"><span class="g-ico">' + g.icon + '</span>' +
        '<h3 class="g-title">' + esc(g.ar) + '</h3></div>' +
        '<p class="g-desc">' + esc(g.desc) + '</p>' +
        '<div class="g-best">' + bestLine(g.id) + '</div>' +
        '<button class="g-play" data-open="' + g.id + '">العب دلوقتي</button>' +
        '</div></div>';
    }).join('');

    return '' +
      '<div class="g-shell">' +
      '<div class="g-hero">' +
      '<h2>🎮 ألعاب أركانا</h2>' +
      '<p>٩ ألعاب على أسئلة بنكك أنت — من الـQ-Bank والـAI Bank.<br>اختار المادة ونطاق المحاضرات والعب، ونتايجك بتتحفظ على جهازك.</p>' +
      '<p class="g-credit">فكرة الألعاب من الزميل إبراهيم فريد، القائد المشارك بالفرقة الثالثة — فادعوا له.</p>' +
      '<div class="g-pill">أحسن نتيجة وأطول كومبو لكل لعبة بيتحفظوا لوحدهم</div>' +
      '<div style="margin-top:10px"><button class="g-chip' + (S.sfxMuted ? '' : ' on') + '" data-sfx="1">' +
      (S.sfxMuted ? '🔇 صوت الإجابات مقفول' : '🔊 صوت الإجابات شغال') + '</button></div>' +
      '</div>' +
      '<div class="g-grid">' + cards + '</div>' +
      '</div>';
  }

  function genTopics(data, module) {
    var items = (data && (data.items || data.cases)) || [];
    var seen = {}, out = [];
    items.forEach(function (it) {
      if (module !== 'all' && it.m !== module) return;
      var k = it.m + '|' + it.t;
      if (!seen[k]) { seen[k] = 1; out.push({ key: k, m: it.m, title: it.t }); }
    });
    return out;
  }

  function genRangeKeys(data, prefs) {
    var topics = genTopics(data, prefs.module);
    if (!topics.length) return null;
    var want = selSet(prefs);
    if (!want) return null; // nothing ticked -> whole module
    var keys = {};
    topics.forEach(function (t) { if (want[t.key]) keys[t.key] = 1; });
    return keys;
  }

  function setupTopics() {
    if (view.genData) return genTopics(view.genData, view.prefs.module);
    if (view.pool) return topicsFor(view.pool, view.prefs.module);
    return [];
  }

  function setupHTML() {
    var g = gameById(view.game);
    if (!g) return homeHTML();
    var prefs = view.prefs = view.prefs || prefsFor(g.id);
    var loading = g.gen ? !view.genData : !view.pool;

    var modChips = MODULES.map(function (m) {
      return '<button class="g-chip' + (prefs.module === m.id ? ' on' : '') + '" data-gmod="' + m.id + '">' + esc(m.ar) + '</button>';
    }).join('');

    var topics = setupTopics();
    var want = selSet(prefs);
    var rows = topics.map(function (t) {
      var on = !want || !!want[t.key];
      return '<label class="g-lec' + (on ? ' on' : '') + '" data-lecrow="1">' +
        '<input type="checkbox" data-lec="' + esc(t.key) + '"' + (on ? ' checked' : '') + '>' +
        '<span class="g-lec-t">' + esc(t.title) + '</span></label>';
    }).join('');
    var ticked = pickedTopics(topics, prefs).length;

    var picker = !loading && topics.length
      ? '<span class="g-label">المحاضرات — علّم اللي عايز تلعب منه</span>' +
        '<div class="g-pick">' +
        '<input id="gLecSearch" class="g-search" type="text" placeholder="ابحث عن محاضرة…" autocomplete="off" spellcheck="false">' +
        '<div class="g-pick-tools">' +
        '<button class="g-mini" data-selall="1">تحديد الكل</button>' +
        '<button class="g-mini" data-selclr="1">مسح</button>' +
        '<span class="g-pick-n" id="gPickN">' + ticked + ' / ' + topics.length + ' محاضرة</span>' +
        '</div>' +
        '<div class="g-lec-list" id="gLecList">' + rows +
        '<div class="g-lec-none" id="gLecNone" style="display:none">مفيش محاضرة بالاسم ده.</div></div>' +
        '</div>'
      : '';

    var count = loading ? '' : '<div id="gCountBox">' + countNoteHTML() + '</div>';

    var genNote = g.gen
      ? '<div class="g-note">اللعبة دي مش موجودة في بنك الـMCQ، فاتولّدت من جُمل الشرح اللي في AI Bank نفسه — مفيش أي معلومة من بره بنكك.</div>'
      : '';

    return '' +
      '<div class="g-shell">' +
      '<div class="g-top">' +
      '<button class="g-x" data-home="1" title="رجوع">✕</button>' +
      '<div class="g-hd"><div class="t">' + g.icon + ' ' + esc(g.ar) + '</div><div class="s">' + esc(g.desc) + '</div></div>' +
      '</div>' +
      '<div class="g-panel g-light">' +
      '<h3>' + esc(g.ar) + '</h3>' +
      '<p class="sub">' + esc(g.desc) + '</p>' +
      '<span class="g-label">المادة</span>' +
      '<div class="g-chips">' + modChips + '</div>' +
      (loading
        ? '<div class="g-loading"><div class="spin"></div>بنجهّز الأسئلة…</div>'
        : picker + count) +
      genNote +
      '<button class="g-next" data-start="1" ' + (loading ? 'disabled' : '') + ' style="margin-top:16px">يلا نبدأ</button>' +
      '</div>' +
      '</div>';
  }

  function countNoteHTML() {
    var g = gameById(view.game);
    if (!g) return '';
    var topics = setupTopics();
    if (!topics.length) return '';
    var prefs = view.prefs;
    var ticked = pickedTopics(topics, prefs).length;
    var n = availableCount();
    var unit = g.gen ? 'سلسلة/حالة جاهزة' : 'سؤال';
    var head = allTicked(prefs, topics)
      ? 'في كل محاضرات المادة (' + topics.length + '): '
      : 'في الـ' + ticked + ' محاضرة اللي معلّمها: ';
    var html = '<div class="g-note">' + head + '<b>' + n + '</b> ' + unit + '.</div>';
    if (!n) {
      html += '<div class="g-note" style="border-color:#A855F7">مفيش حاجة في الاختيار ده. علّم محاضرات تانية أو دوس «تحديد الكل».</div>';
    } else if (n < 3 && g.gen) {
      html += '<div class="g-note" style="border-color:#A855F7">اللعبة دي متولّدة من شرح البنك، والاختيار ده مفيهوش شرح كفاية. علّم محاضرات أكتر أو جرّب «كل المواد».</div>';
    }
    return html;
  }

  function availableCount() {
    var g = gameById(view.game);
    var prefs = view.prefs;
    if (g.gen) {
      var data = view.genData || {};
      var arr = g.id === 'case' ? (data.cases || []) : (data.items || []);
      var keys = genRangeKeys(data, prefs);
      return arr.filter(function (it) {
        if (prefs.module !== 'all' && it.m !== prefs.module) return false;
        if (keys && !keys[it.m + '|' + it.t]) return false;
        if (g.id === 'case') return true;
        return g.id === 'struct' ? it.k === 'structure' : it.k === 'pathway';
      }).length;
    }
    if (!view.pool) return 0;
    var sel = poolFor(view.pool, prefs);
    return sel.items.length;
  }

  function playShellHTML() {
    var g = gameById(run.game);
    return '' +
      '<div class="g-shell">' +
      '<div class="g-top">' +
      '<button class="g-x" data-home="1" title="خروج">✕</button>' +
      '<div class="g-hd"><div class="t">' + g.icon + ' ' + esc(g.ar) + '</div>' +
      '<div class="s" id="g-sub">' + esc(MOD_NAME[run.module] || 'كل المواد') + '</div></div>' +
      '<div class="g-stats">' +
      '<div class="g-stat"><b id="g-score">0</b><span>نقط</span></div>' +
      '<div class="g-stat"><b id="g-streak">0</b><span>كومبو</span></div>' +
      '</div>' +
      '</div>' +
      '<div class="g-bar"><i id="g-progress"></i></div>' +
      '<div id="g-body"></div>' +
      '</div>';
  }

  function setProgress(done, total) {
    var el = document.getElementById('g-progress');
    if (el) el.style.width = Math.max(0, Math.min(100, total ? (done / total) * 100 : 0)) + '%';
  }

  function setScore() {
    var s = document.getElementById('g-score');
    var k = document.getElementById('g-streak');
    if (s) s.textContent = String(run.score);
    if (k) k.textContent = String(run.streak);
  }

  function setSub(txt) {
    var el = document.getElementById('g-sub');
    if (el) el.textContent = txt;
  }

  function body() { return document.getElementById('g-body'); }

  // ---------------- run lifecycle ----------------
  function newRun(gameId) {
    var prefs = prefsFor(gameId);
    run = {
      game: gameId, module: prefs.module, prefs: prefs,
      score: 0, streak: 0, maxStreak: 0,
      correct: 0, total: 0, mistakes: [],
      startedAt: Date.now()
    };
    return run;
  }

  function addCorrect(points) {
    playSfx('correct');
    run.score += points;
    run.streak += 1;
    run.correct += 1;
    run.total += 1;
    if (run.streak > run.maxStreak) run.maxStreak = run.streak;
    setScore();
  }

  function addWrong(mistake) {
    playSfx('wrong');
    run.streak = 0;
    run.total += 1;
    if (mistake) run.mistakes.push(mistake);
    setScore();
  }

  function finishRun() {
    clearTimers();
    var st = statsFor(run.game);
    var best = Math.max(st.best || 0, run.score);
    var bestStreak = Math.max(st.bestStreak || 0, run.maxStreak);
    S.stats[run.game] = {
      best: best, bestStreak: bestStreak,
      plays: (st.plays || 0) + 1,
      last: run.score,
      ok: (st.ok || 0) + (run.correct || 0),
      bad: (st.bad || 0) + Math.max(0, (run.total || 0) - (run.correct || 0)),
      at: Date.now()
    };
    saveStore();
    view.result = {
      game: run.game,
      score: run.score, best: best, newRecord: run.score > (st.best || 0),
      correct: run.correct, total: run.total, maxStreak: run.maxStreak,
      mistakes: run.mistakes.slice(0, 12)
    };
    view.name = 'result';
    render();
  }

  function resultHTML() {
    var r = view.result || { game: 'match', score: 0, best: 0, correct: 0, total: 0, maxStreak: 0, mistakes: [] };
    var g = gameById(r.game) || GAMES[0];
    var acc = r.total ? Math.round((r.correct / r.total) * 100) : 0;
    var msg = acc >= 85 ? 'وحش 🔥' : acc >= 60 ? 'شغل حلو 👏' : acc >= 35 ? 'كمّل وهتوصل 💪' : 'لسه في الأول، جرّب تاني 🌙';

    var wrong = '';
    if (r.mistakes.length) {
      wrong = '<div class="g-wrong"><h4>اللي غلطت فيه (' + r.mistakes.length + ')</h4>' +
        r.mistakes.map(function (m) {
          return '<div class="g-wrong-item">' +
            esc(trimText(m.q, 220)) +
            '<span class="fix">✔ ' + esc(trimText(m.right, 160)) + '</span>' +
            (m.why ? '<span class="why">' + esc(trimText(m.why, 260)) + '</span>' : '') +
            '</div>';
        }).join('') + '</div>';
    }

    return '' +
      '<div class="g-shell">' +
      '<div class="g-result">' +
      '<div class="lbl">' + g.icon + ' ' + esc(g.ar) + '</div>' +
      '<div class="score">' + r.score + '</div>' +
      '<div class="lbl">' + msg + '</div>' +
      (r.newRecord ? '<div class="g-rec">🏆 رقم جديد — أحسن نتيجة ليك في اللعبة دي</div>' : '') +
      '<div class="g-kpis">' +
      '<div class="g-kpi"><b>' + r.correct + '/' + r.total + '</b><span>صح</span></div>' +
      '<div class="g-kpi"><b>' + acc + '%</b><span>الدقة</span></div>' +
      '<div class="g-kpi"><b>' + r.maxStreak + '</b><span>أطول كومبو</span></div>' +
      '</div>' +
      '<div class="g-kpi" style="margin-top:8px"><b>' + r.best + '</b><span>أفضل نتيجة محفوظة</span></div>' +
      wrong +
      '<button class="g-next" data-again="1" style="margin-top:16px">العب تاني</button>' +
      '<button class="g-next ghost" data-home="1" style="margin-top:9px">رجوع للألعاب</button>' +
      '</div></div>';
  }

  // ---------------- shell wiring ----------------
  function bindShell() {
    if (!root) return;
    var pane = document.getElementById('pane-games');

    root.querySelectorAll('[data-open]').forEach(function (b) {
      b.addEventListener('click', function () {
        view.game = b.getAttribute('data-open');
        view.prefs = prefsFor(view.game);
        view.pool = null; view.genData = null;
        view.name = 'setup';
        render();
        prepareSetupData(view.game);
      });
    });

    root.querySelectorAll('[data-sfx]').forEach(function (b) {
      b.addEventListener('click', toggleSfx);
    });

    root.querySelectorAll('[data-gmod]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-gmod');
        var prefs = view.prefs;
        prefs.module = id;
        prefs.sel = [];           // new module starts with every lecture ticked
        S.prefs[view.game] = prefs;
        saveStore();
        view.pool = null; view.genData = null;
        render();
        prepareSetupData(view.game);
      });
    });

    var lecSearch = root.querySelector('#gLecSearch');
    if (lecSearch) lecSearch.addEventListener('input', function () {
      var q = lecSearch.value.trim().toLowerCase();
      var shown = 0;
      root.querySelectorAll('[data-lecrow]').forEach(function (row) {
        var t = (row.textContent || '').toLowerCase();
        var hit = !q || t.indexOf(q) !== -1;
        row.style.display = hit ? '' : 'none';
        if (hit) shown++;
      });
      var none = root.querySelector('#gLecNone');
      if (none) none.style.display = shown ? 'none' : '';
    });

    function refreshPick() {
      var prefs = view.prefs;
      S.prefs[view.game] = prefs;
      saveStore();
      var topics = setupTopics();
      var ticked = pickedTopics(topics, prefs).length;
      var pn = root.querySelector('#gPickN');
      if (pn) pn.textContent = ticked + ' / ' + topics.length + ' محاضرة';
      var box = root.querySelector('#gCountBox');
      if (box) box.innerHTML = countNoteHTML();
      var startBtn = root.querySelector('[data-start]');
      if (startBtn) startBtn.disabled = availableCount() < 1;
    }

    function visibleKeys() {
      var out = [];
      root.querySelectorAll('[data-lecrow]').forEach(function (row) {
        if (row.style.display === 'none') return;
        var cb = row.querySelector('[data-lec]');
        if (cb) out.push(cb.getAttribute('data-lec'));
      });
      return out;
    }

    root.querySelectorAll('[data-lec]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var key = cb.getAttribute('data-lec');
        var prefs = view.prefs;
        var topics = setupTopics();
        if (!selSet(prefs)) prefs.sel = topics.map(function (t) { return t.key; });
        prefs.sel = prefs.sel.filter(function (k) { return k !== NONE_KEY; });
        if (cb.checked) { if (prefs.sel.indexOf(key) === -1) prefs.sel.push(key); }
        else prefs.sel = prefs.sel.filter(function (k) { return k !== key; });
        if (!prefs.sel.length) prefs.sel = [NONE_KEY];
        if (prefs.sel.length >= topics.length && topics.length) prefs.sel = [];
        cb.parentNode.classList.toggle('on', cb.checked);
        refreshPick();
      });
    });

    var selAll = root.querySelector('[data-selall]');
    if (selAll) selAll.addEventListener('click', function () {
      var prefs = view.prefs;
      var keys = visibleKeys();
      var cur = prefs.sel.filter(function (k) { return k !== NONE_KEY; });
      keys.forEach(function (k) { if (cur.indexOf(k) === -1) cur.push(k); });
      prefs.sel = cur.length >= setupTopics().length ? [] : cur;
      S.prefs[view.game] = prefs;
      root.querySelectorAll('[data-lecrow]').forEach(function (row) {
        var cb = row.querySelector('[data-lec]');
        if (!cb) return;
        cb.checked = true;
        row.classList.add('on');
      });
      refreshPick();
    });

    var selClr = root.querySelector('[data-selclr]');
    if (selClr) selClr.addEventListener('click', function () {
      var prefs = view.prefs;
      prefs.sel = [NONE_KEY];
      S.prefs[view.game] = prefs;
      root.querySelectorAll('[data-lecrow]').forEach(function (row) {
        var cb = row.querySelector('[data-lec]');
        if (cb) cb.checked = false;
        row.classList.remove('on');
      });
      refreshPick();
    });

    root.querySelectorAll('[data-start]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        startGame(view.game);
      });
    });

    root.querySelectorAll('[data-home]').forEach(function (b) {
      b.addEventListener('click', function () {
        clearTimers();
        view.name = 'home'; view.game = null; view.result = null;
        render();
      });
    });

    root.querySelectorAll('[data-again]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = view.result ? view.result.game : view.game;
        view.game = id;
        view.prefs = prefsFor(id);
        view.pool = null; view.genData = null;
        view.name = 'setup';
        render();
        prepareSetupData(id);
      });
    });
  }

  function prepareSetupData(gameId) {
    var g = gameById(gameId);
    if (!g) return;
    var prefs = view.prefs || prefsFor(gameId);
    if (g.gen) {
      var p2 = g.id === 'case' ? loadCases(prefs.module) : loadGen('seq');
      p2.then(function (d) {
        if (view.name !== 'setup' || view.game !== gameId) return;
        view.genData = d;
        render();
      });
    } else {
      loadPool(prefs.module).then(function (pool) {
        if (view.name !== 'setup' || view.game !== gameId) return;
        view.pool = pool;
        render();
      });
    }
  }

  function startGame(gameId) {
    newRun(gameId);
    view.name = 'play';
    render();
  }

  function startCurrentGame() {
    var map = { match: startMatch, memory: startMemory, tf: startTf, falling: startFalling, lecture: startLecture, missing: startMissing, struct: startOrder, steps: startOrder, case: startCase };
    var fn = map[run.game];
    if (fn) fn();
  }

  function runPool() {
    var sel = poolFor(view.pool, run.prefs);
    return sel.items;
  }

  function runGen() {
    var g = gameById(run.game);
    var data = view.genData || {};
    var arr = g.id === 'case' ? (data.cases || []) : (data.items || []);
    var want = g.id === 'struct' ? 'structure' : 'pathway';
    var keys = genRangeKeys(data, run.prefs);
    return arr.filter(function (it) {
      if (run.module !== 'all' && it.m !== run.module) return false;
      if (keys && !keys[it.m + '|' + it.t]) return false;
      if (g.id === 'case') return true;
      return it.k === want;
    });
  }

  function noData(msg) {
    body().innerHTML = '<div class="g-panel"><h3>مفيش بيانات كفاية</h3>' +
      '<p class="sub">' + esc(msg) + '</p>' +
      '<button class="g-next" data-home="1">رجوع</button></div>';
    bindShell();
  }
  // =====================================================================
  //  1. المطابقة — drag each term onto its correct definition
  // =====================================================================
  function startMatch() {
    var pool = runPool();
    var usable = pool.filter(function (it) { return it.q.length <= 190 && goodTerm(it.o[it.a]); });
    if (usable.length < 8) usable = pool;
    if (usable.length < 8) { noData('محتاجين ٨ أسئلة على الأقل في النطاق ده.'); return; }

    var pairs = uniqBy(shuffle(usable), function (it) { return it.o[it.a].toLowerCase(); }).slice(0, 12);
    run.match = { pairs: pairs, board: 0, boards: Math.min(3, Math.floor(pairs.length / 4)), wrongHere: 0 };
    setSub('اسحب المصطلح على تعريفه');
    renderMatchBoard();
  }

  function renderMatchBoard() {
    var st = run.match;
    if (st.board >= st.boards) { finishRun(); return; }
    var slice = st.pairs.slice(st.board * 4, st.board * 4 + 4);
    st.terms = shuffle(slice.map(function (it, i) { return { it: it, i: i }; }));
    st.defs = shuffle(slice.map(function (it, i) { return { it: it, i: i }; }));
    st.matched = 0;
    st.selected = null;
    st.wrongHere = 0;

    var termsHTML = st.terms.map(function (t, k) {
      return '<div class="g-term" data-term="' + k + '">' + esc(trimText(t.it.o[t.it.a], 80)) + '</div>';
    }).join('');

    var defsHTML = st.defs.map(function (d, k) {
      return '<div class="g-def" data-def="' + k + '">' + esc(d.it.q) + '</div>';
    }).join('');

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">لوح ' + (st.board + 1) + ' / ' + st.boards + '</span>' +
      '<span class="g-tag">' + st.matched + ' / 4 اتوصلوا</span></div>' +
      '<div class="g-terms">' + termsHTML + '</div>' +
      '<div class="g-defs">' + defsHTML + '</div>';

    setProgress(st.board, st.boards);
    wireMatch();
  }

  function wireMatch() {
    var st = run.match;
    var terms = Array.prototype.slice.call(body().querySelectorAll('[data-term]'));
    var defs = Array.prototype.slice.call(body().querySelectorAll('[data-def]'));

    function select(k) {
      st.selected = k;
      terms.forEach(function (el, i) { el.classList.toggle('sel', i === k); });
    }

    function tryPair(k, dk) {
      if (k == null || st.selected == null && k == null) return;
      var term = st.terms[k], def = st.defs[dk];
      if (!term || !def || term.done) return;
      var defEl = defs[dk];
      if (term.i === def.i) {
        term.done = true;
        terms[k].classList.add('done');
        terms[k].classList.remove('sel');
        defEl.classList.add('ok');
        defEl.innerHTML = esc(def.it.q) + '<span class="paired">✔ ' + esc(trimText(term.it.o[term.it.a], 70)) + '</span>';
        st.selected = null;
        st.matched++;
        addCorrect(st.wrongHere ? 10 : 15);
        if (st.matched === 4) {
          st.board++;
          later(function () { renderMatchBoard(); }, 620);
        }
      } else {
        defEl.classList.add('no');
        later(function () { defEl.classList.remove('no'); }, 380);
        addWrong({ q: def.it.q, right: def.it.o[def.it.a], why: def.it.e });
        st.wrongHere++;
        toast('مش التعريف ده');
      }
    }

    terms.forEach(function (el, k) {
      el.addEventListener('click', function () {
        if (el.classList.contains('done')) return;
        if (st.selected === k) { st.selected = null; terms.forEach(function (x) { x.classList.remove('sel'); }); return; }
        select(k);
      });

      // pointer drag (phones + mouse)
      var drag = null;
      el.addEventListener('pointerdown', function (ev) {
        if (el.classList.contains('done')) return;
        drag = { x: ev.clientX, y: ev.clientY, moved: false, ghost: null };
        try { el.setPointerCapture(ev.pointerId); } catch (e) { }
      });
      el.addEventListener('pointermove', function (ev) {
        if (!drag) return;
        var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 8) {
          drag.moved = true;
          select(k);
          var gh = el.cloneNode(true);
          gh.className = 'g-term g-ghost';
          gh.style.width = el.offsetWidth + 'px';
          document.body.appendChild(gh);
          drag.ghost = gh;
        }
        if (drag.ghost) {
          drag.ghost.style.left = ev.clientX + 'px';
          drag.ghost.style.top = ev.clientY + 'px';
          var over = document.elementFromPoint(ev.clientX, ev.clientY);
          var target = over && over.closest ? over.closest('[data-def]') : null;
          defs.forEach(function (d) { d.classList.toggle('hover', d === target); });
        }
      });
      var finishDrag = function (ev) {
        if (!drag) return;
        var wasMoved = drag.moved;
        if (drag.ghost) drag.ghost.remove();
        defs.forEach(function (d) { d.classList.remove('hover'); });
        drag = null;
        if (!wasMoved) return;
        var over = document.elementFromPoint(ev.clientX, ev.clientY);
        var target = over && over.closest ? over.closest('[data-def]') : null;
        if (target) {
          var dk = Number(target.getAttribute('data-def'));
          tryPair(k, dk);
        }
      };
      el.addEventListener('pointerup', finishDrag);
      el.addEventListener('pointercancel', function () {
        if (drag && drag.ghost) drag.ghost.remove();
        drag = null;
      });
    });

    defs.forEach(function (el, dk) {
      el.addEventListener('click', function () {
        if (el.classList.contains('ok')) return;
        if (st.selected == null) { toast('اختار مصطلح الأول'); return; }
        tryPair(st.selected, dk);
      });
    });
  }

  // =====================================================================
  //  2. كروت الذاكرة — flip and match each question to its answer
  // =====================================================================
  function startMemory() {
    var pool = runPool();
    var usable = pool.filter(function (it) { return it.q.length <= 150 && goodTerm(it.o[it.a]); });
    if (usable.length < 8) usable = pool;
    if (usable.length < 8) { noData('محتاجين ٨ أسئلة على الأقل في النطاق ده.'); return; }
    run.memory = { pool: usable, board: 0, boards: 3 };
    setSub('اقلب كرتين — لو السؤال طلع مع إجابته يبقوا صح');
    renderMemoryBoard();
  }

  function renderMemoryBoard() {
    var st = run.memory;
    if (st.board >= st.boards) { finishRun(); return; }
    var pairs = uniqBy(shuffle(st.pool), function (it) { return it.o[it.a].toLowerCase(); }).slice(0, 4);
    var cards = [];
    pairs.forEach(function (it, i) {
      cards.push({ pair: i, kind: 'q', text: trimText(it.q, 120), item: it });
      cards.push({ pair: i, kind: 'a', text: trimText(it.o[it.a], 70), item: it });
    });
    st.cards = shuffle(cards);
    st.open = [];
    st.done = 0;
    st.lock = false;
    st.moves = 0;

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">لوح ' + (st.board + 1) + ' / ' + st.boards + '</span>' +
      '<span class="g-tag">' + st.done + ' / 4 جوّز</span></div>' +
      '<div class="g-mem">' + st.cards.map(function (c, k) {
        return '<div class="g-mcard" data-card="' + k + '">' +
          '<div class="back">✦</div>' +
          '<div class="face">' + esc(c.text) + '</div>' +
          '</div>';
      }).join('') + '</div>';
    setProgress(st.board, st.boards);
    wireMemory();
  }

  function wireMemory() {
    var st = run.memory;
    var els = Array.prototype.slice.call(body().querySelectorAll('[data-card]'));

    function flip(k) {
      var el = els[k];
      if (st.lock || el.classList.contains('open') || el.classList.contains('ok')) return;
      el.classList.add('open');
      st.open.push(k);
      if (st.open.length === 2) {
        var a = st.cards[st.open[0]], b = st.cards[st.open[1]];
        st.moves++;
        if (a.pair === b.pair && a.kind !== b.kind) {
          els[st.open[0]].classList.add('ok');
          els[st.open[1]].classList.add('ok');
          st.open = [];
          st.done++;
          addCorrect(14);
          var head = body().querySelector('.g-tag:nth-child(2)');
          if (head) head.textContent = st.done + ' / 4 جوّز';
          if (st.done === 4) {
            st.board++;
            later(function () { renderMemoryBoard(); }, 640);
          }
        } else {
          st.lock = true;
          addWrong({ q: b.kind === 'q' ? b.text : a.text, right: b.kind === 'q' ? b.item.o[b.item.a] : a.item.o[a.item.a], why: (b.item || a.item).e });
          later(function () {
            els.forEach(function (el) { el.classList.remove('open'); });
            st.open = [];
            st.lock = false;
          }, 780);
        }
      }
    }

    els.forEach(function (el, k) { el.addEventListener('click', function () { flip(k); }); });
  }

  // =====================================================================
  //  3. صح ولا غلط — swipe right / left, build a combo
  // =====================================================================
  function startTf() {
    var pool = runPool();
    if (pool.length < 6) { noData('محتاجين أسئلة أكتر في النطاق ده.'); return; }
    var picks = sample(pool, Math.min(14, pool.length));
    var items = picks.map(function (it, i) {
      var truth = i % 2 === 0;
      var right = it.o[it.a];
      var shown = right;
      if (!truth) {
        var wrongs = it.o.filter(function (o, k) { return k !== it.a; });
        shown = pick(wrongs);
      }
      return { item: it, claim: shown, truth: truth };
    });
    run.tf = { items: shuffle(items), idx: 0 };
    setSub('اسحب يمين = صح · شمال = غلط');
    renderTf();
  }

  function renderTf() {
    var st = run.tf;
    if (st.idx >= st.items.length) { finishRun(); return; }
    var cur = st.items[st.idx];
    setProgress(st.idx, st.items.length);

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">' + (st.idx + 1) + ' / ' + st.items.length + '</span>' +
      '<span class="g-tag">' + esc(cur.item.t) + '</span></div>' +
      '<div class="g-q" style="margin-bottom:10px">' + esc(cur.item.q) + '</div>' +
      '<div class="g-swipe-wrap">' +
      '<div class="g-swipe" id="g-swipe">' +
      '<div class="stamp yes">صح ✓</div><div class="stamp no">غلط ✕</div>' +
      '<div class="stmt">الإجابة الصح على السؤال ده هي:<br><b>' + esc(cur.claim) + '</b></div>' +
      '<div class="ask">اسحب يمين لو الكلام صح، شمال لو غلط</div>' +
      '</div></div>' +
      '<div class="g-tf-btns">' +
      '<button class="g-tf-btn yes" data-ans="1">صح ✓</button>' +
      '<button class="g-tf-btn no" data-ans="0">غلط ✕</button>' +
      '</div>' +
      '<div id="g-fb-slot"></div>';

    var card = document.getElementById('g-swipe');
    var answered = false;

    function answer(saidTrue) {
      if (answered) return;
      answered = true;
      var ok = saidTrue === cur.truth;
      if (ok) {
        addCorrect(10 + Math.min(20, run.streak * 2));
      } else {
        addWrong({ q: cur.item.q, right: cur.item.o[cur.item.a], why: cur.item.e });
      }
      var slot = document.getElementById('g-fb-slot');
      if (slot) {
        slot.innerHTML = '<div class="g-fb ' + (ok ? 'ok' : 'no') + '">' +
          '<span class="h">' + (ok ? 'صح 👌' : 'غلط') + '</span>' +
          (ok ? '' : 'الإجابة الصح: <b>' + esc(cur.claim === cur.item.o[cur.item.a] ? 'الكلام اللي فوق صح' : cur.item.o[cur.item.a]) + '</b>') +
          (cur.item.e ? '<div style="margin-top:6px">' + esc(trimText(cur.item.e, 260)) + '</div>' : '') +
          '</div><button class="g-next" id="g-tf-next">اللي بعده</button>';
        var nb = document.getElementById('g-tf-next');
        if (nb) nb.addEventListener('click', function () { st.idx++; renderTf(); });
      }
      card.style.transform = 'translateX(' + (saidTrue ? 40 : -40) + '%) rotate(' + (saidTrue ? 8 : -8) + 'deg)';
      card.style.opacity = '0.25';
    }

    body().querySelectorAll('[data-ans]').forEach(function (b) {
      b.addEventListener('click', function () { answer(b.getAttribute('data-ans') === '1'); });
    });

    // drag
    var drag = null;
    card.addEventListener('pointerdown', function (ev) {
      if (answered) return;
      drag = { x: ev.clientX, dx: 0 };
      card.classList.add('drag');
      try { card.setPointerCapture(ev.pointerId); } catch (e) { }
    });
    card.addEventListener('pointermove', function (ev) {
      if (!drag || answered) return;
      drag.dx = ev.clientX - drag.x;
      card.style.transform = 'translateX(' + drag.dx + 'px) rotate(' + (drag.dx / 18) + 'deg)';
      var yes = card.querySelector('.stamp.yes'), no = card.querySelector('.stamp.no');
      if (yes) yes.style.opacity = drag.dx > 25 ? Math.min(1, drag.dx / 110) : 0;
      if (no) no.style.opacity = drag.dx < -25 ? Math.min(1, -drag.dx / 110) : 0;
    });
    var end = function () {
      if (!drag || answered) { drag = null; return; }
      var dx = drag.dx;
      drag = null;
      card.classList.remove('drag');
      if (Math.abs(dx) > 80) { answer(dx > 0); return; }
      card.style.transform = '';
      var yes = card.querySelector('.stamp.yes'), no = card.querySelector('.stamp.no');
      if (yes) yes.style.opacity = 0;
      if (no) no.style.opacity = 0;
    };
    card.addEventListener('pointerup', end);
    card.addEventListener('pointercancel', end);
  }
  // =====================================================================
  //  4. الأسئلة اللي بتنزل — answer before the question drops
  // =====================================================================
  function startFalling() {
    var pool = runPool().filter(function (it) { return it.q.length <= 230; });
    if (pool.length < 6) pool = runPool();
    if (pool.length < 6) { noData('محتاجين أسئلة أكتر في النطاق ده.'); return; }
    var n = Math.min(10, pool.length);
    run.falling = { items: sample(pool, n), idx: 0 };
    setSub('جاوب قبل ما الكارت يوصل لآخر الشاشة');
    renderFalling();
  }

  function renderFalling() {
    var st = run.falling;
    if (st.idx >= st.items.length) { finishRun(); return; }
    var it = st.items[st.idx];
    var dur = Math.max(4200, 11000 - st.idx * 700);
    setProgress(st.idx, st.items.length);

    var opts = it.o.map(function (o, k) {
      return '<button class="g-opt" data-k="' + k + '">' + esc(o) + '</button>';
    }).join('');

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">' + (st.idx + 1) + ' / ' + st.items.length + '</span>' +
      '<span class="g-tag">السرعة ' + Math.round(11000 / dur * 10) / 10 + '×</span></div>' +
      '<div class="g-fall" id="g-fall"><div class="line"></div>' +
      '<div class="g-fall-card" id="g-fall-card"><span class="k">السؤال بينزل…</span>' + esc(it.q) + '</div>' +
      '</div>' +
      '<div class="g-opts">' + opts + '</div>' +
      '<div id="g-fb-slot"></div>';

    var box = document.getElementById('g-fall');
    var card = document.getElementById('g-fall-card');
    var answered = false;
    var t0 = performance.now();
    var paused = 0;
    var raf = null;

    function stop() { if (raf) cancelAnimationFrame(raf); raf = null; }

    function step(now) {
      if (answered) return;
      if (paneHidden()) { t0 += now - (step._last || now); }
      step._last = now;
      var H = box.clientHeight, CH = card.offsetHeight;
      var span = Math.max(40, H - CH - 6);
      var p = Math.min(1, (now - t0) / dur);
      card.style.transform = 'translateY(' + (p * span) + 'px)';
      if (p >= 1) { missed(); return; }
      raf = requestAnimationFrame(step);
    }
    timers.push(0);
    raf = requestAnimationFrame(step);

    function missed() {
      if (answered) return;
      answered = true;
      stop();
      addWrong({ q: it.q, right: it.o[it.a], why: it.e });
      feedback(false, 'السؤال نزل قبل ما تجاوب');
    }

    function feedback(ok, extra) {
      var slot = document.getElementById('g-fb-slot');
      if (!slot) return;
      slot.innerHTML = '<div class="g-fb ' + (ok ? 'ok' : 'no') + '">' +
        '<span class="h">' + (ok ? 'جاوبت في الوقت 👌' : 'فاتك') + '</span>' +
        (extra ? '<div>' + esc(extra) + '</div>' : '') +
        '<div style="margin-top:6px">الإجابة الصح: <b>' + esc(it.o[it.a]) + '</b></div>' +
        (it.e ? '<div style="margin-top:5px">' + esc(trimText(it.e, 240)) + '</div>' : '') +
        '</div><button class="g-next" id="g-fall-next">اللي بعده</button>';
      var nb = document.getElementById('g-fall-next');
      if (nb) nb.addEventListener('click', function () { st.idx++; renderFalling(); });
    }

    body().querySelectorAll('[data-k]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        stop();
        var k = Number(b.getAttribute('data-k'));
        var ok = k === it.a;
        if (ok) {
          b.classList.add('ok');
          var left = Math.max(0, 1 - (performance.now() - t0) / dur);
          addCorrect(10 + Math.round(left * 15));
          feedback(true, '');
        } else {
          b.classList.add('no');
          var right = body().querySelector('[data-k="' + it.a + '"]');
          if (right) right.classList.add('ok');
          addWrong({ q: it.q, right: it.o[it.a], why: it.e });
          feedback(false, '');
        }
        body().querySelectorAll('[data-k]').forEach(function (x) { x.disabled = true; });
      });
    });
  }

  // =====================================================================
  //  5. خمّن المحاضرة — three keywords, name the lecture
  // =====================================================================
  function startLecture() {
    var pool = runPool();
    var byTopic = {};
    pool.forEach(function (it) {
      (byTopic[it.tk] = byTopic[it.tk] || { key: it.tk, title: it.t, items: [] }).items.push(it);
    });
    var topics = Object.keys(byTopic).map(function (k) { return byTopic[k]; })
      .filter(function (t) { return t.items.length >= 3; });

    var rounds = [];
    var shuffledTopics = shuffle(topics);
    for (var i = 0; i < shuffledTopics.length && rounds.length < 10; i++) {
      var t = shuffledTopics[i];
      var kws = keywordsForTopic(view.pool || { topics: pool.topics }, t.key, t.items);
      if (kws.length < 3) continue;
      rounds.push({ topic: t, kws: kws });
    }
    if (rounds.length < 3) { noData('مفيش كلمات مفتاحية كفاية في النطاق ده. جرّب «كل المواد».'); return; }

    run.lecture = { rounds: rounds, idx: 0, titles: topics.map(function (t) { return t.title; }) };
    setSub('٣ كلمات مفتاحية — اختار المحاضرة');
    renderLecture();
  }

  function renderLecture() {
    var st = run.lecture;
    if (st.idx >= st.rounds.length) { finishRun(); return; }
    var cur = st.rounds[st.idx];
    setProgress(st.idx, st.rounds.length);

    var others = uniqBy(shuffle(st.titles.filter(function (t) { return t !== cur.topic.title; })), function (x) { return x; });
    var options = shuffle([cur.topic.title].concat(others.slice(0, 3)));

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">' + (st.idx + 1) + ' / ' + st.rounds.length + '</span>' +
      '<span class="g-tag gen">الكلمات من بنكك</span></div>' +
      '<div class="g-q ar" style="text-align:center">' +
      '<div style="font-size:12px;color:#F3CB80;font-weight:800;margin-bottom:8px">الكلمات المفتاحية</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">' +
      cur.kws.map(function (k) {
        return '<span style="direction:ltr;font-weight:800;font-size:15px;padding:8px 14px;border-radius:999px;background:rgba(243,203,128,0.18);border:1px solid rgba(243,203,128,0.4);color:#FFEBC2">' + esc(k) + '</span>';
      }).join('') +
      '</div><div style="margin-top:10px;font-size:12px;color:#C9BCE2">المحاضرة دي إيه؟</div>' +
      '</div>' +
      '<div class="g-opts">' + options.map(function (o) {
        return '<button class="g-opt ar" data-t="' + esc(o) + '" style="text-align:right">' + esc(o) + '</button>';
      }).join('') + '</div>' +
      '<div id="g-fb-slot"></div>';

    var answered = false;
    body().querySelectorAll('[data-t]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var ok = b.getAttribute('data-t') === cur.topic.title;
        if (ok) { b.classList.add('ok'); addCorrect(12); }
        else {
          b.classList.add('no');
          var right = Array.prototype.slice.call(body().querySelectorAll('[data-t]')).filter(function (x) {
            return x.getAttribute('data-t') === cur.topic.title;
          })[0];
          if (right) right.classList.add('ok');
          addWrong({ q: 'الكلمات: ' + cur.kws.join(' · '), right: cur.topic.title, why: '' });
        }
        var slot = document.getElementById('g-fb-slot');
        if (slot) {
          slot.innerHTML = '<div class="g-fb ' + (ok ? 'ok' : 'no') + '">' +
            '<span class="h">' + (ok ? 'صح 👌' : 'المحاضرة كانت: ' + esc(cur.topic.title)) + '</span>' +
            'الكلمات دي متجمّعة من أسئلة وشرح المحاضرة نفسها.</div>' +
            '<button class="g-next" id="g-lec-next">اللي بعده</button>';
          var nb = document.getElementById('g-lec-next');
          if (nb) nb.addEventListener('click', function () { st.idx++; renderLecture(); });
        }
      });
    });
  }

  // =====================================================================
  //  6. الكلمة المفقودة — a sentence from the lecture with one word missing
  // =====================================================================
  function startMissing() {
    var pool = runPool();
    var rows = [];
    var wordBank = [];
    pool.forEach(function (it) {
      tokens(it.q + ' ' + it.o.join(' ') + ' ' + it.e).forEach(function (w) { wordBank.push(w); });
    });
    wordBank = uniqBy(wordBank, function (w) { return w; });

    var shuffled = shuffle(pool);
    for (var i = 0; i < shuffled.length && rows.length < 10; i++) {
      var it = shuffled[i];
      var sents = sentenceList(it.e);
      if (!sents.length) continue;
      var sent = pick(sents);
      var cands = tokens(sent).filter(function (w) { return w.length >= 6 && !GENERIC[w]; });
      if (!cands.length) continue;
      var ans = cands.sort(function (a, b) { return b.length - a.length; })[0];
      if (cands.length > 1) ans = pick(cands.slice(0, Math.min(3, cands.length)));
      var re = new RegExp('\\b' + ans.replace(/[-']/g, '.') + '\\b', 'i');
      if (!re.test(sent)) continue;
      var localBank = [];
      pool.forEach(function (o) {
        if (o.tk !== it.tk) return;
        tokens(o.q + ' ' + o.o.join(' ') + ' ' + o.e).forEach(function (w) { localBank.push(w); });
      });
      var near = uniqBy(localBank.filter(function (w) {
        return w !== ans && !GENERIC[w] && Math.abs(w.length - ans.length) <= 5;
      }), function (w) { return w; });
      var far = uniqBy(wordBank.filter(function (w) {
        return w !== ans && !GENERIC[w] && Math.abs(w.length - ans.length) <= 5;
      }), function (w) { return w; });
      var distractors = shuffle(near).slice(0, 3);
      if (distractors.length < 3) {
        shuffle(far).forEach(function (w) {
          if (distractors.length < 3 && distractors.indexOf(w) < 0) distractors.push(w);
        });
      }
      if (distractors.length < 3) continue;
      rows.push({
        item: it,
        masked: sent.replace(re, '＿＿＿＿'),
        answer: ans,
        options: shuffle([ans].concat(distractors))
      });
    }
    if (rows.length < 3) { noData('مفيش جُمل شرح كفاية في النطاق ده. جرّب «كل المواد».'); return; }
    run.missing = { rows: rows, idx: 0 };
    setSub('جملة من شرح المحاضرة — كمّل الكلمة');
    renderMissing();
  }

  function renderMissing() {
    var st = run.missing;
    if (st.idx >= st.rows.length) { finishRun(); return; }
    var cur = st.rows[st.idx];
    setProgress(st.idx, st.rows.length);

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag">' + (st.idx + 1) + ' / ' + st.rows.length + '</span>' +
      '<span class="g-tag">' + esc(trimText(cur.item.t, 44)) + '</span></div>' +
      '<div class="g-q">' + esc(cur.masked) + '</div>' +
      '<div class="g-opts">' + cur.options.map(function (o) {
        return '<button class="g-opt" data-w="' + esc(o) + '">' + esc(o) + '</button>';
      }).join('') + '</div>' +
      '<div id="g-fb-slot"></div>';

    var answered = false;
    body().querySelectorAll('[data-w]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var ok = b.getAttribute('data-w') === cur.answer;
        if (ok) { b.classList.add('ok'); addCorrect(12); }
        else {
          b.classList.add('no');
          Array.prototype.slice.call(body().querySelectorAll('[data-w]')).forEach(function (x) {
            if (x.getAttribute('data-w') === cur.answer) x.classList.add('ok');
          });
          addWrong({ q: cur.masked, right: cur.answer, why: '' });
        }
        var slot = document.getElementById('g-fb-slot');
        if (slot) {
          slot.innerHTML = '<div class="g-fb ' + (ok ? 'ok' : 'no') + '">' +
            '<span class="h">' + (ok ? 'صح 👌' : 'الكلمة كانت: ' + esc(cur.answer)) + '</span>' +
            esc(trimText(cur.item.e, 300)) +
            '</div><button class="g-next" id="g-miss-next">اللي بعده</button>';
          var nb = document.getElementById('g-miss-next');
          if (nb) nb.addEventListener('click', function () { st.idx++; renderMissing(); });
        }
      });
    });
  }
  // =====================================================================
  //  7 & 8. رتّب التركيب / رتّب الخطوات — put the steps in the right order
  // =====================================================================
  function startOrder() {
    var items = runGen();
    if (items.length < 3) {
      noData('النطاق ده مفيهوش شرح كفاية للعبة دي. اللعبة بتتولّد من جُمل الشرح في بنكك، فجرّب «كل المواد» أو وسّع نطاق المحاضرات.');
      return;
    }
    var g = gameById(run.game);
    run.order = { items: sample(items, Math.min(4, items.length)), idx: 0 };
    setSub(g.id === 'struct' ? 'رتّب المراحل بالترتيب الصح' : 'رتّب الخطوات بالترتيب الصح');
    renderOrder();
  }

  function renderOrder() {
    var st = run.order;
    if (st.idx >= st.items.length) { finishRun(); return; }
    var it = st.items[st.idx];
    var correct = it.s.slice();
    var shuffled = shuffle(correct.map(function (s, i) { return { s: s, i: i }; }));
    var placed = [];
    var answered = false;
    setProgress(st.idx, st.items.length);

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag gen">متولّد من بنكك</span>' +
      '<span class="g-tag">' + esc(trimText(it.t, 40)) + '</span></div>' +
      (it.p ? '<div class="g-q" style="margin-bottom:10px">' + esc(it.p) + '</div>' : '') +
      '<div class="g-order" id="g-slots">' + correct.map(function (_, i) {
        return '<div class="g-slot empty" data-slot="' + i + '"><span class="n">' + (i + 1) + '</span><span class="txt" style="color:#9F92B8">اضغط الخطوة تحت</span></div>';
      }).join('') + '</div>' +
      '<div class="g-bank" id="g-bank">' + shuffled.map(function (c, k) {
        return '<div class="g-step" data-step="' + k + '">' + esc(c.s) + '</div>';
      }).join('') + '</div>' +
      '<div id="g-fb-slot"></div>';

    var slotEls = Array.prototype.slice.call(body().querySelectorAll('[data-slot]'));
    var stepEls = Array.prototype.slice.call(body().querySelectorAll('[data-step]'));

    function paintSlots() {
      slotEls.forEach(function (el, i) {
        var txt = el.querySelector('.txt');
        if (placed[i] == null) {
          el.classList.add('empty');
          el.classList.remove('ok', 'no');
          txt.textContent = 'اضغط الخطوة تحت';
          txt.style.color = '#9F92B8';
        } else {
          el.classList.remove('empty');
          txt.textContent = shuffled[placed[i]].s;
          txt.style.color = '#F2EBFF';
        }
      });
    }

    function check() {
      if (answered) return;
      answered = true;
      var allOk = true;
      slotEls.forEach(function (el, i) {
        var ok = shuffled[placed[i]].i === i;
        el.classList.add(ok ? 'ok' : 'no');
        if (!ok) allOk = false;
      });
      if (allOk) addCorrect(20);
      else addWrong({ q: it.p || it.t, right: correct.join(' → '), why: '' });

      var slot = document.getElementById('g-fb-slot');
      if (slot) {
        slot.innerHTML = '<div class="g-fb ' + (allOk ? 'ok' : 'no') + '">' +
          '<span class="h">' + (allOk ? 'ترتيب مظبوط 👌' : 'الترتيب الصح') + '</span>' +
          correct.map(function (s, i) { return (i + 1) + '. ' + esc(s); }).join('<br>') +
          '<div style="margin-top:7px;color:#C9BCE2;font-size:11px">من: ' + esc(it.t) + '</div>' +
          '</div><button class="g-next" id="g-ord-next">اللي بعده</button>';
        var nb = document.getElementById('g-ord-next');
        if (nb) nb.addEventListener('click', function () { st.idx++; renderOrder(); });
      }
    }

    stepEls.forEach(function (el, k) {
      el.addEventListener('click', function () {
        if (answered || el.classList.contains('used')) return;
        if (placed.length >= correct.length) return;
        placed.push(k);
        el.classList.add('used');
        el.style.opacity = '0.35';
        el.style.pointerEvents = 'none';
        paintSlots();
        if (placed.length === correct.length) later(check, 320);
      });
    });

    slotEls.forEach(function (el, i) {
      el.addEventListener('click', function () {
        if (answered || placed[i] == null) return;
        var k = placed[i];
        placed.splice(i, 1);
        stepEls[k].classList.remove('used');
        stepEls[k].style.opacity = '';
        stepEls[k].style.pointerEvents = '';
        paintSlots();
      });
    });
  }

  // =====================================================================
  //  9. بناء الحالة — a patient, and every choice walks a path
  // =====================================================================
  function startCase() {
    var cases = runGen();
    if (!cases.length) { noData('مفيش حالات في النطاق ده. جرّب «كل المواد».'); return; }
    run.caseRun = { cases: sample(cases, Math.min(3, cases.length)), idx: 0, node: 0 };
    setSub('كل إجابة صح بتفتح الخطوة اللي بعدها');
    renderCaseNode();
  }

  function renderCaseNode() {
    var st = run.caseRun;
    if (st.idx >= st.cases.length) { finishRun(); return; }
    var c = st.cases[st.idx];
    var node = c.nodes[st.node];
    var answered = false;
    setProgress(st.idx + (st.node / Math.max(1, c.nodes.length)), st.cases.length);

    body().innerHTML =
      '<div class="g-meta"><span class="g-tag gen">متولّد من بنكك</span>' +
      '<span class="g-tag">حالة ' + (st.idx + 1) + ' / ' + st.cases.length + '</span>' +
      '<span class="g-tag">خطوة ' + (st.node + 1) + ' / ' + c.nodes.length + '</span>' +
      '<span class="g-tag">' + esc(trimText(c.t, 34)) + '</span></div>' +
      '<div class="g-q" style="margin-bottom:11px">' + esc(node.q) + '</div>' +
      '<div>' + node.o.map(function (o, k) {
        return '<button class="g-case-opt" data-o="' + k + '">' + esc(o) + '</button>';
      }).join('') + '</div>' +
      '<div id="g-fb-slot"></div>';

    body().querySelectorAll('[data-o]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (answered) return;
        answered = true;
        var k = Number(b.getAttribute('data-o'));
        var ok = k === node.a;
        body().querySelectorAll('[data-o]').forEach(function (x) { x.disabled = true; });
        if (ok) {
          b.classList.add('ok');
          addCorrect(15);
          var last = st.node >= c.nodes.length - 1;
          if (last) run.score += 10;
          var slot = document.getElementById('g-fb-slot');
          if (slot) {
            slot.innerHTML = '<div class="g-fb ok"><span class="h">' +
              (last ? 'الحالة اتحلّت 🎉' : 'صح — كمّل الحالة') + '</span>' +
              esc(trimText(node.e, 240)) + '</div>' +
              '<button class="g-next" id="g-case-next">' + (last ? 'الحالة اللي بعدها' : 'الخطوة اللي بعدها') + '</button>';
            var nb = document.getElementById('g-case-next');
            if (nb) nb.addEventListener('click', function () {
              if (last) { st.idx++; st.node = 0; renderCaseNode(); }
              else { st.node++; renderCaseNode(); }
            });
          }
        } else {
          b.classList.add('no');
          Array.prototype.slice.call(body().querySelectorAll('[data-o]')).forEach(function (x) {
            if (Number(x.getAttribute('data-o')) === node.a) x.classList.add('ok');
          });
          addWrong({ q: node.q, right: node.o[node.a], why: node.e });
          var slot2 = document.getElementById('g-fb-slot');
          if (slot2) {
            slot2.innerHTML = '<div class="g-fb no"><span class="h">المسار ده غلط</span>' +
              'الإجابة الصح: <b>' + esc(node.o[node.a]) + '</b>' +
              (node.e ? '<div style="margin-top:6px">' + esc(trimText(node.e, 260)) + '</div>' : '') +
              '</div><button class="g-next" id="g-case-next">الحالة اللي بعدها</button>';
            var nb2 = document.getElementById('g-case-next');
            if (nb2) nb2.addEventListener('click', function () { st.idx++; st.node = 0; renderCaseNode(); });
          }
        }
      });
    });
  }

})();

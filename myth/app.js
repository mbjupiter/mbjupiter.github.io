/* 신화 한 조각 — 앱 로직 (빌드 없이 도는 순수 JS) */
(function () {
  "use strict";

  var TOTAL = MYTHS.length;
  var KEY = "myth.v1";

  var CATS = {
    gods: { label: "신들의 세계", emoji: "⚡", cls: "gods", badge: "", air: "세계가 열리고, 신들이 제자리를 잡은 이야기." },
    heroes: { label: "영웅과 모험", emoji: "⚔️", cls: "heroes", badge: "terra", air: "신과 인간 사이에서, 불가능한 일에 나선 사람들." },
    love: { label: "사랑과 비극", emoji: "🌹", cls: "love", badge: "rose", air: "마음이 만든 일과, 그 일이 남긴 상처." },
    words: { label: "어원·별자리", emoji: "✨", cls: "words", badge: "olive", air: "오늘 쓰는 말과 밤하늘에 남은 신화." }
  };

  /* ── 저장 ─────────────────────────────────────────── */
  var state = {
    read: [],
    marks: [],
    best: 0,
    last: null,
    theme: null,
    pos: {}
  };

  function isId(v) { return typeof v === "number" && v >= 1 && v <= TOTAL; }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (Array.isArray(s.read)) state.read = s.read.filter(isId);
      if (Array.isArray(s.marks)) state.marks = s.marks.filter(isId);
      if (typeof s.best === "number") state.best = s.best;
      if (isId(s.last)) state.last = s.last;
      if (s.theme === "dark" || s.theme === "light") state.theme = s.theme;
      if (s.pos && typeof s.pos === "object") {
        Object.keys(s.pos).forEach(function (k) {
          var id = Number(k), y = Number(s.pos[k]);
          if (isId(id) && y >= 0) state.pos[id] = y;
        });
      }
    } catch (e) { /* 저장값이 깨져도 앱은 열린다 */ }
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    }, 80);
  }

  function has(list, id) { return list.indexOf(id) !== -1; }

  function storyOf(id) {
    for (var i = 0; i < TOTAL; i++) if (MYTHS[i].id === id) return MYTHS[i];
    return null;
  }

  /* ── 날짜 ─────────────────────────────────────────── */
  var WEEK = ["일", "월", "화", "수", "목", "금", "토"];

  function todayText() {
    var d = new Date();
    return d.getFullYear() + "년 " + (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + WEEK[d.getDay()] + "요일";
  }

  function dayIndex() {
    var d = new Date();
    var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    return ((n % TOTAL) + TOTAL) % TOTAL;
  }

  function readMinutes(s) {
    var chars = 0;
    (s.body || []).forEach(function (b) { chars += (b.p || b.q || b.h || "").length; });
    return Math.max(1, Math.round(chars / 400));
  }

  /* ── 공통 ─────────────────────────────────────────── */
  var view = document.getElementById("view");
  var toastEl = null, toastTimer = null;

  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2000);
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function catBadge(s) {
    var c = CATS[s.cat];
    return '<span class="badge ' + c.badge + '">' + c.emoji + " " + esc(c.label) + "</span>";
  }

  function markRead(id) {
    if (!has(state.read, id)) {
      state.read.push(id);
      state.read.sort(function (a, b) { return a - b; });
    }
    state.last = id;
    save();
  }

  /* 스크롤 위치 — 읽던 자리로 돌아온다 */
  var cur = null;
  function savePos() {
    if (!cur) return;
    var y = Math.round(window.scrollY || window.pageYOffset || 0);
    if (y > 0) state.pos[cur] = y;
    else delete state.pos[cur];
    save();
  }
  var posTimer = null;
  window.addEventListener("scroll", function () {
    if (!cur) return;
    clearTimeout(posTimer);
    posTimer = setTimeout(savePos, 160);
  }, { passive: true });

  /* ── 오늘 ─────────────────────────────────────────── */
  function renderToday() {
    var s = MYTHS[dayIndex()];
    var pct = Math.round((state.read.length / TOTAL) * 100);
    var last = state.last ? storyOf(state.last) : null;
    if (last && last.id === s.id) last = null;

    var cats = Object.keys(CATS).map(function (k) {
      var n = MYTHS.filter(function (x) { return x.cat === k; }).length;
      var c = CATS[k];
      return '<a class="cat-card cat-' + c.cls + '" href="#/list/cat/' + k + '">' +
        '<span class="cat-emoji">' + c.emoji + "</span>" +
        "<b>" + esc(c.label) + "</b>" +
        "<small><b>" + n + "편</b> · " + esc(c.air) + "</small>" +
      "</a>";
    }).join("");

    view.innerHTML =
      '<div class="today-date">🌙 <b>' + todayText() + "</b></div>" +

      '<section class="hero">' +
        '<div class="hero-emoji">' + s.emoji + "</div>" +
        '<div class="hero-meta">' +
          '<span class="badge kicker">오늘의 이야기</span>' +
          '<span class="badge">' + esc(CATS[s.cat].label) + "</span>" +
          '<span class="badge">' + readMinutes(s) + "분</span>" +
        "</div>" +
        '<h1 class="hero-title">' + esc(s.title) + "</h1>" +
        '<p class="hero-hook">' + esc(s.hook) + "</p>" +
        '<a class="btn primary block" href="#/story/' + s.id + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H4z"/><path d="M20 5h-3a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h3z"/></svg>' +
          (has(state.read, s.id) ? "다시 읽기" : "한 조각 읽기") +
        "</a>" +
      "</section>" +

      '<div class="stat-row">' +
        '<div class="stat"><b>' + state.read.length + "</b><span>읽은 이야기</span></div>" +
        '<div class="stat"><b>' + state.marks.length + "</b><span>책갈피</span></div>" +
        '<div class="stat"><b>' + (state.best || 0) + "</b><span>퀴즈 최고점</span></div>" +
      "</div>" +

      '<div class="progress-block">' +
        '<div class="progress-top"><span>전체 ' + TOTAL + "편 중</span><span><b>" + state.read.length + "</b>편 · " + pct + "%</span></div>" +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + TOTAL + '" aria-valuenow="' + state.read.length + '"><span style="width:' + pct + '%"></span></div>' +
      "</div>" +

      '<div class="section-head"><h2>어떤 이야기부터</h2><a href="#/list">전체 보기 →</a></div>' +
      '<div class="cat-grid">' + cats + "</div>" +

      (last ?
      '<div class="section-head"><h2>이어서</h2></div>' +
      '<a class="story-item" href="#/story/' + last.id + '">' +
        '<span class="thumb">' + last.emoji + "</span>" +
        '<div class="body"><h3>' + esc(last.title) + "</h3><p>" + esc(last.hook) + "</p>" +
        '<div class="meta">' + catBadge(last) + '<span class="dot">·</span><span>' + readMinutes(last) + "분</span></div></div>" +
      "</a>" : "") +

      '<div class="section-head"><h2>신들 이름표</h2></div>' +
      '<a class="story-item" href="#/gods">' +
        '<span class="thumb">🏛️</span>' +
        '<div class="body"><h3>제우스는 유피테르, 아프로디테는 베누스</h3>' +
        '<p>그리스 이름과 로마 이름을 나란히 놓고, 계보까지 한눈에.</p></div>' +
      "</a>" +

      '<div class="note-card">한 편에 1~2분이면 충분합니다. 각 이야기 끝의 <b>신화 메모</b>를 펼치면 원전과 판본 차이를 확인할 수 있어요.</div>';
  }

  /* ── 목록 ─────────────────────────────────────────── */
  var filter = { cat: "all", q: "", unread: false };

  function matches(s) {
    if (filter.cat !== "all" && s.cat !== filter.cat) return false;
    if (filter.unread && has(state.read, s.id)) return false;
    if (filter.q) {
      var q = filter.q.toLowerCase();
      var hay = (s.title + " " + s.hook + " " + (s.kw || []).join(" ") + " " +
        (s.names || []).map(function (p) { return p[0] + " " + p[1]; }).join(" ") + " " +
        s.body.map(function (b) { return b.p || b.q || b.h || ""; }).join(" ")).toLowerCase();
      if (hay.indexOf(q) === -1) return false;
    }
    return true;
  }

  function storyItemHtml(s) {
    return '<a class="story-item" href="#/story/' + s.id + '">' +
      '<span class="thumb">' + s.emoji + "</span>" +
      '<div class="body">' +
        "<h3>" + esc(s.title) + "</h3>" +
        "<p>" + esc(s.hook) + "</p>" +
        '<div class="meta">' + catBadge(s) +
          '<span class="dot">·</span><span>' + readMinutes(s) + "분</span>" +
        "</div>" +
      "</div>" +
      (has(state.read, s.id) ? '<span class="read-mark">읽음</span>' : "") +
    "</a>";
  }

  function resultsHtml() {
    var list = MYTHS.filter(matches);
    return '<div class="list-count">' + list.length + "편</div>" +
      (list.length ? list.map(storyItemHtml).join("") :
        '<div class="empty"><span class="big">🍃</span>조건에 맞는 이야기가 없습니다.<br>다른 낱말이나 갈래를 골라 보세요.</div>');
  }

  function renderList(catInit) {
    if (catInit && CATS[catInit]) filter.cat = catInit;
    var total = MYTHS.length;

    var chips = '<button class="chip' + (filter.cat === "all" ? " on" : "") + '" data-act="cat" data-cat="all">전체 <small>' + total + "</small></button>" +
      Object.keys(CATS).map(function (k) {
        var n = MYTHS.filter(function (x) { return x.cat === k; }).length;
        return '<button class="chip' + (filter.cat === k ? " on" : "") + '" data-act="cat" data-cat="' + k + '">' +
          CATS[k].emoji + " " + esc(CATS[k].label) + " <small>" + n + "</small></button>";
      }).join("") +
      '<button class="chip' + (filter.unread ? " on" : "") + '" data-act="unread">안 읽은 편만</button>';

    view.innerHTML =
      '<h1 class="page-title">이야기 ' + total + "편</h1>" +
      '<p class="page-sub">신들의 세계부터 별자리와 어원까지, 한 조각씩.</p>' +
      '<div class="search-wrap">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
        '<input type="search" id="q" placeholder="낱말로 찾기 (예: 헤라클레스, 월계수, 별자리)" value="' + esc(filter.q) + '" aria-label="이야기 검색">' +
      "</div>" +
      '<div class="chip-row">' + chips + "</div>" +
      '<div id="listResults">' + resultsHtml() + "</div>";
  }

  /* ── 이야기 ───────────────────────────────────────── */
  function renderStory(id) {
    var s = storyOf(id);
    if (!s) { location.hash = "#/list"; return; }
    markRead(id);

    var bodyHtml = s.body.map(function (b) {
      if (b.h) return "<h3>" + esc(b.h) + "</h3>";
      if (b.q) return "<blockquote>" + esc(b.q) + (b.s ? "<cite>" + esc(b.s) + "</cite>" : "") + "</blockquote>";
      return "<p>" + esc(b.p) + "</p>";
    }).join("");

    var namesHtml = "";
    if (s.names && s.names.length) {
      namesHtml = '<div class="names-strip">' +
        '<div class="ns-title">🏛️ 그리스 이름 ↔ 로마 이름</div>' +
        s.names.map(function (p) {
          return '<div class="ns-row"><span class="ns-g">' + esc(p[0]) + '</span>' +
            '<span class="ns-arrow">↔</span><span class="ns-r">' + esc(p[1]) + "</span></div>";
        }).join("") +
      "</div>";
    }

    var idx = MYTHS.indexOf(s);
    var next = idx < TOTAL - 1 ? MYTHS[idx + 1] : null;

    view.innerHTML =
      '<div class="story-top">' +
        '<button class="back-btn" data-act="back">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg> 목록' +
        "</button>" +
        '<button class="back-btn" data-act="bookmark" data-id="' + s.id + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg> ' +
          (has(state.marks, s.id) ? "책갈피에 담김" : "책갈피") +
        "</button>" +
      "</div>" +

      '<header class="story-head">' +
        '<div class="story-emoji">' + s.emoji + "</div>" +
        '<h1 class="story-title">' + esc(s.title) + "</h1>" +
        '<p class="story-hook">' + esc(s.hook) + "</p>" +
        '<div class="story-tags">' + catBadge(s) +
          '<span class="badge plain">약 ' + readMinutes(s) + "분</span>" +
        "</div>" +
      "</header>" +

      namesHtml +
      '<article class="story-body">' + bodyHtml + "</article>" +

      (s.note ? '<details class="src"><summary>신화 메모 — 원전과 판본</summary><p>' + esc(s.note) + "</p></details>" : "") +

      '<div class="quiz-box" id="quizBox">' + quizHtml(s.quiz, "story-" + s.id) + "</div>" +

      '<div class="section-head"><h2>다음 이야기</h2></div>' +
      (next ? '<a class="story-item" href="#/story/' + next.id + '">' +
        '<span class="thumb">' + next.emoji + "</span>" +
        '<div class="body"><h3>' + esc(next.title) + "</h3><p>" + esc(next.hook) + "</p></div></a>" :
        '<a class="story-item" href="#/list"><span class="thumb">🏛️</span>' +
        '<div class="body"><h3>마지막 조각입니다</h3><p>전체 목록에서 다시 골라 읽어 보세요.</p></div></a>');

    cur = id;
    var y = state.pos[id] || 0;
    requestAnimationFrame(function () {
      window.scrollTo(0, y);
      if (y > 240) {
        setTimeout(function () {
          if (cur === id && Math.abs((window.scrollY || 0) - y) < 8) toast("읽던 자리에서 이어 봅니다");
        }, 420);
      }
    });
  }

  /* ── 퀴즈(이야기 끝 1문제) ─────────────────────────── */
  var answered = {};

  function quizHtml(q, key) {
    var picked = answered[key];
    var locked = picked !== undefined;

    var opts = q.o.map(function (text, i) {
      var cls = "opt";
      if (locked) {
        if (i === q.a) cls += " correct";
        else if (i === picked) cls += " wrong";
      }
      return '<button class="' + cls + '" data-act="quiz-opt" data-key="' + esc(key) + '" data-opt="' + i + '"' + (locked ? " disabled" : "") + ">" +
        '<span class="num">' + (i + 1) + "</span><span>" + esc(text) + "</span></button>";
    }).join("");

    return '<div class="quiz-label">한 문제로 되새기기</div>' +
      '<p class="quiz-q">' + esc(q.q) + "</p>" + opts +
      (locked ? '<div class="explain"><b>' + (picked === q.a ? "맞았어요. " : "정답은 " + (q.a + 1) + "번. ") + "</b>" + esc(q.e) + "</div>" : "");
  }

  /* ── 퀴즈 모아 풀기 ───────────────────────────────── */
  var quiz = { order: [], idx: 0, picked: [], done: false };

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function startQuiz() {
    var pool = shuffle(MYTHS);
    var n = Math.min(5, pool.length);
    quiz.order = pool.slice(0, n).map(function (s) {
      var opts = s.quiz.o.map(function (t, i) { return { t: t, ok: i === s.quiz.a }; });
      opts = shuffle(opts);
      return {
        story: s,
        q: s.quiz.q,
        o: opts.map(function (x) { return x.t; }),
        a: opts.map(function (x) { return x.ok; }).indexOf(true),
        e: s.quiz.e
      };
    });
    quiz.idx = 0;
    quiz.picked = [];
    quiz.done = false;
    renderQuiz();
    window.scrollTo(0, 0);
  }

  function renderQuiz() {
    if (!quiz.order.length) {
      view.innerHTML =
        '<h1 class="page-title">신화 퀴즈</h1>' +
        '<p class="page-sub">' + TOTAL + "편에서 다섯 문제를 골라 냅니다. 시험 아니니까 편하게.</p>" +
        '<div class="quiz-box" style="text-align:center;padding:30px 20px">' +
          '<div style="font-size:2.2rem;margin-bottom:10px">🎯</div>' +
          '<p style="margin:0 0 18px;color:var(--ink-soft);font-size:.92rem">' +
            "한 라운드에 다섯 문제, 2분이면 끝납니다.<br>틀려도 해설을 보면 한 조각이 더 남습니다." +
          "</p>" +
          '<button class="btn primary block" data-act="quiz-start">퀴즈 시작하기</button>' +
          (state.best ? '<p class="tiny muted" style="margin:14px 0 0">지금까지 최고점 ' + state.best + "점</p>" : "") +
        "</div>" +
        '<div class="note-card">문제는 매번 새로 섞입니다. 같은 이야기에서 또 나올 수도 있어요.</div>';
      return;
    }

    if (quiz.done) {
      var score = quiz.picked.filter(function (p, i) { return p === quiz.order[i].a; }).length;
      if (score > state.best) { state.best = score; save(); }
      var wrong = quiz.order.filter(function (q, i) { return quiz.picked[i] !== q.a; });

      view.innerHTML =
        '<h1 class="page-title">한 라운드 끝</h1>' +
        '<div class="card score-card">' +
          '<div class="score-num">' + score + "<small> / " + quiz.order.length + "</small></div>" +
          '<p class="score-msg">' +
            (score === quiz.order.length ? "전부 맞혔습니다. 이 정도면 신화가 좀 붙었네요." :
             score >= 4 ? "잘하고 있어요. 틀린 문제의 해설만 읽어도 충분합니다." :
             score >= 2 ? "절반 가까이 왔습니다. 해설을 보면 기억이 오래갑니다." :
             "괜찮아요. 퀴즈는 확인용일 뿐이니, 이야기를 다시 읽어 보세요.") +
          "</p>" +
          '<div class="quiz-steps" style="justify-content:center">' + quiz.order.map(function (q, i) {
            return '<i class="' + (quiz.picked[i] === q.a ? "ok" : "ng") + '"></i>';
          }).join("") + "</div>" +
          '<button class="btn primary block" style="margin-top:20px" data-act="quiz-start">다시 풀기</button>' +
        "</div>" +
        (wrong.length ?
          '<div class="section-head"><h2>틀린 문제 되짚기</h2></div>' +
          wrong.map(function (q) {
            return '<div class="quiz-box" style="margin-bottom:10px">' +
              '<div class="quiz-label" style="color:var(--ink-faint)">' + esc(q.story.emoji + " " + q.story.title) + "</div>" +
              '<p class="quiz-q" style="font-size:.98rem">' + esc(q.q) + "</p>" +
              '<div class="opt correct"><span class="num">✓</span><span>' + esc(q.o[q.a]) + "</span></div>" +
              '<p class="tiny" style="margin:10px 0 0;color:var(--ink-soft)">' + esc(q.e) + "</p>" +
              '<a class="btn ghost block" style="margin-top:12px" href="#/story/' + q.story.id + '">이야기 다시 읽기</a>' +
            "</div>";
          }).join("") :
          '<div class="note-card" style="margin-top:16px">틀린 문제가 없습니다. 내 서재에서 읽은 이야기를 확인해 보세요.</div>');
      return;
    }

    var q = quiz.order[quiz.idx];
    var picked = quiz.picked[quiz.idx];
    var locked = picked !== undefined;

    view.innerHTML =
      '<div class="quiz-progress">' +
        "<span>" + (quiz.idx + 1) + " / " + quiz.order.length + "</span>" +
        '<div class="bar"><span style="width:' + Math.round((quiz.idx / quiz.order.length) * 100) + '%"></span></div>' +
      "</div>" +
      '<div class="quiz-box">' +
        '<div class="quiz-label">' + esc(q.story.emoji + " " + CATS[q.story.cat].label) + "</div>" +
        '<p class="quiz-q">' + esc(q.q) + "</p>" +
        q.o.map(function (text, i) {
          var cls = "opt";
          if (locked) {
            if (i === q.a) cls += " correct";
            else if (i === picked) cls += " wrong";
          }
          return '<button class="' + cls + '" data-act="quiz-pick" data-opt="' + i + '"' + (locked ? " disabled" : "") + ">" +
            '<span class="num">' + (i + 1) + "</span><span>" + esc(text) + "</span></button>";
        }).join("") +
        (locked ?
          '<div class="explain"><b>' + (picked === q.a ? "맞았어요. " : "정답은 " + (q.a + 1) + "번. ") + "</b>" + esc(q.e) + "</div>" +
          '<button class="btn primary block" style="margin-top:14px" data-act="quiz-next">' +
            (quiz.idx + 1 < quiz.order.length ? "다음 문제" : "결과 보기") + "</button>" : "") +
      "</div>" +
      '<div class="quiz-steps">' + quiz.order.map(function (x, i) {
        var cls = quiz.picked[i] === undefined ? "" : (quiz.picked[i] === x.a ? "ok" : "ng");
        return '<i class="' + cls + '"></i>';
      }).join("") + "</div>";
  }

  /* ── 서재 ─────────────────────────────────────────── */
  var shelfTab = "read";

  function renderShelf() {
    var pct = Math.round((state.read.length / TOTAL) * 100);
    var readList = state.read.map(storyOf).filter(Boolean);
    var markList = state.marks.map(storyOf).filter(Boolean);
    var list = shelfTab === "read" ? readList : markList;

    view.innerHTML =
      '<h1 class="page-title">내 서재</h1>' +
      '<p class="page-sub">읽은 만큼만 쌓입니다. 조급해할 것 없어요.</p>' +

      '<div class="card" style="padding:18px">' +
        '<div class="progress-top" style="margin-bottom:8px"><span>읽은 이야기</span>' +
          "<span><b>" + state.read.length + "</b> / " + TOTAL + "편</span></div>" +
        '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + TOTAL + '" aria-valuenow="' + state.read.length + '"><span style="width:' + pct + '%"></span></div>' +
        '<div class="stat-row" style="margin-top:14px">' +
          '<div class="stat" style="background:var(--card-soft)"><b>' + readList.length + "</b><span>읽음</span></div>" +
          '<div class="stat" style="background:var(--card-soft)"><b>' + markList.length + "</b><span>책갈피</span></div>" +
          '<div class="stat" style="background:var(--card-soft)"><b>' + (state.best || 0) + "</b><span>퀴즈 최고점</span></div>" +
        "</div>" +
      "</div>" +

      '<div class="seg" style="margin-top:16px">' +
        '<button class="' + (shelfTab === "read" ? "on" : "") + '" data-act="shelf" data-tab="read">읽은 이야기</button>' +
        '<button class="' + (shelfTab === "mark" ? "on" : "") + '" data-act="shelf" data-tab="mark">책갈피</button>' +
      "</div>" +

      (list.length ? list.map(storyItemHtml).join("") :
        '<div class="empty"><span class="big">' + (shelfTab === "read" ? "📖" : "🔖") + "</span>" +
        (shelfTab === "read" ? "아직 읽은 이야기가 없습니다.<br>오늘의 이야기부터 시작해 보세요." : "책갈피가 비어 있습니다.<br>이야기 화면 위쪽의 책갈피 버튼을 눌러 담아 두세요.") +
        "</div>") +

      '<div class="section-head"><h2>더 보기</h2></div>' +
      '<a class="story-item" href="#/gods"><span class="thumb">🏛️</span>' +
        '<div class="body"><h3>신들 이름표와 계보</h3><p>그리스 이름과 로마 이름, 그리고 누가 누구의 부모인지.</p></div></a>' +
      '<button class="btn ghost block" data-act="reset" style="margin-top:12px">진도와 책갈피 초기화</button>';
  }

  /* ── 신들 ─────────────────────────────────────────── */
  var godsTab = "names";
  var godQuery = "";

  function godMatches(t) {
    if (!godQuery) return true;
    var q = godQuery.toLowerCase();
    return (t.g + " " + t.r + " " + t.field + " " + t.symbol).toLowerCase().indexOf(q) !== -1;
  }

  function renderGods() {
    var body = "";

    if (godsTab === "names") {
      var rows = GOD_TABLE.filter(godMatches).map(function (t) {
        var inner =
          '<div class="gr"><span class="greek">' + esc(t.g) + "</span></div>" +
          '<div class="mid">↔</div>' +
          '<div class="gr" style="text-align:right"><span class="greek">' + esc(t.r) + "</span></div>" +
          '<div class="field"><em>' + esc(t.field) + "</em> · " + esc(t.symbol) +
            (t.id ? '<span class="link-hint">이야기 →</span>' : "") +
          "</div>";
        return t.id
          ? '<a class="god-row" href="#/story/' + t.id + '">' + inner + "</a>"
          : '<div class="god-row">' + inner + "</div>";
      }).join("");

      body =
        '<div class="search-wrap">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
          '<input type="search" id="gq" placeholder="신 이름이나 영역으로 찾기 (예: 바다, 사랑, 유피테르)" value="' + esc(godQuery) + '" aria-label="신 이름 검색">' +
        "</div>" +
        '<div id="godResults">' + (rows ? '<div class="god-list">' + rows + "</div>" :
          '<div class="empty"><span class="big">🏛️</span>해당하는 신이 없습니다.<br>다른 이름으로 찾아보세요.</div>') + "</div>" +
        '<div class="note-card">로마 이름은 그리스 신들을 자기 신과 맞춘 것입니다. 기능이 겹치는 신을 이어 붙였기 때문에, 성격이 조금씩 달라진 경우도 있습니다.</div>';
    } else {
      body = GENEALOGY.map(function (g) {
        return '<section class="gen-block">' +
          "<h2>" + esc(g.title) + "</h2>" +
          '<p class="gen-desc">' + esc(g.desc) + "</p>" +
          g.rows.map(function (r) {
            return '<div class="gen-row"><div class="from">' + esc(r.a) + "</div>" +
              '<div class="to">' + esc(r.b) + "</div></div>";
          }).join("") +
        "</section>";
      }).join("") +
      '<div class="note-card">계보는 《신통기》를 기본으로 정리했습니다. 같은 신이라도 지역과 문헌에 따라 부모가 달라지는 경우가 있어, 여기서는 가장 널리 쓰이는 계보를 따랐습니다.</div>';
    }

    view.innerHTML =
      '<h1 class="page-title">신들</h1>' +
      '<p class="page-sub">그리스 이름과 로마 이름, 그리고 신들의 계보.</p>' +
      '<div class="seg">' +
        '<button class="' + (godsTab === "names" ? "on" : "") + '" data-act="gods" data-tab="names">이름표</button>' +
        '<button class="' + (godsTab === "tree" ? "on" : "") + '" data-act="gods" data-tab="tree">계보</button>' +
      "</div>" +
      body;
  }

  /* ── 라우팅 ───────────────────────────────────────── */
  function route() {
    if (cur) { savePos(); cur = null; }

    var h = (location.hash || "#/today").replace(/^#\/?/, "");
    var parts = h.split("/");
    var page = parts[0] || "today";

    if (page === "story" && parts[1]) renderStory(Number(parts[1]));
    else if (page === "list") renderList(parts[1] === "cat" ? parts[2] : null);
    else if (page === "gods") renderGods();
    else if (page === "quiz") renderQuiz();
    else if (page === "shelf") renderShelf();
    else renderToday();

    if (page !== "story") window.scrollTo(0, 0);

    var tab = page === "story" ? "list" : page;
    Array.prototype.forEach.call(document.querySelectorAll(".tabbar a"), function (a) {
      var on = a.getAttribute("data-tab") === tab;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  /* ── 클릭 처리 ────────────────────────────────────── */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-act]");
    if (!el) return;
    var act = el.getAttribute("data-act");

    if (act === "cat") {
      filter.cat = el.getAttribute("data-cat");
      renderList();
    } else if (act === "unread") {
      filter.unread = !filter.unread;
      renderList();
    } else if (act === "back") {
      if (history.length > 1) history.back();
      else location.hash = "#/list";
    } else if (act === "bookmark") {
      var id = Number(el.getAttribute("data-id"));
      var i = state.marks.indexOf(id);
      if (i === -1) { state.marks.push(id); state.marks.sort(function (a, b) { return a - b; }); }
      else state.marks.splice(i, 1);
      save();
      var on = has(state.marks, id);
      toast(on ? "책갈피에 담았습니다" : "책갈피에서 뺐습니다");
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v16l-5-4-5 4z"/></svg> ' +
        (on ? "책갈피에 담김" : "책갈피");
    } else if (act === "quiz-opt") {
      var key = el.getAttribute("data-key");
      answered[key] = Number(el.getAttribute("data-opt"));
      var sid = Number(key.replace("story-", ""));
      var box = document.getElementById("quizBox");
      var s = storyOf(sid);
      if (box && s) box.innerHTML = quizHtml(s.quiz, key);
    } else if (act === "quiz-start") {
      startQuiz();
    } else if (act === "quiz-pick") {
      quiz.picked[quiz.idx] = Number(el.getAttribute("data-opt"));
      renderQuiz();
    } else if (act === "quiz-next") {
      if (quiz.idx + 1 < quiz.order.length) { quiz.idx++; renderQuiz(); window.scrollTo(0, 0); }
      else { quiz.done = true; renderQuiz(); window.scrollTo(0, 0); }
    } else if (act === "shelf") {
      shelfTab = el.getAttribute("data-tab");
      renderShelf();
    } else if (act === "gods") {
      godsTab = el.getAttribute("data-tab");
      renderGods();
    } else if (act === "reset") {
      if (window.confirm("읽은 진도와 책갈피, 퀴즈 기록을 모두 지울까요? 되돌릴 수 없습니다.")) {
        state.read = []; state.marks = []; state.best = 0; state.last = null; state.pos = {};
        save();
        toast("기록을 지웠습니다");
        renderShelf();
      }
    }
  });

  /* 검색 입력 — 포커스를 잃지 않도록 결과 영역만 다시 그린다 */
  document.addEventListener("input", function (ev) {
    if (!ev.target) return;

    if (ev.target.id === "q") {
      filter.q = ev.target.value;
      var box = document.getElementById("listResults");
      if (box) box.innerHTML = resultsHtml();
    } else if (ev.target.id === "gq") {
      godQuery = ev.target.value;
      var rows = GOD_TABLE.filter(godMatches).map(function (t) {
        var inner =
          '<div class="gr"><span class="greek">' + esc(t.g) + "</span></div>" +
          '<div class="mid">↔</div>' +
          '<div class="gr" style="text-align:right"><span class="greek">' + esc(t.r) + "</span></div>" +
          '<div class="field"><em>' + esc(t.field) + "</em> · " + esc(t.symbol) +
            (t.id ? '<span class="link-hint">이야기 →</span>' : "") +
          "</div>";
        return t.id ? '<a class="god-row" href="#/story/' + t.id + '">' + inner + "</a>" : '<div class="god-row">' + inner + "</div>";
      }).join("");
      var holder = document.getElementById("godResults");
      if (holder) holder.innerHTML = rows ? '<div class="god-list">' + rows + "</div>" :
        '<div class="empty"><span class="big">🏛️</span>해당하는 신이 없습니다.<br>다른 이름으로 찾아보세요.</div>';
    }
  });

  /* 테마(밝기) */
  var themeBtn = document.getElementById("themeBtn");
  function applyTheme() {
    if (state.theme) document.documentElement.setAttribute("data-theme", state.theme);
    else document.documentElement.removeAttribute("data-theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#14161a" : "#f3efe4");
  }
  themeBtn.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    save(); applyTheme();
  });

  window.addEventListener("hashchange", route);

  load();
  if (!state.theme && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    state.theme = "dark";
  }
  applyTheme();
  route();
})();

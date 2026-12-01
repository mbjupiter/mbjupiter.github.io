/* 한국사 한 모금 — 앱 로직 (빌드 없이 도는 순수 JS) */
(function () {
  "use strict";

  var TOTAL = HISTORY.length;
  var KEY = "history.v1";

  var ERAS = {
    ancient: { label: "고대·삼국", emoji: "🏺", range: "7세기 이전", air: "작은 나라들이 강을 끼고 겨루고, 무덤과 절에 그 시대의 마음을 새겨 넣은 때." },
    goryeo: { label: "고려", emoji: "🏯", range: "918 ~ 1392", air: "불교와 토속 신앙이 어울려 축제가 밤을 밝히고, 처가에서 사는 가족이 자연스러웠던 때." },
    joseon: { label: "조선", emoji: "📜", range: "1392 ~ 1897", air: "유교의 질서가 삶의 틀을 만들고, 그 틀 안에서도 사람들은 제 나름의 재주를 피운 때." },
    modern: { label: "근현대", emoji: "🚂", range: "1897 ~ 지금", air: "기차와 전차가 오고, 말과 이름과 밥상이 새로 만들어지고, 나라를 지키려는 목소리가 터진 때." }
  };

  var THEMES = {
    life: "생활",
    food: "음식",
    heritage: "문화재",
    words: "말의 유래",
    people: "인물",
    region: "지역"
  };

  /* ── 저장 ─────────────────────────────────────────── */
  var state = {
    read: [],
    marks: [],
    best: 0,
    last: null,
    theme: null
  };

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
    } catch (e) { /* 저장값이 깨져도 앱은 열린다 */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function isId(v) { return typeof v === "number" && v >= 1 && v <= TOTAL; }
  function has(list, id) { return list.indexOf(id) !== -1; }

  function toggle(list, id) {
    var i = list.indexOf(id);
    if (i === -1) { list.push(id); list.sort(function (a, b) { return a - b; }); }
    else list.splice(i, 1);
    save();
  }

  function storyOf(id) {
    for (var i = 0; i < TOTAL; i++) if (HISTORY[i].id === id) return HISTORY[i];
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
    var start = new Date(d.getFullYear(), 0, 0);
    var n = Math.floor((d - start) / 86400000);
    return n % TOTAL;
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

  function eraBadge(s) {
    return '<span class="badge blue">' + esc(ERAS[s.era].label) + "</span>";
  }

  function themeBadges(s) {
    return s.themes.map(function (t) {
      return '<span class="badge plain">' + esc(THEMES[t] || t) + "</span>";
    }).join("");
  }

  function markRead(id) {
    if (!has(state.read, id)) {
      state.read.push(id);
      state.read.sort(function (a, b) { return a - b; });
    }
    state.last = id;
    save();
  }

  /* ── 오늘 ─────────────────────────────────────────── */
  function renderToday() {
    var s = HISTORY[dayIndex()];
    var pct = Math.round((state.read.length / TOTAL) * 100);
    var last = state.last ? storyOf(state.last) : null;
    /* 오늘 읽은 이야기를 ‘이어서’에 또 보여 주지 않는다 */
    if (last && last.id === s.id) last = null;

    var html = "" +
      '<div class="today-date">📅 <b>' + todayText() + "</b></div>" +

      '<section class="hero">' +
        '<div class="hero-emoji">' + s.emoji + "</div>" +
        '<div class="hero-meta">' +
          '<span class="badge">오늘의 이야기</span>' + eraBadge(s) +
          '<span class="badge plain">' + readMinutes(s) + "분</span>" +
        "</div>" +
        '<h1 class="hero-title">' + esc(s.title) + "</h1>" +
        '<p class="hero-hook">' + esc(s.hook) + "</p>" +
        '<a class="btn primary block" href="#/story/' + s.id + '">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H4z"/><path d="M20 5h-3a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h3z"/></svg>' +
          (has(state.read, s.id) ? "다시 읽기" : "한 모금 읽기") +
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

      '<div class="section-head"><h2>시대별로 골라 읽기</h2><a href="#/list">전체 보기 →</a></div>' +
      '<div class="era-grid">' +
        Object.keys(ERAS).map(function (k) {
          var n = HISTORY.filter(function (x) { return x.era === k; }).length;
          return '<a class="era-card" href="#/list/era/' + k + '">' +
            '<span class="era-emoji">' + ERAS[k].emoji + "</span>" +
            "<b>" + esc(ERAS[k].label) + "</b>" +
            "<small>" + esc(ERAS[k].range) + " · " + n + "편</small>" +
          "</a>";
        }).join("") +
      "</div>" +

      (last ?
      '<div class="section-head"><h2>이어서</h2></div>' +
      '<a class="story-item" href="#/story/' + last.id + '">' +
        '<span class="thumb">' + last.emoji + "</span>" +
        '<div class="body"><h3>' + esc(last.title) + "</h3><p>" + esc(last.hook) + "</p>" +
        '<div class="meta">' + eraBadge(last) + "</div></div>" +
      "</a>" : "") +

      '<div class="section-head"><h2>한눈에 보는 시대 흐름</h2></div>' +
      '<a class="story-item" href="#/timeline">' +
        '<span class="thumb">🧭</span>' +
        '<div class="body"><h3>연표 대신, 시대의 공기</h3>' +
        '<p>외울 연도는 없습니다. 네 시대가 어떤 분위기였는지만 잡아 보세요.</p></div>' +
      "</a>" +

      '<div class="note-card">한 편에 1~2분이면 충분합니다. 사실과 옛이야기를 구분해 두었으니, 궁금하면 각 이야기 끝의 <b>근거 메모</b>를 펼쳐 보세요.</div>';

    view.innerHTML = html;
  }

  /* ── 목록 ─────────────────────────────────────────── */
  var filter = { era: "all", theme: "all", q: "" };

  function matches(s) {
    if (filter.era !== "all" && s.era !== filter.era) return false;
    if (filter.theme !== "all" && s.themes.indexOf(filter.theme) === -1) return false;
    if (filter.q) {
      var q = filter.q.toLowerCase();
      var hay = (s.title + " " + s.hook + " " + (s.kw || []).join(" ") + " " +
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
        '<div class="meta">' + eraBadge(s) + themeBadges(s) +
          '<span class="dot">·</span><span>' + readMinutes(s) + "분</span>" +
        "</div>" +
      "</div>" +
      (has(state.read, s.id) ? '<span class="read-mark">읽음</span>' : "") +
    "</a>";
  }

  function renderList(eraInit) {
    if (eraInit) { filter.era = eraInit; }
    var list = HISTORY.filter(matches);

    var eraChips = '<button class="chip' + (filter.era === "all" ? " on" : "") + '" data-act="era" data-era="all">전체 <small>' + TOTAL + "</small></button>" +
      Object.keys(ERAS).map(function (k) {
        var n = HISTORY.filter(function (x) { return x.era === k; }).length;
        return '<button class="chip' + (filter.era === k ? " on" : "") + '" data-act="era" data-era="' + k + '">' +
          ERAS[k].emoji + " " + esc(ERAS[k].label) + " <small>" + n + "</small></button>";
      }).join("");

    var themeChips = '<button class="chip theme' + (filter.theme === "all" ? " on" : "") + '" data-act="theme" data-theme="all">테마 전체</button>' +
      Object.keys(THEMES).map(function (k) {
        return '<button class="chip theme' + (filter.theme === k ? " on" : "") + '" data-act="theme" data-theme="' + k + '">' + esc(THEMES[k]) + "</button>";
      }).join("");

    view.innerHTML =
      '<h1 class="page-title">이야기 ' + TOTAL + "편</h1>" +
      '<p class="page-sub">고대부터 근현대까지, 그리고 춘천 이야기까지.</p>' +
      '<div class="search-wrap">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
        '<input type="search" id="q" placeholder="궁금한 낱말로 찾아보기 (예: 김치, 금관, 춘천)" value="' + esc(filter.q) + '" aria-label="이야기 검색">' +
      "</div>" +
      '<div class="chip-row">' + eraChips + "</div>" +
      '<div class="chip-row">' + themeChips + "</div>" +
      '<div class="list-count">' + list.length + "편</div>" +
      (list.length ? list.map(storyItemHtml).join("") :
        '<div class="empty"><span class="big">🍃</span>조건에 맞는 이야기가 없습니다.<br>다른 낱말이나 시대를 골라 보세요.</div>');
  }

  /* ── 이야기 ───────────────────────────────────────── */
  function renderStory(id) {
    var s = storyOf(id);
    if (!s) { location.hash = "#/list"; return; }
    markRead(id);

    var bodyHtml = s.body.map(function (b) {
      if (b.h) return "<h3>" + esc(b.h) + "</h3>";
      if (b.q) return '<blockquote>' + esc(b.q) + (b.s ? "<cite>" + esc(b.s) + "</cite>" : "") + "</blockquote>";
      return "<p>" + esc(b.p) + "</p>";
    }).join("");

    var idx = HISTORY.indexOf(s);
    var prev = idx > 0 ? HISTORY[idx - 1] : null;
    var next = idx < TOTAL - 1 ? HISTORY[idx + 1] : null;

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
        '<div class="story-tags">' + eraBadge(s) + themeBadges(s) +
          (s.legend ? '<span class="badge dan">전해지는 이야기</span>' : "") +
          '<span class="badge plain">약 ' + readMinutes(s) + "분</span>" +
        "</div>" +
      "</header>" +

      '<article class="story-body">' + bodyHtml + "</article>" +

      (s.note ? '<details class="src"><summary>이 이야기의 근거와 주의점</summary><p>' + esc(s.note) + "</p></details>" : "") +

      '<div class="quiz-box" id="quizBox">' + quizHtml(s.quiz, "story-" + s.id) + "</div>" +

      '<div class="section-head"><h2>다음 이야기</h2></div>' +
      (next ? '<a class="story-item" href="#/story/' + next.id + '">' +
        '<span class="thumb">' + next.emoji + "</span>" +
        '<div class="body"><h3>' + esc(next.title) + "</h3><p>" + esc(next.hook) + "</p></div></a>" :
        '<a class="story-item" href="#/story/' + prev.id + '">' +
        '<span class="thumb">' + prev.emoji + "</span>" +
        '<div class="body"><h3>' + esc(prev.title) + "</h3><p>" + esc(prev.hook) + "</p></div></a>");

    window.scrollTo(0, 0);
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
    var pool = shuffle(HISTORY);
    var n = Math.min(5, pool.length);
    quiz.order = pool.slice(0, n).map(function (s) {
      /* 보기도 섞고 정답 위치를 다시 계산한다 */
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
  }

  function renderQuiz() {
    if (!quiz.order.length) {
      view.innerHTML =
        '<h1 class="page-title">상식 퀴즈</h1>' +
        '<p class="page-sub">이야기 서른네 편에서 다섯 문제를 골라 냅니다. 시험 아니니까 편하게.</p>' +
        '<div class="quiz-box" style="text-align:center;padding:30px 20px">' +
          '<div style="font-size:2.2rem;margin-bottom:10px">🎯</div>' +
          '<p style="margin:0 0 18px;color:var(--ink-soft);font-size:.92rem">' +
            "한 라운드에 다섯 문제, 2분이면 끝납니다.<br>틀려도 해설을 보면 한 편이 더 남습니다." +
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
            (score === quiz.order.length ? "전부 맞혔습니다. 이 정도면 이야기가 남았네요." :
             score >= 7 ? "잘하고 있어요. 틀린 문제의 해설만 읽어도 충분합니다." :
             score >= 4 ? "절반 넘게 맞혔습니다. 해설을 보면 기억이 오래갑니다." :
             "괜찮아요. 퀴즈는 확인용일 뿐이니, 이야기를 다시 읽어 보세요.") +
          "</p>" +
          '<div class="quiz-steps">' + quiz.order.map(function (q, i) {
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
        '<span>' + (quiz.idx + 1) + " / " + quiz.order.length + "</span>" +
        '<div class="bar"><span style="width:' + Math.round(((quiz.idx) / quiz.order.length) * 100) + '%"></span></div>' +
      "</div>" +
      '<div class="quiz-box">' +
        '<div class="quiz-label">' + esc(q.story.emoji + " " + (ERAS[q.story.era].label)) + "</div>" +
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
      '<a class="story-item" href="#/timeline"><span class="thumb">🧭</span>' +
        '<div class="body"><h3>한눈에 보는 시대 흐름</h3><p>네 시대의 공기를 한 줄씩.</p></div></a>' +
      '<button class="btn ghost block" data-act="reset" style="margin-top:12px">진도와 책갈피 초기화</button>';
  }

  /* ── 시대 흐름 ────────────────────────────────────── */
  function renderTimeline() {
    view.innerHTML =
      '<h1 class="page-title">한눈에 보는 시대 흐름</h1>' +
      '<p class="page-sub">연도를 외우는 표가 아닙니다. 시대마다 어떤 공기가 있었는지 잡는 안내판입니다.</p>' +
      Object.keys(ERAS).map(function (k) {
        var e = ERAS[k];
        var picks = HISTORY.filter(function (s) { return s.era === k; }).slice(0, 3);
        var kw = {};
        HISTORY.filter(function (s) { return s.era === k; }).forEach(function (s) {
          s.themes.forEach(function (t) { kw[t] = true; });
        });
        return '<section class="era-block">' +
          '<h2 class="era-name">' + e.emoji + " " + esc(e.label) + "</h2>" +
          '<p class="era-range">' + esc(e.range) + "</p>" +
          '<p class="era-air">' + esc(e.air) + "</p>" +
          '<div class="kw">' + Object.keys(kw).map(function (t) {
            return "<span>" + esc(THEMES[t] || t) + "</span>";
          }).join("") + "</div>" +
          '<div class="links">' + picks.map(function (s) {
            return '<a href="#/story/' + s.id + '">' + esc(s.title) + "</a>";
          }).join("") + "</div>" +
        "</section>";
      }).join("") +
      '<div class="note-card">시대 구분은 편의상 나눈 것입니다. 고려와 조선 사이에도, 조선과 근현대 사이에도 사람들의 삶은 끊기지 않고 이어졌습니다. 이야기를 읽다 보면 그 이어짐이 보입니다.</div>';
  }

  /* ── 라우팅 ───────────────────────────────────────── */
  function route() {
    var h = (location.hash || "#/today").replace(/^#\/?/, "");
    var parts = h.split("/");
    var page = parts[0] || "today";

    if (page === "story" && parts[1]) renderStory(Number(parts[1]));
    else if (page === "list") renderList(parts[1] === "era" ? parts[2] : null);
    else if (page === "quiz") { if (!quiz.order.length) { quiz.done = false; } renderQuiz(); }
    else if (page === "shelf") renderShelf();
    else if (page === "timeline") renderTimeline();
    else renderToday();

    /* 탭 표시 */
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

    if (act === "era") {
      filter.era = el.getAttribute("data-era");
      renderList();
    } else if (act === "theme") {
      filter.theme = el.getAttribute("data-theme");
      renderList();
    } else if (act === "back") {
      if (history.length > 1) history.back();
      else location.hash = "#/list";
    } else if (act === "bookmark") {
      var id = Number(el.getAttribute("data-id"));
      toggle(state.marks, id);
      var on = has(state.marks, id);
      toast(on ? "책갈피에 담았습니다" : "책갈피에서 뺐습니다");
      /* 읽던 자리를 잃지 않도록 버튼만 바꾼다 */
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
      if (quiz.idx + 1 < quiz.order.length) { quiz.idx++; renderQuiz(); }
      else { quiz.done = true; renderQuiz(); window.scrollTo(0, 0); }
    } else if (act === "shelf") {
      shelfTab = el.getAttribute("data-tab");
      renderShelf();
    } else if (act === "reset") {
      if (window.confirm("읽은 진도와 책갈피, 퀴즈 기록을 모두 지울까요? 되돌릴 수 없습니다.")) {
        state.read = []; state.marks = []; state.best = 0; state.last = null;
        save();
        toast("기록을 지웠습니다");
        renderShelf();
      }
    }
  });

  /* 검색 입력 */
  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "q") {
      filter.q = ev.target.value;
      var list = HISTORY.filter(matches);
      var countEl = document.querySelector(".list-count");
      if (countEl) countEl.textContent = list.length + "편";
      var container = document.querySelector(".list-count");
      /* 목록만 다시 그리면 입력 포커스가 풀리므로, 결과 영역만 교체한다 */
      var items = document.querySelectorAll(".story-item, .empty");
      Array.prototype.forEach.call(items, function (n) { n.remove(); });
      var html = list.length ? list.map(storyItemHtml).join("") :
        '<div class="empty"><span class="big">🍃</span>조건에 맞는 이야기가 없습니다.<br>다른 낱말이나 시대를 골라 보세요.</div>';
      container.insertAdjacentHTML("afterend", html);
    }
  });

  /* 테마(밝기) */
  var themeBtn = document.getElementById("themeBtn");
  function applyTheme() {
    if (state.theme) document.documentElement.setAttribute("data-theme", state.theme);
    else document.documentElement.removeAttribute("data-theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#17150f" : "#f5eeda");
  }
  themeBtn.addEventListener("click", function () {
    state.theme = state.theme === "dark" ? "light" : "dark";
    save(); applyTheme();
  });

  window.addEventListener("hashchange", route);

  load();
  applyTheme();
  route();
})();

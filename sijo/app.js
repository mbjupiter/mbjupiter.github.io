/* 시조 한 수 — 앱 로직 */
(function () {
  "use strict";

  var DAYS = SIJO.length;
  var KEY = "sijo.v1";
  var VERSE_LABEL = ["초장", "중장", "종장"];

  /* ── 저장 ─────────────────────────────────────────── */
  var state = {
    completed: [],
    favorites: [],
    current: 1,
    theme: null,
    rate: 1,
    lastSeen: null
  };

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (Array.isArray(saved.completed)) state.completed = saved.completed.filter(isDay);
      if (Array.isArray(saved.favorites)) state.favorites = saved.favorites.filter(isDay);
      if (isDay(saved.current)) state.current = saved.current;
      if (saved.theme === "dark" || saved.theme === "light") state.theme = saved.theme;
      if (typeof saved.rate === "number") state.rate = saved.rate;
      if (saved.lastSeen) state.lastSeen = saved.lastSeen;
    } catch (e) { /* 저장값이 깨져도 앱은 열린다 */ }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) { /* 사생활 보호 모드 등에서 저장이 막혀도 계속 동작 */ }
  }

  function isDay(v) { return typeof v === "number" && v >= 1 && v <= DAYS; }
  function poemOf(day) { return SIJO[day - 1]; }
  function has(list, day) { return list.indexOf(day) !== -1; }

  function markComplete(day) {
    if (!has(state.completed, day)) {
      state.completed.push(day);
      state.completed.sort(function (a, b) { return a - b; });
    }
    state.current = day < DAYS ? day + 1 : DAYS;
    save();
  }

  function toggleIn(list, day) {
    var i = list.indexOf(day);
    if (i === -1) { list.push(day); list.sort(function (a, b) { return a - b; }); }
    else { list.splice(i, 1); }
    save();
  }

  /* ── 날짜와 오늘의 수 ──────────────────────────────── */
  var WEEK = ["일", "월", "화", "수", "목", "금", "토"];

  function todayText() {
    var d = new Date();
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + WEEK[d.getDay()] + "요일";
  }

  function dayOfYear(d) {
    var start = new Date(d.getFullYear(), 0, 0);
    return Math.floor((d - start) / 86400000);
  }

  function todayDay() {
    var next = 1;
    for (var i = 1; i <= DAYS; i++) {
      if (!has(state.completed, i)) { next = i; break; }
      if (i === DAYS) next = dayOfYear(new Date()) % DAYS + 1;
    }
    return next;
  }

  /* ── 화면 그리기 ──────────────────────────────────── */
  var view = document.getElementById("view");
  var toastEl = null;
  var toastTimer = null;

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
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function tagsHtml(poem) {
    return poem.tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("");
  }

  function progressBar() {
    var pct = Math.round((state.completed.length / DAYS) * 100);
    return '<div class="progress-block">' +
      '<div class="progress-top"><span>암기 진도</span><span><b>' + state.completed.length + "</b> / " + DAYS + " 수 · " + pct + "%</span></div>" +
      '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + DAYS + '" aria-valuenow="' + state.completed.length + '"><span style="width:' + pct + '%"></span></div>' +
      "</div>";
  }

  function renderToday() {
    var day = todayDay();
    var p = poemOf(day);
    var done = has(state.completed, day);
    var nextDone = state.completed.length === DAYS;

    view.innerHTML =
      '<section class="today-head">' +
        '<div><div class="today-date">' + todayText() + "</div>" +
        '<div class="day-badge">Day ' + day + " · " + esc(p.tags[0]) + "</div></div>" +
        (nextDone ? '<span class="complete-flag">30수 완주</span>' : "") +
      "</section>" +

      '<article class="card daily-card">' +
        '<div class="daily-inner">' +
          '<div class="eyebrow">오늘의 시조</div>' +
          '<h2 class="poem-title">' + esc(p.title) + "</h2>" +
          '<p class="poem-author"><b>' + esc(p.author) + "</b> · " + esc(p.era) + "</p>" +
          '<div class="daily-lines">' +
            "<span>" + esc(p.cho) + "</span>" +
            "<span>" + esc(p.jung) + "</span>" +
            "<span>" + esc(p.jong) + "</span>" +
          "</div>" +
          '<p class="muted tiny" style="margin:0">' + esc(p.translation) + "</p>" +
          '<div class="tag-line">' + tagsHtml(p) + "</div>" +
          progressBar() +
          '<div class="today-actions">' +
            '<a class="btn primary block" href="#/poem/' + day + '">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7a3 3 0 0 1 3 3v11a3 3 0 0 0-3-3H4z"/><path d="M20 5h-3a3 3 0 0 0-3 3v11a3 3 0 0 1 3-3h3z"/></svg>' +
              (done ? "다시 학습하기" : "학습 시작하기") + "</a>" +
            '<a class="btn ghost block" href="#/poem/' + day + '?mode=blank">' +
              '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h5v10H4zM15 7h5v10h-5z"/><path d="M11 12h2"/></svg>' +
              "가리기 모드로 외우기</a>" +
          "</div>" +
        "</div>" +
      "</article>" +

      '<div class="quick-grid">' +
        '<a class="quick" href="#/list"><b>30수 둘러보기</b><small>주제별로 골라 읽고 찾아보기</small></a>' +
        '<a class="quick" href="#/progress"><b>내 진도</b><small>외운 시조와 즐겨찾기 확인</small></a>' +
      "</div>" +

      '<div class="note-card"><p>한 수를 3~5분이면 익힐 수 있어요. 먼저 세 장을 소리 내어 읽고, 가리기 모드로 빈 곳을 채워 보세요. 낭독 버튼을 누르면 시조를 천천히 읽어 줍니다.</p></div>';

    flash();
  }

  /* 학습 화면에서 쓰는 일시 상태 */
  var study = { day: null, hidden: [false, false, false], blank: false, revealed: {}, playing: null };

  function verseHtml(index, poem) {
    var text = [poem.cho, poem.jung, poem.jong][index];
    return '<div class="verse' + (study.hidden[index] ? " is-hidden" : "") + '" data-verse="' + index + '">' +
      '<div class="verse-label">' + VERSE_LABEL[index] + "</div>" +
      '<div class="verse-body">' +
        '<div class="verse-text">' + esc(text) + "</div>" +
      "</div>" +
    "</div>";
  }

  function blankHtml(poem) {
    return ["cho", "jung", "jong"].map(function (key, i) {
      var text = poem[key];
      var parts = [];
      var rest = text;
      var blanks = (poem.blanks || []).slice().sort(function (a, b) { return b.length - a.length; });
      // 본문에 실제로 들어 있는 빈칸만 처리
      var marks = [];
      blanks.forEach(function (b) {
        var at = rest.indexOf(b);
        if (at !== -1) {
          marks.push({ at: at, word: b });
          rest = rest.slice(0, at) + new Array(b.length + 1).join("\u0000") + rest.slice(at + b.length);
        }
      });
      marks.sort(function (a, b) { return a.at - b.at; });
      var cursor = 0;
      marks.forEach(function (m) {
        parts.push(esc(text.slice(cursor, m.at)));
        var id = key + "-" + m.at;
        var open = study.revealed[id] ? "true" : "false";
        parts.push('<button class="blank" type="button" data-blank="' + id + '" data-answer="' + esc(m.word) + '" data-shown="' + open + '">' +
          (open === "true" ? esc(m.word) : new Array(m.word.length + 1).join("·")) + "</button>");
        cursor = m.at + m.word.length;
      });
      parts.push(esc(text.slice(cursor)));
      return '<div class="verse"><div class="verse-label">' + VERSE_LABEL[i] + '</div><div class="verse-body"><div class="blanks-line">' + parts.join("") + "</div></div></div>";
    }).join("");
  }

  function renderStudy(day, mode) {
    var p = poemOf(day);
    if (!p) { location.hash = "#/today"; return; }
    if (study.day !== day) {
      study = { day: day, hidden: [false, false, false], blank: false, revealed: {}, playing: null };
    }
    if (mode === "blank") study.blank = true;

    var isFav = has(state.favorites, day);
    var done = has(state.completed, day);

    var versesHtml = study.blank
      ? blankHtml(p)
      : [0, 1, 2].map(function (i) { return verseHtml(i, p); }).join("");

    view.innerHTML =
      '<div class="study-bar">' +
        '<a class="back-btn" href="#/today"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>오늘</a>' +
        '<div class="study-tools">' +
          '<button class="fav-btn" type="button" data-fav="' + day + '" aria-pressed="' + (isFav ? "true" : "false") + '" aria-label="즐겨찾기">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l2.5 5.2 5.5.8-4 3.9 1 5.6L12 16.9 7 19.5l1-5.6-4-3.9 5.5-.8z"/></svg>' +
          "</button>" +
        "</div>" +
      "</div>" +

      '<header class="study-head">' +
        '<div class="eyebrow">Day ' + day + " / " + DAYS + " · " + esc(p.form) + "</div>" +
        '<h2 class="poem-title">' + esc(p.title) + "</h2>" +
        '<p class="poem-author"><b>' + esc(p.author) + "</b> · " + esc(p.era) + "</p>" +
        '<div class="tags tag-line">' + tagsHtml(p) + (done ? '<span class="complete-flag">암기 완료</span>' : "") + "</div>" +
        '<div class="study-meta"><span>출전 ' + esc(p.source) + "</span>" + (p.authorInfo ? "<span>" + esc(p.authorInfo) + "</span>" : "") + "</div>" +
      "</header>" +

      '<article class="card poem-card">' +
        versesHtml +
        (p.extra ? '<div class="verse" style="display:block"><p class="verse-alt">' + esc(p.extra) + "</p></div>" : "") +
        '<div class="poem-foot">' +
          '<button class="mini-btn" type="button" data-hide-all="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 6.1A9.7 9.7 0 0 1 12 6c5 0 8.5 4 9.5 6-.35.7-.9 1.6-1.7 2.5"/><path d="M6.5 7.6C4.7 8.8 3.4 10.4 2.5 12c1 2 4.5 6 9.5 6 1.4 0 2.6-.3 3.7-.8"/></svg>전체 가리기</button>' +
          '<button class="mini-btn" type="button" data-blank-toggle="1" aria-pressed="' + (study.blank ? "true" : "false") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h5v10H4zM15 7h5v10h-5z"/><path d="M11 12h2"/></svg>빈칸 가리기</button>' +
          '<button class="mini-btn" type="button" data-speak="1" data-rate="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l10 7-10 7z"/></svg>보통 낭독</button>' +
          '<button class="mini-btn" type="button" data-speak="1" data-rate="0.7"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l10 7-10 7z"/></svg>천천히</button>' +
          '<button class="mini-btn" type="button" data-stop="1"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>멈춤</button>' +
        "</div>" +
      "</article>" +

      '<div class="accordion">' +
        accItem("01", "쉬운 현대어 풀이", "<p>" + esc(p.translation) + "</p>", true) +
        accItem("02", "구절별 해설", meaningHtml(p), true) +
        accItem("03", "낱말 풀이", wordsHtml(p), false) +
        accItem("04", "감상 포인트", "<p>" + esc(p.appreciation) + "</p>", false) +
        accItem("05", "작품 배경과 작가", "<p>" + esc(p.background) + "</p>" + (p.authorInfo ? '<p class="tiny">' + esc(p.authorInfo) + "</p>" : ""), false) +
      "</div>" +

      '<div class="study-nav">' +
        '<button class="btn" type="button" data-go="' + (day > 1 ? day - 1 : 0) + '"' + (day === 1 ? " disabled" : "") + ">이전 수</button>" +
        '<button class="btn ' + (done ? "ghost" : "jade") + '" type="button" data-complete="' + day + '">' + (done ? "완료됨" : "암기 완료") + "</button>" +
        '<button class="btn" type="button" data-go="' + (day < DAYS ? day + 1 : 0) + '"' + (day === DAYS ? " disabled" : "") + ">다음 수</button>" +
      "</div>" +

      '<div class="note-card"><p>가리기: 각 장을 눌러도 그 장만 다시 보이거나 가려집니다. 빈칸은 눌러서 정답을 확인하세요.</p></div>';

    flash();
  }

  function accItem(num, title, body, open) {
    return '<details class="acc"' + (open ? " open" : "") + ">" +
      '<summary><span class="marker">' + num + "</span>" + title + '<span class="chev">▾</span></summary>' +
      '<div class="acc-body">' + body + "</div>" +
    "</details>";
  }

  function meaningHtml(p) {
    var m = p.lineMeaning || {};
    return '<ul class="meaning-list">' +
      "<li><b>초장</b><span>" + esc(m.cho || "") + "</span></li>" +
      "<li><b>중장</b><span>" + esc(m.jung || "") + "</span></li>" +
      "<li><b>종장</b><span>" + esc(m.jong || "") + "</span></li>" +
    "</ul>";
  }

  function wordsHtml(p) {
    if (!p.words || !p.words.length) return "<p>따로 풀어야 할 어려운 낱말은 없습니다.</p>";
    return '<dl class="word-list">' + p.words.map(function (w) {
      return '<div class="word"><dt>' + esc(w.w) + "</dt><dd>" + esc(w.m) + "</dd></div>";
    }).join("") + "</dl>";
  }

  /* ── 목록 ──────────────────────────────────────────── */
  var listState = { q: "", filter: "전체" };

  function renderList() {
    var filters = ["전체", "자연·풍류", "사랑·그리움", "절개·지조", "삶·성찰", "즐겨찾기", "암기 완료"];

    view.innerHTML =
      '<div class="list-head"><h2>시조 30수</h2><small>' + state.completed.length + "수 외움</small></div>" +
      '<div class="search-wrap"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
        '<input id="q" type="search" inputmode="search" placeholder="제목, 작가, 첫 구절로 찾기" value="' + esc(listState.q) + '" aria-label="시조 찾기">' +
      "</div>" +
      '<div class="chips" role="group" aria-label="주제 고르기">' +
        filters.map(function (f) {
          return '<button class="chip" type="button" data-filter="' + esc(f) + '" aria-pressed="' + (listState.filter === f ? "true" : "false") + '">' + esc(f) + "</button>";
        }).join("") +
      "</div>" +
      '<ul class="poem-list" id="poemList"></ul>';

    fillList();
    flash();
  }

  function fillList() {
    var wrap = document.getElementById("poemList");
    if (!wrap) return;
    var q = listState.q.trim().toLowerCase();
    var items = SIJO.filter(function (p) {
      if (listState.filter === "즐겨찾기" && !has(state.favorites, p.day)) return false;
      if (listState.filter === "암기 완료" && !has(state.completed, p.day)) return false;
      if (listState.filter !== "전체" && listState.filter !== "즐겨찾기" && listState.filter !== "암기 완료" && p.tags.indexOf(listState.filter) === -1) return false;
      if (!q) return true;
      var hay = [p.title, p.author, p.first, p.cho, p.jung, p.jong, p.tags.join(" ")].join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (!items.length) {
      wrap.innerHTML = '<li class="empty">해당하는 시조가 없습니다.<br>다른 낱말이나 주제로 찾아보세요.</li>';
      return;
    }

    wrap.innerHTML = items.map(function (p) {
      var done = has(state.completed, p.day);
      var fav = has(state.favorites, p.day);
      return '<li><button class="poem-row' + (done ? " done" : "") + '" type="button" data-open="' + p.day + '">' +
        '<span class="num">' + p.day + "</span>" +
        '<span class="poem-row-main"><b>' + esc(p.title) + "</b>" +
          "<span>" + esc(p.author) + " · " + esc(p.era) + "</span>" +
          "<em>" + esc(p.cho) + "</em></span>" +
        '<span class="row-marks">' + (fav ? "★" : "") + (done ? '<span class="chk">✓</span>' : "") + "</span>" +
      "</button></li>";
    }).join("");
  }

  /* ── 진도 ──────────────────────────────────────────── */
  function renderProgress() {
    var cur = todayDay();
    view.innerHTML =
      '<div class="list-head"><h2>내 진도</h2><small>저장은 이 기기에만</small></div>' +
      '<div class="stat-grid">' +
        '<div class="stat"><b>' + state.completed.length + "</b><span>외운 시조</span></div>" +
        '<div class="stat"><b>' + state.favorites.length + "</b><span>즐겨찾기</span></div>" +
        '<div class="stat"><b>' + (DAYS - state.completed.length) + "</b><span>남은 시조</span></div>" +
      "</div>" +
      '<section class="card" style="padding:16px"><h3 class="section-title">30수 진도판</h3>' +
        '<div class="dots">' +
          SIJO.map(function (p) {
            var cls = "dot" + (has(state.completed, p.day) ? " done" : "") + (p.day === cur ? " current" : "");
            return '<button class="' + cls + '" type="button" data-open="' + p.day + '" aria-label="Day ' + p.day + " " + esc(p.title) + '">' + p.day + "</button>";
          }).join("") +
        "</div>" +
        '<div class="progress-block">' +
          '<div class="progress-top"><span>전체 진도</span><span><b>' + Math.round((state.completed.length / DAYS) * 100) + "%</b></span></div>" +
          '<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + DAYS + '" aria-valuenow="' + state.completed.length + '"><span style="width:' + ((state.completed.length / DAYS) * 100) + '%"></span></div>' +
        "</div>" +
      "</section>" +

      '<section class="card settings">' +
        '<div class="setting-row"><span>어두운 화면<small>밤에 눈이 편한 먹빛 배경</small></span>' +
          '<label class="switch"><input type="checkbox" id="darkToggle"' + (document.documentElement.getAttribute("data-theme") === "dark" ? " checked" : "") + '><span></span></label></div>' +
        '<div class="setting-row"><span>낭독 속도<small>시조를 읽어 주는 빠르기</small></span>' +
          '<select id="rateSel" aria-label="낭독 속도" style="min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--card-soft);color:var(--ink);padding:0 10px">' +
            '<option value="0.7"' + (state.rate === 0.7 ? " selected" : "") + ">천천히</option>" +
            '<option value="1"' + (state.rate === 1 ? " selected" : "") + ">보통</option>" +
            '<option value="1.2"' + (state.rate === 1.2 ? " selected" : "") + ">조금 빠르게</option>" +
          "</select></div>" +
        '<div class="setting-row"><span>오늘의 시조<small>아직 외우지 않은 가장 앞의 수</small></span><a class="btn ghost" href="#/poem/' + cur + '">Day ' + cur + "</a></div>" +
      "</section>" +
      '<button class="reset-btn" type="button" id="resetBtn">학습 기록 지우기</button>' +
      '<div class="note-card"><p>진도와 즐겨찾기는 이 브라우저에만 저장됩니다. 다른 기기나 브라우저와는 저절로 이어지지 않습니다.</p></div>';

    flash();
  }

  /* ── 낭독 ──────────────────────────────────────────── */
  var voices = [];
  function pickVoice() {
    if (!("speechSynthesis" in window)) return null;
    if (!voices.length) voices = window.speechSynthesis.getVoices() || [];
    var ko = voices.filter(function (v) { return /ko(-|_)?KR/i.test(v.lang) || /Korean/i.test(v.name); });
    if (!ko.length) ko = voices.filter(function (v) { return /^ko/i.test(v.lang); });
    return ko.length ? ko[0] : null;
  }

  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = function () { voices = window.speechSynthesis.getVoices() || []; };
  }

  function speak(poem, rate) {
    if (!("speechSynthesis" in window)) {
      toast("이 브라우저는 낭독 기능을 지원하지 않습니다.");
      return;
    }
    window.speechSynthesis.cancel();
    var text = poem.title + ". " + poem.cho + ", " + poem.jung + ", " + poem.jong;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "ko-KR";
    u.rate = rate || state.rate || 1;
    u.pitch = 1;
    var v = pickVoice();
    if (v) u.voice = v;
    u.onend = function () { markPlaying(false); };
    u.onerror = function () { markPlaying(false); };
    markPlaying(true);
    window.speechSynthesis.speak(u);
    study.playing = true;
  }

  function markPlaying(on) {
    document.querySelectorAll('[data-speak]').forEach(function (b) {
      b.classList.toggle("is-playing", !!on);
    });
  }

  function stopSpeak() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    study.playing = null;
    markPlaying(false);
  }

  /* ── 라우팅 ────────────────────────────────────────── */
  function parseHash() {
    var h = location.hash.replace(/^#/, "") || "/today";
    var q = "";
    var qi = h.indexOf("?");
    if (qi !== -1) { q = h.slice(qi + 1); h = h.slice(0, qi); }
    var parts = h.split("/").filter(Boolean);
    return { parts: parts, query: q };
  }

  var currentTab = "today";

  function route() {
    stopSpeak();
    var r = parseHash();
    var page = r.parts[0] || "today";
    var mode = /mode=blank/.test(r.query) ? "blank" : "";

    if (page === "poem" && r.parts[1]) {
      var day = parseInt(r.parts[1], 10);
      currentTab = "";
      renderStudy(day, mode);
    } else if (page === "list") {
      currentTab = "list";
      renderList();
    } else if (page === "progress") {
      currentTab = "progress";
      renderProgress();
    } else {
      currentTab = "today";
      renderToday();
    }

    document.querySelectorAll(".tabbar a").forEach(function (a) {
      if (a.dataset.tab === currentTab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function flash() {
    view.classList.remove("is-switching");
    void view.offsetWidth;
    view.classList.add("is-switching");
  }

  /* ── 이벤트 ────────────────────────────────────────── */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest("[data-open],[data-fav],[data-hide-all],[data-blank-toggle],[data-speak],[data-stop],[data-go],[data-complete],[data-filter],[data-blank],[data-verse]");
    if (!t) return;

    if (t.hasAttribute("data-open")) {
      location.hash = "#/poem/" + t.getAttribute("data-open");
      return;
    }

    if (t.hasAttribute("data-fav")) {
      var d = parseInt(t.getAttribute("data-fav"), 10);
      toggleIn(state.favorites, d);
      t.setAttribute("aria-pressed", has(state.favorites, d) ? "true" : "false");
      toast(has(state.favorites, d) ? "즐겨찾기에 담았습니다." : "즐겨찾기에서 뺐습니다.");
      return;
    }

    if (t.hasAttribute("data-filter")) {
      listState.filter = t.getAttribute("data-filter");
      document.querySelectorAll("[data-filter]").forEach(function (b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-filter") === listState.filter ? "true" : "false");
      });
      fillList();
      return;
    }

    if (t.hasAttribute("data-hide-all")) {
      var allHidden = study.hidden.every(Boolean);
      study.hidden = allHidden ? [false, false, false] : [true, true, true];
      study.blank = false;
      refreshVerses();
      toast(allHidden ? "세 장을 모두 보여 줍니다." : "세 장을 모두 가렸습니다. 눌러서 확인하세요.");
      return;
    }

    if (t.hasAttribute("data-blank-toggle")) {
      study.blank = !study.blank;
      study.revealed = {};
      study.hidden = [false, false, false];
      refreshVerses();
      toast(study.blank ? "핵심 시어를 가렸습니다. 빈칸을 눌러 확인하세요." : "빈칸을 풀었습니다.");
      return;
    }

    if (t.hasAttribute("data-blank")) {
      var id = t.getAttribute("data-blank");
      study.revealed[id] = !study.revealed[id];
      t.setAttribute("data-shown", study.revealed[id] ? "true" : "false");
      t.textContent = study.revealed[id] ? t.getAttribute("data-answer") : new Array((t.getAttribute("data-answer") || "").length + 1).join("·");
      return;
    }

    if (t.hasAttribute("data-verse") && !study.blank) {
      var idx = parseInt(t.getAttribute("data-verse"), 10);
      study.hidden[idx] = !study.hidden[idx];
      t.classList.toggle("is-hidden", study.hidden[idx]);
      return;
    }

    if (t.hasAttribute("data-speak")) {
      var day = study.day;
      speak(poemOf(day), parseFloat(t.getAttribute("data-rate")) || state.rate);
      return;
    }

    if (t.hasAttribute("data-stop")) {
      stopSpeak();
      toast("낭독을 멈췄습니다.");
      return;
    }

    if (t.hasAttribute("data-go")) {
      var go = parseInt(t.getAttribute("data-go"), 10);
      if (!go) return;
      location.hash = "#/poem/" + go;
      return;
    }

    if (t.hasAttribute("data-complete")) {
      var cd = parseInt(t.getAttribute("data-complete"), 10);
      var wasDone = has(state.completed, cd);
      markComplete(cd);
      t.classList.remove("jade");
      t.classList.add("ghost");
      t.textContent = "완료됨";
      toast(wasDone ? "이미 외운 시조입니다." : "Day " + cd + " 암기 완료! " + (cd < DAYS ? "다음 수로 이어가세요." : "30수를 모두 마쳤습니다."));
      var head = document.querySelector(".study-head .tags");
      if (head && !head.querySelector(".complete-flag")) {
        var flag = document.createElement("span");
        flag.className = "complete-flag";
        flag.textContent = "암기 완료";
        head.appendChild(flag);
      }
      return;
    }
  });

  function refreshVerses() {
    var card = document.querySelector(".poem-card");
    var p = poemOf(study.day);
    if (!card || !p) return;
    var foot = card.querySelector(".poem-foot");
    var extra = card.querySelector(".verse[style]");
    var html = study.blank
      ? blankHtml(p)
      : [0, 1, 2].map(function (i) { return verseHtml(i, p); }).join("");
    if (extra) extra.remove();
    Array.prototype.slice.call(card.querySelectorAll(".verse")).forEach(function (v) { v.remove(); });
    foot.insertAdjacentHTML("beforebegin", html + (p.extra ? '<div class="verse" style="display:block"><p class="verse-alt">' + esc(p.extra) + "</p></div>" : ""));
    var bt = card.querySelector("[data-blank-toggle]");
    if (bt) bt.setAttribute("aria-pressed", study.blank ? "true" : "false");
  }

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "q") {
      listState.q = ev.target.value;
      fillList();
    }
  });

  document.addEventListener("change", function (ev) {
    if (ev.target && ev.target.id === "darkToggle") {
      setTheme(ev.target.checked ? "dark" : "light");
    }
    if (ev.target && ev.target.id === "rateSel") {
      state.rate = parseFloat(ev.target.value);
      save();
      toast("낭독 속도를 바꿨습니다.");
    }
  });

  document.addEventListener("click", function (ev) {
    if (ev.target && ev.target.id === "resetBtn") {
      if (window.confirm("외운 시조와 즐겨찾기 기록을 모두 지울까요? 되돌릴 수 없습니다.")) {
        state.completed = [];
        state.favorites = [];
        state.current = 1;
        save();
        route();
        toast("학습 기록을 지웠습니다.");
      }
    }
  });

  function setTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    state.theme = mode;
    save();
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "dark" ? "#1b1815" : "#f4ecd8");
    var tg = document.getElementById("darkToggle");
    if (tg) tg.checked = mode === "dark";
  }

  document.getElementById("themeBtn").addEventListener("click", function () {
    var now = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    setTheme(now);
  });

  window.addEventListener("hashchange", route);

  /* ── 시작 ──────────────────────────────────────────── */
  load();
  var prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  setTheme(state.theme || (prefersDark ? "dark" : "light"));
  if (!location.hash) location.hash = "#/today";
  route();
})();

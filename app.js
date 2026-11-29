/* 여행 영어·일본어 하루 2문장 — 앱 로직
 * 상태 저장: localStorage (진행률·완료일·즐겨찾기·설정)
 */
(function () {
  "use strict";

  var STORE_KEY = "travel2.v1";
  var TOTAL_DAYS = 30;
  var SPEEDS = { normal: 1, slow: 0.75 };

  /* ── 저장 상태 ───────────────────────────────────── */

  function isoDate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }
  function todayISO() {
    return isoDate(new Date());
  }
  function parseISO(s) {
    var p = String(s || "").split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  var memoryStore = null;

  function defaultState() {
    return {
      done: {},
      stars: {},
      days: {},
      studyDates: {},
      start: todayISO(),
      speed: 1,
      recall: false,
      tab: "today"
    };
  }

  function loadState() {
    var base = defaultState();
    var raw = null;
    try {
      raw = window.localStorage.getItem(STORE_KEY);
    } catch (e) {
      raw = null;
    }
    if (!raw) return base;
    try {
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") return base;
      ["done", "stars", "days", "studyDates"].forEach(function (k) {
        if (saved[k] && typeof saved[k] === "object") base[k] = saved[k];
      });
      if (typeof saved.start === "string" && /^\d{4}-\d{2}-\d{2}$/.test(saved.start)) base.start = saved.start;
      if (saved.speed === SPEEDS.slow || saved.speed === SPEEDS.normal) base.speed = saved.speed;
      if (typeof saved.recall === "boolean") base.recall = saved.recall;
      if (["today", "browse", "saved"].indexOf(saved.tab) !== -1) base.tab = saved.tab;
      return base;
    } catch (e) {
      return base;
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (e) {
      /* 저장 공간을 쓸 수 없어도 학습은 계속됩니다 */
    }
  }

  var state = loadState();

  /* ── 데이터 인덱스 ───────────────────────────────── */

  var byId = {};
  TRAVEL_SENTENCES.forEach(function (item) { byId[item.id] = item; });

  function itemsOfDay(day) {
    return TRAVEL_SENTENCES.filter(function (item) { return item.day === day; });
  }
  function doneCount() {
    var n = 0;
    TRAVEL_SENTENCES.forEach(function (item) { if (state.done[item.id]) n++; });
    return n;
  }
  function isDone(id) { return !!state.done[id]; }
  function isDayComplete(day) {
    var items = itemsOfDay(day);
    return items.length > 0 && items.every(function (item) { return !!state.done[item.id]; });
  }
  function isStarred(id) { return !!state.stars[id]; }
  function starCount() {
    var n = 0;
    TRAVEL_SENTENCES.forEach(function (item) { if (state.stars[item.id]) n++; });
    return n;
  }

  function daysSinceStart() {
    var start = parseISO(state.start);
    if (isNaN(start.getTime())) return 0;
    var now = parseISO(todayISO());
    return Math.round((now - start) / 86400000);
  }
  function todayDayNumber() {
    var n = daysSinceStart() + 1;
    if (n < 1) n = 1;
    if (n > TOTAL_DAYS) n = TOTAL_DAYS;
    return n;
  }

  function computeStreak() {
    var dates = state.studyDates || {};
    var d = parseISO(todayISO());
    if (!dates[isoDate(d)]) d.setDate(d.getDate() - 1);
    var streak = 0;
    while (dates[isoDate(d)] && streak < 4000) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
    return streak;
  }

  function markDayStudyDate() {
    state.studyDates[todayISO()] = true;
  }

  /* ── DOM ─────────────────────────────────────────── */

  function $(sel) { return document.querySelector(sel); }

  var els = {
    header: document.querySelector(".app-header"),
    streak: $("#streakVal"),
    todayVal: $("#todayVal"),
    totalVal: $("#totalVal"),
    progress: $("#progressBar"),
    daySelect: $("#daySelect"),
    prevDay: $("#prevDay"),
    nextDay: $("#nextDay"),
    dayNum: $("#dayNum"),
    dayTheme: $("#dayTheme"),
    todayBadge: $("#todayBadge"),
    dayMeta: $("#dayMeta"),
    recallBtn: $("#recallBtn"),
    recallLabel: $("#recallLabel"),
    recallHint: $("#recallHint"),
    voiceNotice: $("#voiceNotice"),
    todayCards: $("#todayCards"),
    dayDoneBtn: $("#dayDoneBtn"),
    dayDoneNote: $("#dayDoneNote"),
    backTodayBtn: $("#backTodayBtn"),
    speedBtn: $("#speedBtn"),
    speedLabel: $("#speedLabel"),
    searchInput: $("#searchInput"),
    clearSearch: $("#clearSearch"),
    chips: $("#categoryChips"),
    onlyDone: $("#onlyDone"),
    browseList: $("#browseList"),
    browseCount: $("#browseCount"),
    savedList: $("#savedList"),
    savedCount: $("#savedCount"),
    toast: $("#toast"),
    views: {
      today: $("#view-today"),
      browse: $("#view-browse"),
      saved: $("#view-saved")
    },
    tabs: {
      today: $("#tab-today"),
      browse: $("#tab-browse"),
      saved: $("#tab-saved")
    }
  };

  var viewDay = todayDayNumber();

  /* ── 유틸 ────────────────────────────────────────── */

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  var toastTimer = null;
  function toast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    /* 다음 프레임에 클래스를 붙여 전환 애니메이션 실행 */
    window.requestAnimationFrame(function () { els.toast.classList.add("show"); });
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      els.toast.classList.remove("show");
      window.setTimeout(function () { els.toast.hidden = true; }, 260);
    }, 2400);
  }

  /* ── 음성 읽기 (Web Speech API) ───────────────────── */

  var synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  var voices = [];
  var voiceNoticeDismissed = false;

  function loadVoices() {
    if (!synth) {
      showVoiceNotice("이 브라우저는 음성 읽기를 지원하지 않아 문장을 소리로 들을 수 없어요. 대신 발음 안내를 읽어 보세요.");
      return;
    }
    try {
      voices = synth.getVoices() || [];
    } catch (e) {
      voices = [];
    }
    if (voices.length) updateVoiceNotice();
  }

  function hasVoice(prefix) {
    return voices.some(function (v) {
      return v && v.lang && v.lang.toLowerCase().indexOf(prefix) === 0;
    });
  }

  function updateVoiceNotice() {
    if (!synth || voiceNoticeDismissed) return;
    if (!voices.length) return;
    var missing = [];
    if (!hasVoice("en")) missing.push("영어");
    if (!hasVoice("ja")) missing.push("일본어");
    if (!missing.length) {
      els.voiceNotice.hidden = true;
      return;
    }
    showVoiceNotice(
      "이 기기에 " + missing.join("·") + " 음성이 설치되어 있지 않아 들리지 않을 수 있어요. " +
      "휴대폰 설정 › 언어 및 입력 › 텍스트 음성 변환에서 음성을 설치하면 들을 수 있어요."
    );
  }

  function showVoiceNotice(text) {
    if (!els.voiceNotice) return;
    els.voiceNotice.textContent = text;
    els.voiceNotice.hidden = false;
  }

  function pickVoice(langPrefix) {
    var matches = voices.filter(function (v) {
      return v && v.lang && v.lang.toLowerCase().indexOf(langPrefix) === 0;
    });
    if (!matches.length) return null;
    var local = matches.filter(function (v) { return v.localService; });
    var pool = local.length ? local : matches;
    return pool[0];
  }

  var speakingBtn = null;

  function clearSpeaking() {
    if (speakingBtn) {
      speakingBtn.classList.remove("speaking");
      speakingBtn.setAttribute("aria-label", speakingBtn.dataset.baseLabel || "듣기");
      speakingBtn = null;
    }
  }

  function speak(item, lang, btn) {
    if (!synth) {
      toast("이 브라우저는 음성 듣기를 지원하지 않아요.");
      return;
    }
    var text = lang === "en" ? item.en : item.ja;
    var langTag = lang === "en" ? "en-US" : "ja-JP";
    var voice = pickVoice(lang === "en" ? "en" : "ja");

    try {
      synth.cancel();
    } catch (e) { /* 무시 */ }

    var utter = new SpeechSynthesisUtterance(text);
    utter.lang = langTag;
    utter.rate = state.speed;
    if (voice) utter.voice = voice;

    clearSpeaking();
    if (btn) {
      speakingBtn = btn;
      btn.dataset.baseLabel = btn.getAttribute("aria-label") || "듣기";
      btn.classList.add("speaking");
    }

    utter.onend = clearSpeaking;
    utter.onerror = function (ev) {
      clearSpeaking();
      var reason = ev && ev.error ? String(ev.error) : "";
      if (reason === "canceled" || reason === "interrupted") return;
      toast(voice ? "음성을 재생하지 못했어요. 잠시 후 다시 시도해 주세요." : "이 기기에 " + (lang === "en" ? "영어" : "일본어") + " 음성이 없어 재생하지 못했어요.");
    };

    try {
      synth.speak(utter);
    } catch (e) {
      clearSpeaking();
      toast("음성을 재생하지 못했어요.");
    }
  }

  /* ── 카드 렌더 ───────────────────────────────────── */

  function cardHTML(item) {
    var done = isDone(item.id);
    var starred = isStarred(item.id);
    var dayTag = '<span class="tag day">Day ' + item.day + "</span>";
    var doneTag = done ? '<span class="tag done-tag">완료</span>' : "";

    return (
      '<article class="card' + (done ? " done" : "") + '" data-id="' + item.id + '">' +
        '<div class="card-head">' +
          '<div class="card-tags">' +
            '<span class="tag cat">' + esc(item.category) + "</span>" + dayTag + doneTag +
          "</div>" +
          '<button class="star-btn" type="button" data-act="star" aria-pressed="' + (starred ? "true" : "false") + '" ' +
            'aria-label="' + (starred ? "즐겨찾기에서 빼기" : "즐겨찾기에 저장") + '">' + (starred ? "★" : "☆") + "</button>" +
        "</div>" +
        '<p class="situation">' + esc(item.situation) + "</p>" +
        '<p class="ko">' + esc(item.ko) + "</p>" +

        '<div class="lang eng">' +
          '<div class="lang-head">' +
            '<span class="lang-tag">EN</span><span class="lang-name">English</span>' +
            '<button class="tts-btn" type="button" data-act="tts" data-lang="en" aria-label="영어 문장 듣기">🔊 듣기</button>' +
          "</div>" +
          '<p class="en-text answer">' + esc(item.en) + "</p>" +
          '<p class="tip answer">' + esc(item.enTip) + "</p>" +
        "</div>" +

        '<div class="lang jpn">' +
          '<div class="lang-head">' +
            '<span class="lang-tag">JP</span><span class="lang-name">日本語</span>' +
            '<button class="tts-btn" type="button" data-act="tts" data-lang="ja" aria-label="일본어 문장 듣기">🔊 듣기</button>' +
          "</div>" +
          '<p class="ja-text answer">' + esc(item.ja) + "</p>" +
          '<p class="kana answer">' + esc(item.jaKana) + "</p>" +
          '<p class="jako answer">' + esc(item.jaKo) + "</p>" +
          '<p class="tip answer">' + esc(item.jaTip) + "</p>" +
        "</div>" +

        '<div class="card-foot">' +
          '<button class="done-btn" type="button" data-act="done" aria-pressed="' + (done ? "true" : "false") + '">' +
            (done ? "✓ 학습 완료" : "학습 완료") +
          "</button>" +
        "</div>" +
      "</article>"
    );
  }

  function renderCards(container, items, emptyHTML) {
    if (!items.length) {
      container.innerHTML = emptyHTML || '<div class="empty"><strong>표시할 문장이 없어요</strong>조건을 바꿔 보세요.</div>';
      return;
    }
    container.innerHTML = items.map(cardHTML).join("");
  }

  /* ── 오늘 뷰 ─────────────────────────────────────── */

  function buildDaySelect() {
    var today = todayDayNumber();
    els.daySelect.innerHTML = Array.from({ length: TOTAL_DAYS }, function (_, i) {
      var d = i + 1;
      var label = "Day " + d + " · " + (DAY_THEMES[d] || "");
      if (d === today) label += " (오늘)";
      return '<option value="' + d + '">' + esc(label) + "</option>";
    }).join("");
  }

  function renderToday() {
    var items = itemsOfDay(viewDay);
    var doneN = items.filter(function (item) { return isDone(item.id); }).length;
    var today = todayDayNumber();

    els.dayNum.textContent = String(viewDay);
    els.dayTheme.textContent = DAY_THEMES[viewDay] || "여행 회화";
    els.daySelect.value = String(viewDay);
    els.todayBadge.hidden = viewDay !== today;

    els.prevDay.disabled = viewDay <= 1;
    els.nextDay.disabled = viewDay >= TOTAL_DAYS;

    els.dayMeta.textContent = viewDay === today
      ? "오늘은 Day " + today + " · " + items.length + "문장 중 " + doneN + "문장 완료"
      : items.length + "문장 중 " + doneN + "문장 완료";

    renderCards(els.todayCards, items);
    els.todayCards.classList.toggle("recall", !!state.recall);

    var complete = isDayComplete(viewDay);
    els.dayDoneBtn.classList.toggle("is-done", complete);
    var doneLabel = viewDay === today ? "오늘 2문장 학습 완료" : "이 날 2문장 학습 완료";
    els.dayDoneBtn.innerHTML = complete
      ? '<span aria-hidden="true">✅</span> Day ' + viewDay + " 학습 완료됨"
      : '<span aria-hidden="true">✅</span> ' + doneLabel;

    if (complete) {
      var nextDay = viewDay + 1;
      els.dayDoneNote.textContent = nextDay <= TOTAL_DAYS
        ? "Day " + viewDay + " 완료! 다음은 Day " + nextDay + " · " + (DAY_THEMES[nextDay] || "") + " 차례예요."
        : "30일 코스의 마지막 날이에요. 전체 문장을 다시 둘러보며 복습해 보세요.";
    } else {
      els.dayDoneNote.textContent = state.recall
        ? "가린 카드를 탭해 정답을 확인하고, 두 문장을 모두 완료해 보세요."
        : "두 문장을 체크하거나 이 버튼을 한 번 누르면 이 날의 학습이 완료됩니다.";
    }

    els.backTodayBtn.hidden = viewDay === today;
  }

  function renderTodayStats() {
    var today = todayDayNumber();
    var todayItems = itemsOfDay(today);
    var doneToday = todayItems.filter(function (item) { return isDone(item.id); }).length;
    var total = TRAVEL_SENTENCES.length;
    var done = doneCount();

    els.streak.textContent = String(computeStreak());
    els.todayVal.textContent = doneToday + "/" + todayItems.length;
    els.totalVal.textContent = done + "/" + total;
    els.progress.style.width = (total ? (done / total) * 100 : 0) + "%";
  }

  /* ── 둘러보기 ─────────────────────────────────────── */

  var browse = { q: "", cat: "전체", onlyDone: false };

  function buildChips() {
    var cats = ["전체"].concat(CATEGORIES);
    els.chips.innerHTML = cats.map(function (cat) {
      return '<button class="chip" type="button" data-cat="' + esc(cat) + '" aria-pressed="' +
        (browse.cat === cat ? "true" : "false") + '">' + esc(cat) + "</button>";
    }).join("");
  }

  function normalize(s) {
    return String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function filterItems() {
    var q = normalize(browse.q);
    return TRAVEL_SENTENCES.filter(function (item) {
      if (browse.cat !== "전체" && item.category !== browse.cat) return false;
      if (browse.onlyDone && !isDone(item.id)) return false;
      if (!q) return true;
      var hay = normalize([item.ko, item.en, item.ja, item.jaKana, item.jaKo, item.situation, item.category].join(" "));
      return hay.indexOf(q) !== -1;
    });
  }

  function renderBrowse() {
    var items = filterItems();
    els.browseCount.textContent = items.length + "문장";
    els.clearSearch.hidden = !browse.q;
    var empty = browse.q || browse.cat !== "전체" || browse.onlyDone
      ? '<div class="empty"><strong>조건에 맞는 문장이 없어요</strong>검색어나 필터를 바꿔 보세요.</div>'
      : '<div class="empty"><strong>아직 문장이 없어요</strong>데이터를 확인해 주세요.</div>';
    renderCards(els.browseList, items, empty);
  }

  /* ── 즐겨찾기 ─────────────────────────────────────── */

  function renderSaved() {
    var items = TRAVEL_SENTENCES.filter(function (item) { return isStarred(item.id); })
      .sort(function (a, b) { return a.day - b.day || a.id - b.id; });
    els.savedCount.textContent = items.length + "문장";
    renderCards(
      els.savedList,
      items,
      '<div class="empty"><strong>아직 저장한 문장이 없어요</strong>둘러보기에서 문장의 ☆를 눌러 두면 여기에 모여요.' +
        '<br><br><button class="tool-btn" type="button" data-goto="browse">문장 둘러보기</button></div>'
    );
  }

  /* ── 상태 변경 ───────────────────────────────────── */

  function updateDashboard() {
    renderTodayStats();
  }

  function setDone(id, value) {
    if (value) state.done[id] = true;
    else delete state.done[id];

    var item = byId[id];
    if (item) {
      var day = item.day;
      if (isDayComplete(day)) {
        state.days[day] = todayISO();
        markDayStudyDate();
      } else {
        delete state.days[day];
      }
    }
    saveState();
    updateDashboard();
    if (!els.views.today.hidden) renderToday();
    if (!els.views.browse.hidden) renderBrowse();
    if (!els.views.saved.hidden) renderSaved();
  }

  /* 카드 하나만 다시 그려서 스크롤 위치를 지킨다 */
  function refreshCard(id) {
    var item = byId[id];
    if (!item) return;
    var nodes = document.querySelectorAll('.card[data-id="' + id + '"]');
    nodes.forEach(function (node) {
      var wrap = document.createElement("div");
      wrap.innerHTML = cardHTML(item);
      var next = wrap.firstElementChild;
      if (!next) return;
      if (node.classList.contains("revealed")) next.classList.add("revealed");
      node.replaceWith(next);
    });
  }

  function toggleStar(id) {
    if (state.stars[id]) delete state.stars[id];
    else state.stars[id] = true;
    saveState();
    refreshCard(id);
    if (state.tab === "saved") renderSaved();
  }

  function completeDay(day) {
    var items = itemsOfDay(day);
    items.forEach(function (item) { state.done[item.id] = true; });
    state.days[day] = todayISO();
    markDayStudyDate();
    saveState();
    renderToday();
    updateDashboard();
    if (state.tab === "browse") renderBrowse();
    if (state.tab === "saved") renderSaved();
    toast("Day " + day + " 학습 완료! 🎉");
  }

  function setView(name) {
    if (!els.views[name]) name = "today";
    state.tab = name;
    saveState();
    Object.keys(els.views).forEach(function (key) {
      els.views[key].hidden = key !== name;
      var tab = els.tabs[key];
      if (tab) {
        tab.classList.toggle("active", key === name);
        tab.setAttribute("aria-selected", key === name ? "true" : "false");
      }
    });
    if (name === "browse") renderBrowse();
    if (name === "saved") renderSaved();
    if (name === "today") renderToday();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function changeDay(day) {
    viewDay = Math.min(TOTAL_DAYS, Math.max(1, day));
    renderToday();
  }

  /* ── 이벤트 ─────────────────────────────────────── */

  document.addEventListener("click", function (e) {
    var actEl = e.target.closest ? e.target.closest("[data-act]") : null;
    var card = e.target.closest ? e.target.closest(".card") : null;

    if (actEl) {
      var id = card ? Number(card.dataset.id) : 0;
      var item = byId[id];
      var act = actEl.dataset.act;

      if (act === "tts" && item) {
        speak(item, actEl.dataset.lang, actEl);
        return;
      }
      if (act === "star" && item) {
        toggleStar(id);
        return;
      }
      if (act === "done" && item) {
        var next = !isDone(id);
        setDone(id, next);
        if (next) {
          var dayItems = itemsOfDay(item.day);
          var dayNow = dayItems.filter(function (x) { return isDone(x.id); }).length;
          if (dayNow === dayItems.length) toast("Day " + item.day + " 두 문장을 모두 마쳤어요 🎉");
          else toast("한 문장 완료 · " + dayNow + "/" + dayItems.length);
        }
        return;
      }
    }

    var goto = e.target.closest ? e.target.closest("[data-goto]") : null;
    if (goto) {
      setView(goto.dataset.goto);
      return;
    }

    var chip = e.target.closest ? e.target.closest(".chip") : null;
    if (chip && chip.dataset.cat) {
      browse.cat = chip.dataset.cat;
      els.chips.querySelectorAll(".chip").forEach(function (c) {
        c.setAttribute("aria-pressed", c.dataset.cat === browse.cat ? "true" : "false");
      });
      renderBrowse();
      return;
    }

    /* 가리고 외우기: 카드 본문을 탭하면 정답 공개 */
    if (card && state.recall && !els.views.today.hidden) {
      card.classList.toggle("revealed");
      return;
    }
  });

  els.prevDay.addEventListener("click", function () { changeDay(viewDay - 1); });
  els.nextDay.addEventListener("click", function () { changeDay(viewDay + 1); });
  els.daySelect.addEventListener("change", function () {
    changeDay(Number(els.daySelect.value));
  });
  els.backTodayBtn.addEventListener("click", function () { changeDay(todayDayNumber()); });

  els.dayDoneBtn.addEventListener("click", function () {
    if (isDayComplete(viewDay)) {
      toast("이미 Day " + viewDay + " 학습을 완료했어요.");
      return;
    }
    completeDay(viewDay);
  });

  els.recallBtn.addEventListener("click", function () {
    state.recall = !state.recall;
    saveState();
    els.recallBtn.setAttribute("aria-pressed", state.recall ? "true" : "false");
    els.recallLabel.textContent = state.recall ? "정답 보이기" : "가리고 외우기";
    els.recallHint.hidden = !state.recall;
    renderToday();
    if (state.recall) toast("한국어 뜻만 보고 말해 보세요. 카드를 탭하면 정답이 보여요.");
  });

  els.speedBtn.addEventListener("click", function () {
    state.speed = state.speed === SPEEDS.normal ? SPEEDS.slow : SPEEDS.normal;
    saveState();
    updateSpeedUI();
    toast(state.speed === SPEEDS.normal ? "듣기 속도 1.0x" : "듣기 속도 0.75x · 천천히 들려요");
  });

  function updateSpeedUI() {
    var slow = state.speed === SPEEDS.slow;
    els.speedBtn.setAttribute("aria-pressed", slow ? "true" : "false");
    els.speedLabel.textContent = slow ? "0.75x" : "1.0x";
    els.speedBtn.setAttribute("aria-label", slow ? "듣기 속도 0.75배속, 누르면 1배속" : "듣기 속도 1배속, 누르면 0.75배속");
  }

  els.searchInput.addEventListener("input", function () {
    browse.q = els.searchInput.value;
    renderBrowse();
  });
  els.clearSearch.addEventListener("click", function () {
    browse.q = "";
    els.searchInput.value = "";
    els.searchInput.focus();
    renderBrowse();
  });
  els.onlyDone.addEventListener("change", function () {
    browse.onlyDone = els.onlyDone.checked;
    renderBrowse();
  });

  Object.keys(els.tabs).forEach(function (key) {
    els.tabs[key].addEventListener("click", function () { setView(key); });
  });

  document.addEventListener("keydown", function (e) {
    if (els.views.today.hidden) return;
    var tag = (e.target.tagName || "").toLowerCase();
    if (tag === "input" || tag === "select" || tag === "textarea") return;
    if (e.key === "ArrowLeft") changeDay(viewDay - 1);
    if (e.key === "ArrowRight") changeDay(viewDay + 1);
  });

  window.addEventListener("scroll", function () {
    els.header.classList.toggle("scrolled", window.scrollY > 4);
  }, { passive: true });

  /* ── 시작 ───────────────────────────────────────── */

  function init() {
    buildDaySelect();
    buildChips();
    updateSpeedUI();

    els.recallBtn.setAttribute("aria-pressed", state.recall ? "true" : "false");
    els.recallLabel.textContent = state.recall ? "정답 보이기" : "가리고 외우기";
    els.recallHint.hidden = !state.recall;

    renderTodayStats();
    renderToday();
    setView(state.tab === "browse" || state.tab === "saved" ? state.tab : "today");

    loadVoices();
    if (synth) {
      if (typeof synth.addEventListener === "function") {
        synth.addEventListener("voiceschanged", loadVoices);
      } else {
        synth.onvoiceschanged = loadVoices;
      }
      window.setTimeout(loadVoices, 1200);
    }
  }

  init();
})();

// 大学受験に必要な四つの要素 共通スクリプト
"use strict";

document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", function () {
  setupReveal();
  setupCountdown();
  setupTracker();
  setupQuiz();
});

/* ---------- スクロールでふわっと表示 ---------- */
function setupReveal() {
  const targets = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    targets.forEach(function (el) { el.classList.add("is-visible"); });
    return;
  }
  const observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  targets.forEach(function (el) { observer.observe(el); });
}

/* ---------- 共通テストまでのカウントダウン ---------- */
function setupCountdown() {
  const box = document.getElementById("countdown");
  if (!box) { return; }
  const exam = new Date("2028-01-15T09:00:00+09:00");
  const days = Math.ceil((exam.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  const num = document.getElementById("countdown-days");
  const msg = document.getElementById("countdown-msg");
  if (days > 0) {
    num.textContent = String(days);
    if (days <= 60) {
      msg.textContent = "ここからは新しいことより、解ける問題を確実に。";
    } else if (days <= 180) {
      msg.textContent = "過去問で「合格までの距離」を測る時期です。";
    } else {
      msg.textContent = "基礎を固めるなら、今がいちばん早い日です。";
    }
  } else {
    num.textContent = "0";
    msg.textContent = "次の受験生へ。準備は今日から始められます。";
  }
}

/* ---------- 習慣トラッカー（7日間） ---------- */
function setupTracker() {
  const tracker = document.getElementById("tracker");
  if (!tracker) { return; }
  const KEY = "yonyoso-tracker";
  const buttons = tracker.querySelectorAll(".day");
  const msg = document.getElementById("tracker-msg");
  let state = [false, false, false, false, false, false, false];

  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved) && saved.length === 7) { state = saved; }
  } catch (e) { /* 保存領域が使えない環境では記録しない */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 無視 */ }
  }

  function render() {
    let count = 0;
    buttons.forEach(function (btn, i) {
      btn.classList.toggle("is-done", state[i]);
      btn.setAttribute("aria-pressed", state[i] ? "true" : "false");
      if (state[i]) { count += 1; }
    });
    const comments = [
      "まずは今日の一回から。印をつけてみましょう。",
      "一日できました。最初の一歩がいちばん重い。",
      "二日目。続けようとしている自分を認めましょう。",
      "三日坊主を越えました。ここからが習慣です。",
      "四日。勉強が「特別なこと」でなくなってきました。",
      "五日。週の大半を積み上げられています。",
      "六日。あと一日で一週間の完走です。",
      "七日間、完走。この一週間を来週も繰り返しましょう。"
    ];
    msg.textContent = count + " / 7 日 ― " + comments[count];
  }

  buttons.forEach(function (btn, i) {
    btn.addEventListener("click", function () {
      state[i] = !state[i];
      save();
      render();
    });
  });

  const reset = document.getElementById("tracker-reset");
  if (reset) {
    reset.addEventListener("click", function () {
      state = [false, false, false, false, false, false, false];
      save();
      render();
    });
  }
  render();
}

/* ---------- 四つの要素 自己診断 ---------- */
function setupQuiz() {
  const form = document.getElementById("quiz");
  if (!form) { return; }

  const ELEMENTS = [
    { key: "senryaku", name: "戦略", page: "senryaku.html",
      advice: "志望校の配点と過去問を確認し、入試日から逆算した月ごとの目標を書き出しましょう。" },
    { key: "shukan", name: "習慣", page: "shukan.html",
      advice: "「毎日この時間・この場所」で机に向かう固定枠を一つ決め、記録をつけましょう。" },
    { key: "gakuryoku", name: "学力", page: "gakuryoku.html",
      advice: "解けなかった問題を「なぜ解けなかったか」まで振り返り、翌日と一週間後に解き直しましょう。" },
    { key: "kokoro", name: "心と体", page: "kokoro.html",
      advice: "睡眠時間を先に確保し、模試の判定は「次にやること」を決める材料として受け止めましょう。" }
  ];

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    const scores = {};
    const counts = {};
    let unanswered = 0;

    ELEMENTS.forEach(function (el) { scores[el.key] = 0; counts[el.key] = 0; });

    form.querySelectorAll("fieldset").forEach(function (fs) {
      const key = fs.getAttribute("data-element");
      const checked = fs.querySelector("input:checked");
      counts[key] += 1;
      if (checked) {
        scores[key] += Number(checked.value);
      } else {
        unanswered += 1;
      }
    });

    const notice = document.getElementById("quiz-notice");
    if (unanswered > 0) {
      notice.textContent = "未回答の質問が " + unanswered + " 問あります。すべて答えると正確に診断できます。";
      return;
    }
    notice.textContent = "";

    // 各要素を 0〜100 に換算（1問あたり最大2点）
    const percents = ELEMENTS.map(function (el) {
      return Math.round(scores[el.key] / (counts[el.key] * 2) * 100);
    });

    drawRadar(percents, ELEMENTS);
    showAdvice(percents, ELEMENTS);

    const result = document.getElementById("result");
    result.hidden = false;
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}

function drawRadar(percents, elements) {
  const svg = document.getElementById("radar");
  const NS = "http://www.w3.org/2000/svg";
  const cx = 190;
  const cy = 190;
  const R = 130;
  // 上・右・下・左の順に配置
  const angles = [-90, 0, 90, 180].map(function (d) { return d * Math.PI / 180; });

  while (svg.firstChild) { svg.removeChild(svg.firstChild); }

  function make(tag, attrs) {
    const node = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    svg.appendChild(node);
    return node;
  }

  [0.25, 0.5, 0.75, 1].forEach(function (r) {
    make("circle", { cx: cx, cy: cy, r: R * r, fill: "none", stroke: "#cfc6b6", "stroke-width": 1 });
  });
  angles.forEach(function (a) {
    make("line", { x1: cx, y1: cy, x2: cx + R * Math.cos(a), y2: cy + R * Math.sin(a), stroke: "#cfc6b6", "stroke-width": 1 });
  });

  const points = percents.map(function (p, i) {
    const r = R * Math.max(p, 4) / 100;
    return (cx + r * Math.cos(angles[i])).toFixed(1) + "," + (cy + r * Math.sin(angles[i])).toFixed(1);
  }).join(" ");
  make("polygon", { points: points, fill: "rgba(181,71,42,0.18)", stroke: "#b5472a", "stroke-width": 2, "stroke-linejoin": "round" });

  const labelPos = [
    { x: cx, y: cy - R - 22 },
    { x: cx + R + 30, y: cy + 6 },
    { x: cx, y: cy + R + 36 },
    { x: cx - R - 30, y: cy + 6 }
  ];
  elements.forEach(function (el, i) {
    const t = make("text", { x: labelPos[i].x, y: labelPos[i].y, "text-anchor": "middle", "font-size": 17, fill: "#22201c" });
    t.textContent = el.name + " " + percents[i];
  });
}

function showAdvice(percents, elements) {
  const list = document.getElementById("result-list");
  const summary = document.getElementById("result-summary");
  list.textContent = "";

  let minIndex = 0;
  percents.forEach(function (p, i) { if (p < percents[minIndex]) { minIndex = i; } });
  const total = Math.round(percents.reduce(function (a, b) { return a + b; }, 0) / 4);
  summary.textContent = "総合 " + total + " 点。いちばん伸びしろがあるのは「" +
    elements[minIndex].name + "」です。";

  elements.forEach(function (el, i) {
    const li = document.createElement("li");
    const head = document.createElement("strong");
    head.textContent = el.name + "（" + percents[i] + "）";
    const body = document.createElement("span");
    body.textContent = percents[i] >= 75
      ? " ― よく整っています。この状態を保ちましょう。"
      : " ― " + el.advice + " ";
    li.appendChild(head);
    li.appendChild(body);
    if (percents[i] < 75) {
      const a = document.createElement("a");
      a.href = el.page;
      a.textContent = "詳しく読む";
      li.appendChild(a);
    }
    list.appendChild(li);
  });
}

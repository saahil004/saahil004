#!/usr/bin/env node
/**
 * Builds the README's cards in the style of saahilghulammohammad.vercel.app:
 * the lavender hero with the lime giant name, ink panels, cream type, Inter Tight.
 *
 *   node scripts/build-cards.mjs           header, stats and languages (needs GH_TOKEN)
 *   node scripts/build-cards.mjs --header  the header only, no network
 *
 * GH_TOKEN must belong to the profile's owner to count private work: a fine-grained token
 * with read-only "Contents" access to all of your repositories is enough. Any other token
 * only sees public repositories.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LOGIN = process.env.PROFILE_LOGIN || "saahil004";
const UTC_OFFSET_HOURS = 5; // Karachi; PKT has no daylight saving.
const W = 1200;
const PAD = 48;

const C = {
  ink: "#151515",
  ink2: "#1f1f1f",
  cream: "#fafbdb",
  muted: "#b8b8ab",
  lime: "#d6ff0b",
  lavender: "#6d6596",
};

// ---------------------------------------------------------------------------- type

const fonts = join(ROOT, "scripts", "fonts");
const metrics = JSON.parse(readFileSync(join(fonts, "metrics.json"), "utf8"));
const woff = (weight) => readFileSync(join(fonts, `inter-tight-${weight}.woff`)).toString("base64");

/** Width of `text` in px at `size`, with letter-spacing `track` in em. Kerning is ignored. */
function measure(text, size, weight = 500, track = 0) {
  const { upm, adv } = metrics[weight];
  const chars = [...text];
  const units = chars.reduce((sum, ch) => sum + (adv[ch] ?? adv["0"]), 0);
  return (units / upm) * size + track * size * chars.length;
}

/** Greedy word wrap to `max` px. */
function wrap(text, size, max, weight = 500, track = 0) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size, weight, track) > max) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => n.toLocaleString("en-US");

function style() {
  return `<style>
@font-face{font-family:IT;font-weight:500;src:url(data:font/woff;base64,${woff(500)}) format("woff")}
@font-face{font-family:IT;font-weight:700;src:url(data:font/woff;base64,${woff(700)}) format("woff")}
text{font-family:IT,"Inter Tight",Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;font-weight:500;font-feature-settings:"ss01","cv11"}
.b{font-weight:700}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 9s linear infinite}
.pulse{animation:pulse 2.4s ease-in-out infinite}
.flick{animation:pulse 5s ease-in-out infinite}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{50%{opacity:.2}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>`;
}

function svg(h, title, desc, bg, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
${style()}
<clipPath id="card"><rect width="${W}" height="${h}" rx="22"/></clipPath>
<g clip-path="url(#card)">
${bg}
${body}
</g>
<rect x=".5" y=".5" width="${W - 1}" height="${h - 1}" rx="21.5" fill="none" stroke="${C.cream}" stroke-opacity=".08"/>
</svg>
`;
}

const delay = (ms) => (ms ? ` style="animation-delay:${ms}ms"` : "");

function text(x, y, value, { size = 15, fill = C.cream, weight = 500, track = 0, anchor, cls = "", opacity, ms = 0 } = {}) {
  const attrs = [
    `x="${x}"`,
    `y="${y}"`,
    `font-size="${size}"`,
    `fill="${fill}"`,
    weight === 700 ? `class="b ${cls}"` : cls ? `class="${cls}"` : "",
    track ? `letter-spacing="${track}em"` : "",
    anchor ? `text-anchor="${anchor}"` : "",
    opacity !== undefined ? `fill-opacity="${opacity}"` : "",
  ].filter(Boolean);
  return `<text ${attrs.join(" ")}${delay(ms)}>${esc(value)}</text>`;
}

/** Uppercase label, like the site's Roboto `label` utility. */
const label = (x, y, value, opts = {}) => text(x, y, value.toUpperCase(), { size: 14, fill: C.muted, track: 0.04, ...opts });

// ---------------------------------------------------------------------------- marks (from src/components/ui/icons.tsx)

const BRAND_MARK =
  "M10 2h30v12H22a3 3 0 0 0 0 6h8c9.4 0 16 6.2 16 14s-6.6 14-16 14H2V36h28a3 3 0 0 0 0-6h-8C12.6 30 6 23.8 6 16 6 9.6 7.4 5.2 10 2Z";

const brandMark = (x, y, size, fill) =>
  `<path transform="translate(${x} ${y}) scale(${size / 48})" fill="${fill}" d="${BRAND_MARK}"/>`;

const plus = (cx, cy, size, stroke) =>
  `<path d="M${cx} ${cy - size / 2}v${size}M${cx - size / 2} ${cy}h${size}" stroke="${stroke}" stroke-width="1.5" fill="none"/>`;

const asterisk = (cx, cy, size, stroke) =>
  `<g transform="translate(${cx - size / 2} ${cy - size / 2}) scale(${size / 100})"><g class="spin"><path d="M50 6v88M12 28l76 44M12 72l76-44" fill="none" stroke="${stroke}" stroke-width="9" stroke-linecap="round"/></g></g>`;

const arrowUpRight = (x, y, size, stroke) =>
  `<path transform="translate(${x} ${y}) scale(${size / 24})" d="M7 17 17 7M8 7h9v9" fill="none" stroke="${stroke}" stroke-width="1.8"/>`;

/** Hero badge bullet: a cream ring with a lime dot. */
const ringDot = (cx, cy, r) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.cream}" stroke-opacity=".5"/><circle cx="${cx}" cy="${cy}" r="${(r * 0.32).toFixed(1)}" fill="${C.lime}"/>`;

/** Section header row shared by the ink cards: "(Label)  [ Saahil ]" with the spinning asterisk. */
function cardHead(name, right) {
  return [
    label(PAD, 66, `(${name})`, { size: 15 }),
    label(PAD + measure(`(${name.toUpperCase()})`, 15, 500, 0.04) + 18, 66, "[ Saahil ]", { size: 11, fill: C.cream, opacity: 0.8 }),
    right ? label(W - PAD - 54, 66, right, { anchor: "end" }) : "",
    asterisk(W - PAD - 16, 60, 32, C.lime),
  ].join("\n");
}

// ---------------------------------------------------------------------------- header

/** Seeded random, so the background texture is identical on every build. */
function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

/** Rows of soft bars, like the projected code in the hero video. */
function codeTexture(h) {
  const rand = random(7);
  const bars = [];
  for (let y = 26; y < h; y += 30) {
    let x = 20 + rand() * 60;
    while (x < W - 20) {
      const w = 24 + rand() * 140;
      if (rand() > 0.28) {
        const fill = rand() > 0.82 ? "#7fd3ff" : C.cream;
        const flick = rand() > 0.85 ? ` class="flick" style="animation-delay:-${(rand() * 5).toFixed(1)}s"` : "";
        bars.push(`<rect x="${x.toFixed(0)}" y="${y}" width="${w.toFixed(0)}" height="9" rx="4.5" fill="${fill}" fill-opacity="${(0.04 + rand() * 0.07).toFixed(2)}"${flick}/>`);
      }
      x += w + 10 + rand() * 30;
    }
  }
  return bars.join("");
}

function header() {
  const H = 652;
  const site = {
    headline: "Full-stack & AI developer building web apps + ML-powered products + and fast digital experiences™",
    badges: [
      ["Dean's", "List"],
      ["DeepLearning.AI", "Certified"],
      ["14 live", "deployments"],
    ],
    giant: "Saahil.dev",
  };

  const bg = [
    `<rect width="${W}" height="${H}" fill="${C.lavender}"/>`,
    `<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d2355" stop-opacity=".35"/><stop offset=".45" stop-color="#2d2355" stop-opacity=".1"/><stop offset="1" stop-color="#141028" stop-opacity=".4"/></linearGradient>`,
    codeTexture(H),
    `<rect width="${W}" height="${H}" fill="url(#shade)"/>`,
  ].join("\n");

  // Top bar: brand mark, name with ®, and a location label.
  const nameSize = 34;
  const top = [
    brandMark(PAD, 34, 29, C.lime),
    text(PAD + 36, 62, "Saahil", { size: nameSize, weight: 700, track: -0.05 }),
    text(PAD + 36 + measure("Saahil", nameSize, 700, -0.05) + 2, 46, "®", { size: 13 }),
    label(W - PAD, 58, "Karachi, Pakistan", { anchor: "end", fill: C.cream }),
    label(W - PAD - 190, 58, "Open to work", { anchor: "end", fill: C.cream }),
    `<circle cx="${W - PAD - 190 - measure("OPEN TO WORK", 14, 500, 0.04) - 14}" cy="53" r="5" fill="${C.lime}" class="pulse"/>`,
  ].join("\n");

  // Headline and badges, left column.
  const hSize = 33;
  const lines = wrap(site.headline, hSize, 600, 500, -0.035);
  const headline = lines
    .map((line, i) => text(PAD, 150 + i * 39, line, { size: hSize, track: -0.035 }))
    .join("\n");

  const badgeY = 150 + lines.length * 39 + 34;
  const badges = site.badges
    .map(([a, b], i) => {
      const x = PAD + i * 210;
      return `<g>${ringDot(x + 15, badgeY + 10, 15)}${label(x + 42, badgeY + 5, a, { fill: C.cream, size: 14 })}${label(x + 42, badgeY + 24, b, { fill: C.cream, size: 14 })}</g>`;
    })
    .join("\n");

  // Hero card, right column: photo with a LinkedIn button, title, body and the brand mark.
  const cw = 296;
  const cx = W - PAD - cw;
  const cy = 98;
  const p = 14;
  const iw = cw - p * 2;
  const ih = Math.round(iw / 1.47);
  const photo = readFileSync(join(ROOT, "scripts", "media", "hero-card.jpg")).toString("base64");
  const btnW = 100;
  const card = `<g>
<rect x="${cx}" y="${cy}" width="${cw}" height="${ih + p * 2 + 92}" rx="4" fill="${C.cream}"/>
<clipPath id="photo"><rect x="${cx + p}" y="${cy + p}" width="${iw}" height="${ih}" rx="3"/></clipPath>
<image href="data:image/jpeg;base64,${photo}" x="${cx + p}" y="${cy + p}" width="${iw}" height="${ih}" preserveAspectRatio="xMidYMid slice" clip-path="url(#photo)"/>
<rect x="${cx + p + iw - 10 - btnW - 33}" y="${cy + p + ih - 10 - 30}" width="${btnW}" height="30" rx="2" fill="${C.cream}"/>
${label(cx + p + iw - 10 - 33 - btnW / 2, cy + p + ih - 20, "LinkedIn", { fill: C.ink, size: 11, track: 0.18, anchor: "middle" })}
<rect x="${cx + p + iw - 10 - 30}" y="${cy + p + ih - 10 - 30}" width="30" height="30" rx="2" fill="${C.cream}"/>
${arrowUpRight(cx + p + iw - 10 - 26, cy + p + ih - 36, 22, C.ink)}
${label(cx + p, cy + p + ih + 34, "Full-stack & AI developer", { fill: C.ink, size: 16 })}
${text(cx + p, cy + p + ih + 70, "Currently building at LiveBits.", { size: 15, fill: C.ink, track: -0.01 })}
${brandMark(cx + cw - p - 22, cy + p + ih + 54, 22, C.ink)}
</g>`;

  // Giant lime name, fitted to the width and revealed upwards.
  const gw = W - PAD * 2;
  const natural = measure(site.giant, 100, 700, -0.055);
  const gSize = Math.floor((100 * gw) / natural);
  const baseline = H - 26;
  const capTop = baseline - gSize * 0.74;
  const giant = text(PAD - gSize * 0.03, baseline, site.giant, { size: gSize, fill: C.lime, weight: 700, track: -0.055 });
  const pluses = [PAD - 14, W / 2, W - PAD + 14].map((x) => plus(x, capTop - 26, 22, C.cream)).join("");

  return svg(
    H,
    "Saahil.dev",
    "Saahil Ghulam Mohammad, full-stack and AI developer in Karachi, Pakistan. Dean's List, DeepLearning.AI certified, 14 live deployments. Currently building at LiveBits.",
    bg,
    [top, headline, badges, card, pluses, giant].join("\n"),
  );
}

// ---------------------------------------------------------------------------- GitHub data

async function gql(token, query, variables = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: { authorization: `bearer ${token}`, "content-type": "application/json", "user-agent": "profile-cards" },
      body: JSON.stringify({ query, variables }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && !body.errors) return body.data;
    if (attempt < 4 && (res.status >= 500 || res.status === 403 || res.status === 429)) {
      await new Promise((r) => setTimeout(r, 3000 * attempt));
      continue;
    }
    throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body.message ?? body)}`);
  }
}

const REPO_FIELDS = `pageInfo { hasNextPage endCursor }
  nodes { name owner { login } languages(first: 25, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name } } } defaultBranchRef { name } }`;

const HISTORY = `query($owner: String!, $name: String!, $author: ID!, $after: String) {
  repository(owner: $owner, name: $name) { defaultBranchRef { target { ... on Commit {
    history(first: 100, after: $after, author: { id: $author }) { pageInfo { hasNextPage endCursor } nodes { authoredDate } }
  } } } }
}`;

async function collect(token) {
  const who = await gql(token, `query($login: String!) { viewer { login } user(login: $login) { id } }`, { login: LOGIN });
  const self = who.viewer.login.toLowerCase() === LOGIN.toLowerCase();
  // The owner's own token lists private repositories through `viewer`; anyone else sees public ones.
  const listQuery = self
    ? `query($after: String) { viewer { repositories(first: 50, after: $after, ownerAffiliations: OWNER, isFork: false) { ${REPO_FIELDS} } } }`
    : `query($login: String!, $after: String) { user(login: $login) { repositories(first: 50, after: $after, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) { ${REPO_FIELDS} } } }`;

  const repos = [];
  for (let after = null; ; ) {
    const data = await gql(token, listQuery, { login: LOGIN, after });
    const page = (self ? data.viewer : data.user).repositories;
    repos.push(...page.nodes);
    if (!page.pageInfo.hasNextPage) break;
    after = page.pageInfo.endCursor;
  }

  const dates = [];
  const queue = repos.filter((r) => r.defaultBranchRef);
  async function worker() {
    for (let repo = queue.shift(); repo; repo = queue.shift()) {
      for (let after = null; ; ) {
        const data = await gql(token, HISTORY, { owner: repo.owner.login, name: repo.name, author: who.user.id, after });
        const history = data.repository?.defaultBranchRef?.target?.history;
        if (!history) break;
        for (const node of history.nodes) dates.push(node.authoredDate);
        if (!history.pageInfo.hasNextPage) break;
        after = history.pageInfo.endCursor;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));

  const languages = new Map();
  for (const repo of repos) {
    for (const { size, node } of repo.languages.edges) languages.set(node.name, (languages.get(node.name) ?? 0) + size);
  }

  return { includesPrivate: self, repoCount: repos.length, dates, languages };
}

// ---------------------------------------------------------------------------- stats

const DAY = 86_400_000;
const localDay = (iso) => new Date(Date.parse(iso) + UTC_OFFSET_HOURS * 3_600_000).toISOString().slice(0, 10);
const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

function summarize({ dates }) {
  const today = localDay(new Date().toISOString());
  const perDay = new Map();
  for (const d of dates) {
    const day = localDay(d);
    perDay.set(day, (perDay.get(day) ?? 0) + 1);
  }

  const days = [...perDay.keys()].sort();
  let longest = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && addDays(days[i - 1], 1) === days[i] ? run + 1 : 1;
    longest = Math.max(longest, run);
  }

  // A streak is still alive if the last commit was yesterday.
  let current = 0;
  let cursor = perDay.has(today) ? today : addDays(today, -1);
  while (perDay.has(cursor)) {
    current++;
    cursor = addDays(cursor, -1);
  }

  const yearAgo = addDays(today, -364);
  const recent = [...perDay].filter(([day]) => day >= yearAgo);
  const busiest = recent.reduce((best, entry) => (entry[1] > best[1] ? entry : best), ["", 0]);

  return {
    today,
    perDay,
    total: dates.length,
    lastYear: recent.reduce((sum, [, n]) => sum + n, 0),
    activeDays: recent.length,
    longest,
    current,
    busiest,
  };
}

/** Mix two #rrggbb colours. */
function mix(a, b, t) {
  const pa = a.match(/\w\w/g).map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g).map((h) => parseInt(h, 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

const LEVELS = [C.ink2, mix(C.ink2, C.lime, 0.28), mix(C.ink2, C.lime, 0.5), mix(C.ink2, C.lime, 0.74), C.lime];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function heatmap(s, x0, y0, width) {
  const dow = new Date(`${s.today}T00:00:00Z`).getUTCDay();
  const start = addDays(s.today, -(52 * 7 + dow));
  const gutter = 44;
  const pitch = (width - gutter) / 53;
  const size = pitch - 4;

  const counts = [];
  for (let d = start; d <= s.today; d = addDays(d, 1)) counts.push(s.perDay.get(d) ?? 0);
  const sorted = counts.filter(Boolean).sort((a, b) => a - b);
  const q = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 1;
  const [q1, q2, q3] = [q(0.25), q(0.5), q(0.75)];
  const level = (n) => (n === 0 ? 0 : n <= q1 ? 1 : n <= q2 ? 2 : n <= q3 ? 3 : 4);

  const out = [];
  let lastLabel = -4;
  for (let col = 0; col < 53; col++) {
    const cells = [];
    for (let row = 0; row < 7; row++) {
      const day = addDays(start, col * 7 + row);
      if (day > s.today) break;
      // Month names sit over the column that holds the 1st.
      if (day.endsWith("-01") && col - lastLabel >= 3) {
        out.push(label(x0 + gutter + col * pitch, y0 - 12, MONTHS[Number(day.slice(5, 7)) - 1], { size: 12 }));
        lastLabel = col;
      }
      const n = s.perDay.get(day) ?? 0;
      cells.push(
        `<rect x="${(x0 + gutter + col * pitch).toFixed(1)}" y="${(y0 + row * pitch).toFixed(1)}" width="${size.toFixed(1)}" height="${size.toFixed(1)}" rx="3.5" fill="${LEVELS[level(n)]}"><title>${n} commit${n === 1 ? "" : "s"} on ${day}</title></rect>`,
      );
    }
    out.push(`<g>${cells.join("")}</g>`);
  }
  for (const [row, name] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]]) {
    out.push(label(x0, y0 + row * pitch + size * 0.78, name, { size: 11 }));
  }
  return { svg: out.join("\n"), height: 7 * pitch - 4 };
}

function statsCard(data) {
  const s = summarize(data);
  const longDate = (day) => {
    const [y, m, d] = day.split("-");
    return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`;
  };

  const statement = [
    text(PAD, 150, "Shipping from first idea", { size: 46, fill: C.muted, track: -0.035 }),
    text(PAD + measure("Shipping from first idea ", 46, 500, -0.035), 150, "to production.", { size: 46, fill: C.cream, track: -0.035 }),
  ].join("\n");

  const counters = [
    [fmt(s.total), "Total commits"],
    [fmt(s.lastYear), "Commits, last 12 months"],
    [fmt(data.repoCount), "Repositories"],
    [`${s.longest}`, "Longest streak, days"],
  ];
  const colW = (W - PAD * 2) / 4;
  const counterRow = counters
    .map(([value, name], i) => {
      const x = PAD + i * colW;
      return `<g>${text(x, 262, value, { size: 72, weight: 700, track: -0.05 })}${label(x + 2, 296, name)}</g>`;
    })
    .join("\n");

  const mapTop = 430;
  const map = heatmap(s, PAD, mapTop, W - PAD * 2);
  const legendX = W - PAD - 5 * 18 - 44;
  const legendY = 384;
  const legend = [
    label(PAD, legendY, "Commit activity", { fill: C.cream }),
    label(legendX - 10, legendY, "Less", { size: 12, anchor: "end" }),
    ...LEVELS.map((fill, i) => `<rect x="${legendX + i * 18}" y="${legendY - 12}" width="13" height="13" rx="3" fill="${fill}"/>`),
    label(legendX + 5 * 18 + 4, legendY, "More", { size: 12 }),
  ].join("");

  const footY = mapTop + map.height + 56;
  const facts = [
    ["Current streak", `${s.current} day${s.current === 1 ? "" : "s"}`],
    ["Active days, last 12 months", fmt(s.activeDays)],
    ["Busiest day", s.busiest[1] ? `${s.busiest[1]} commits, ${longDate(s.busiest[0])}` : "-"],
  ];
  let fx = PAD;
  const factRow = facts
    .map(([name, value]) => {
      const out = `${label(fx, footY, name)}${text(fx, footY + 28, value, { size: 22, track: -0.02 })}`;
      fx += Math.max(measure(name.toUpperCase(), 14, 500, 0.04), measure(value, 22, 500, -0.02)) + 64;
      return out;
    })
    .join("\n");

  const H = footY + 84;
  const scope = data.includesPrivate ? "every repository I own, private ones included" : "my public repositories";
  const note = label(PAD, H - 30, `Commits on default branches of ${scope}. Times in PKT.`, { size: 11, opacity: 0.7 });

  return svg(
    H,
    "GitHub stats",
    `${fmt(s.total)} total commits, ${fmt(s.lastYear)} in the last 12 months, across ${data.repoCount} repositories. Longest streak ${s.longest} days, current streak ${s.current} days.`,
    `<rect width="${W}" height="${H}" fill="${C.ink}"/>`,
    [cardHead("Stats"), statement, counterRow, `<path d="M${PAD} 340H${W - PAD}" stroke="${C.cream}" stroke-opacity=".1"/>`, legend, map.svg, factRow, note].join("\n"),
  );
}

// ---------------------------------------------------------------------------- languages

const SWATCHES = [C.lime, C.cream, "#9aa63c", C.muted, "#6d7044", "#55554d", "#3d3d37", "#2a2a26"];

function languagesCard(data) {
  const total = [...data.languages.values()].reduce((a, b) => a + b, 0) || 1;
  const sorted = [...data.languages].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, 7);
  const rest = sorted.slice(7).reduce((sum, [, n]) => sum + n, 0);
  if (rest) top.push(["Other", rest]);
  const pct = (n) => (100 * n) / total;

  // Stacked bar with ink gaps between segments.
  const barY = 108;
  const barW = W - PAD * 2;
  let x = PAD;
  const segments = top
    .map(([name, n], i) => {
      const w = Math.max(3, (barW * n) / total);
      const seg = `<rect x="${x.toFixed(1)}" y="${barY}" width="${Math.max(1, w - 3).toFixed(1)}" height="16" rx="3" fill="${SWATCHES[i]}"><title>${esc(name)} ${pct(n).toFixed(1)}%</title></rect>`;
      x += w;
      return seg;
    })
    .join("");
  const bar = `<clipPath id="bar"><rect x="${PAD}" y="${barY}" width="${barW}" height="16" rx="8"/></clipPath><g clip-path="url(#bar)">${segments}</g>`;

  // Two columns of numbered rows, like the site's toolkit list.
  const gap = 56;
  const colW = (barW - gap) / 2;
  const rowH = 58;
  const listTop = 176;
  const perCol = Math.ceil(top.length / 2);
  const rows = top
    .map(([name, n], i) => {
      const col = Math.floor(i / perCol);
      const row = i % perCol;
      const rx = PAD + col * (colW + gap);
      const ry = listTop + row * rowH;
      return `<g>
${label(rx, ry + 36, String(i + 1).padStart(2, "0"), { size: 12 })}
<circle cx="${rx + 42}" cy="${ry + 30}" r="6" fill="${SWATCHES[i]}"/>
${text(rx + 60, ry + 38, name, { size: 26, track: -0.03 })}
${text(rx + colW, ry + 38, `${pct(n).toFixed(1)}%`, { size: 22, fill: C.muted, anchor: "end", track: -0.02 })}
<path d="M${rx} ${ry + rowH}H${rx + colW}" stroke="${C.cream}" stroke-opacity=".1"/>
</g>`;
    })
    .join("\n");

  const H = listTop + perCol * rowH + 60;
  const scope = data.includesPrivate ? "private ones included" : "public only";
  return svg(
    H,
    "Most used languages",
    `Languages by code size across ${data.repoCount} repositories: ${top.map(([n, v]) => `${n} ${pct(v).toFixed(1)}%`).join(", ")}.`,
    `<rect width="${W}" height="${H}" fill="${C.ink}"/>`,
    [
      cardHead("Languages", `By code size, ${data.repoCount} repositories`),
      bar,
      rows,
      label(PAD, H - 30, `Measured by GitHub Linguist across every repository I own, ${scope}.`, { size: 11, opacity: 0.7 }),
    ].join("\n"),
  );
}

// ---------------------------------------------------------------------------- main

const assets = join(ROOT, "assets");
writeFileSync(join(assets, "header.svg"), header());
console.log("wrote assets/header.svg");

if (!process.argv.includes("--header")) {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Set GH_TOKEN to a token that can read your repositories.");
  const data = await collect(token);
  writeFileSync(join(assets, "stats.svg"), statsCard(data));
  writeFileSync(join(assets, "languages.svg"), languagesCard(data));
  console.log(
    `wrote assets/stats.svg and assets/languages.svg: ${data.dates.length} commits, ${data.repoCount} repositories, private ${data.includesPrivate ? "included" : "excluded"}`,
  );
}

#!/usr/bin/env node
// Deterministic reuse check: DESIGN.md + changed files + justifications -> reuse.json
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from "node:fs";
import { join, basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { buildInventory, capOf, formatOf, listProjectFiles } from "./inventory.mjs";
import {
  bindTokens,
  spacingBaseOf,
  tokensOf,
  componentTokensOf,
  tableOf,
  tokenFilesOf,
  isTokenFile,
  tokenFilePaths,
} from "./design-md.mjs";
import { resolveClass, tokenRefsIn, classesIn } from "./token-refs.mjs";

const hexOf = (n) =>
  Math.max(0, Math.min(255, Number(n)))
    .toString(16)
    .padStart(2, "0");
const COLOUR_RE =
  /(?<![\w&])(?<!\b(?:href|id)\s*=\s*["']?)#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])|\b(rgba?|hsla?)\(\s*([^)]*?)\s*\)/gi;

function normColour(m) {
  if (m[1] !== undefined) {
    let h = m[1].toLowerCase();
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    if (h.length === 8 && h.endsWith("ff")) h = h.slice(0, 6);
    return "#" + h;
  }
  const fn = m[2].toLowerCase();
  const parts = m[3].split(/[\s,/]+/).filter(Boolean);
  if (fn.startsWith("rgb") && parts.length >= 3 && parts.slice(0, 3).every((p) => /^\d+(\.\d+)?$/.test(p))) {
    const alpha = parts[3];
    if (alpha === undefined || Number(alpha) === 1) return "#" + parts.slice(0, 3).map(hexOf).join("");
  }
  return `${fn.replace(/a$/, "")}(${parts.join(",")})`.toLowerCase();
}

function colours(text) {
  const found = [];
  for (const m of text.matchAll(COLOUR_RE)) {
    if (m[3] !== undefined && /var\(/i.test(m[3])) continue;
    found.push({ value: normColour(m), index: m.index });
  }
  return found;
}

const lineOf = (text, idx) => text.slice(0, idx).split("\n").length;
const justify = (item, just) => {
  const key = [item.name, item.value, item.file].find((k) => k !== undefined && Object.hasOwn(just, k));
  if (key !== undefined) {
    item.justified = true;
    item.reason = String(just[key]);
  } else item.justified = false;
  return item;
};

const num = (x) => Number(x);
const toMs = (n, unit) => Math.round((unit === "s" ? num(n) * 1000 : num(n)) * 1000) / 1000;
const toPx = (n, unit) => (unit === "rem" ? num(n) * 16 : num(n));
const normBezier = (s) => s.toLowerCase().replace(/[\s_]+/g, "");

const SPACING_PROP = String.raw`(?:padding|margin|gap|row-gap|column-gap|rowGap|columnGap)(?:-?(?:Top|Right|Bottom|Left|top|right|bottom|left|block|inline)(?:-?(?:start|end|Start|End))?)?`;
const CSS_SPACING = new RegExp(String.raw`(?<![\w-])${SPACING_PROP}\s*:\s*([^;}\n]*)`, "g");
const TW_SPACING =
  /(?<![\w-])(?:[\w-]+:)*-?(?:p[xytrblse]?|m[xytrblse]?|gap(?:-[xy])?|space-[xy])-\[(\d*\.?\d+)(px|rem)\]/g;
const JS_BARE_SPACING = new RegExp(String.raw`(?<![\w-])${SPACING_PROP}\s*:\s*(\d*\.?\d+)\s*[,}]`, "g");
const LEN = /(?<![\w.#-])-?(\d*\.?\d+)(px|rem)\b/g;
const DUR = /(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g;
const CSS_MOTION_DECL = /(?<![\w-])(?:transition|animation)(?:-(?:duration|delay))?\s*:\s*([^;}\n]*)/g;
const TW_DURATION = /(?<![\w-])(?:duration|delay)-\[(\d*\.?\d+)(ms|s)\]/g;
const JS_DURATION = /(?<![\w-])duration\s*:\s*(\d*\.?\d+)\s*[,}\n]/g;
const BEZIER = /cubic-bezier\(([^)]*)\)/gi;

const ANIMATED = [
  /(?<![\w-])(?:animation|transition)(?:-[a-z-]+)?\s*:/,
  /@keyframes\b/,
  /\bmotion\.[A-Za-z]/,
  /\banimate\s*=/,
  /\btransition\s*=/,
  /\bgsap\./,
  /\bAnimated\./,
  /\b(?:useSharedValue|withTiming)\b/,
];
const REDUCED =
  /prefers-reduced-motion|motion-reduce:|motion-safe:|useReducedMotion|isReduceMotionEnabled|reduceMotion/;

function scanSpacing(text, scale) {
  const hits = [];
  const off = (px) => px !== 0 && !scale.has(px);
  for (const m of text.matchAll(CSS_SPACING)) {
    for (const l of m[1].matchAll(LEN)) if (off(toPx(l[1], l[2]))) hits.push({ value: l[1] + l[2], index: m.index });
  }
  for (const m of text.matchAll(TW_SPACING))
    if (off(toPx(m[1], m[2]))) hits.push({ value: m[1] + m[2], index: m.index });
  for (const m of text.matchAll(JS_BARE_SPACING)) if (off(num(m[1]))) hits.push({ value: m[1] + "px", index: m.index });
  return hits;
}

function scanMotion(text, mo) {
  const hits = [];
  const dur = (n, u, index, label) => {
    const ms = toMs(n, u);
    if (ms !== 0 && !mo.durations.has(ms)) hits.push({ value: label, index });
  };
  for (const m of text.matchAll(CSS_MOTION_DECL))
    for (const d of m[1].matchAll(DUR)) dur(d[1], d[2], m.index, d[1] + d[2]);
  for (const m of text.matchAll(TW_DURATION)) dur(m[1], m[2], m.index, m[1] + m[2]);
  for (const m of text.matchAll(JS_DURATION)) {
    const n = num(m[1]);
    dur(m[1], n < 20 ? "s" : "ms", m.index, m[1] + (n < 20 ? "s" : "ms"));
  }
  for (const m of text.matchAll(BEZIER)) {
    const v = normBezier(m[0]);
    if (!mo.easings.has(v)) hits.push({ value: v, index: m.index });
  }
  return hits;
}

// Spacing and Motion scales from each row's `value` cell (tables read by header, ARCH-VERIFY-25).
function scales(md) {
  const spacing = new Set();
  for (const r of tableOf(md, "Spacing")) for (const l of (r.value ?? "").matchAll(LEN)) spacing.add(toPx(l[1], l[2]));
  const durations = new Set(),
    easings = new Set();
  for (const r of tableOf(md, "Motion")) {
    const v = r.value ?? "";
    for (const d of v.matchAll(DUR)) durations.add(toMs(d[1], d[2]));
    for (const b of v.matchAll(BEZIER)) easings.add(normBezier(b[0]));
  }
  return { spacing, motion: { durations, easings } };
}

const propSet = (c) => new Set((c.props || []).map((p) => p.name));
// Prop names from a Components-table `props` cell ("title, cta?"); no cell means no props known.
const rowProps = (cell) =>
  String(cell ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\?$/, ""))
    .filter(Boolean);
// Generic wrapper props say nothing about duplication; need ≥2 meaningful props.
const GENERIC = new Set(["children", "className"]);
const meaningful = (names) => new Set([...names].filter((n) => !GENERIC.has(n)));
// The one near-duplicate rule (ARCH-VERIFY-30): the same name at a different path, or both with
// ≥2 meaningful props and shared ÷ the larger set ≥ 0.8. `a` and `b` are {name, path, props: Set}.
const nearDuplicate = (a, b) => {
  if (a.path === b.path) return false;
  if (a.name === b.name) return true;
  if (a.props.size < 2 || b.props.size < 2) return false;
  return [...a.props].filter((n) => b.props.has(n)).length / Math.max(a.props.size, b.props.size) >= 0.8;
};

const SCAN_EXT = /\.(js|jsx|ts|tsx|mjs|cjs|css|scss|sass|less|vue|svelte|html)$/i;
const isDesignDoc = (p) => /(^|\/)docs\/design\//.test(p);

const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

const ratio = (conforming, items) => {
  const justified = items.filter((x) => x.justified).length;
  const unjustified = items.length - justified;
  return { conforming, justified, unjustified, total: conforming + justified + unjustified };
};

// Comments and string contents blanked (same length, newlines kept), so a sink named in prose or
// in a literal is not reported. It is a heuristic that errs towards reporting:
// - in .vue/.svelte/.html only <script> and <style> bodies are code; the rest is markup, where
//   only a closed `<!-- -->` is blanked (attribute values can hold code, `//` and `/*` are text);
// - a block comment that never closes blanks nothing;
// - template text is blanked only within one line (backtick to the next backtick or `${` on that
//   line) and no template state crosses a line, so a stray backtick never changes how a later
//   line is read; the later lines of a multi-line template literal are therefore read as code;
// - a quote opens a string only where a value can start and when it closes on the same line;
//   `/*` opens a comment only when it does not follow a word character or `*` (a glob in text);
//   `${…}` stays code;
// - in .jsx/.tsx/.js a quoted span or template chunk that holds markup (`<tag`, `</`, `/>`) is never blanked: in
//   JSX text a quote or backtick is prose, and what sits between two of them can be a real sink.
const MARKUP = /<\/?[A-Za-z]|\/>/;
const VALUE_KEYWORDS = new Set(
  "return case typeof in of else throw new void delete await yield import from export default extends as instanceof do".split(
    " ",
  ),
);
function maskCode(text, path) {
  const out = text.split("");
  const n = text.length;
  const blank = (from, to) => {
    for (let k = from; k < to; k++) if (out[k] !== "\n") out[k] = " ";
    return to;
  };
  const blocks = [];
  const markupFile = /\.(vue|svelte|html)$/i.test(path);
  // Only a file that can hold JSX has prose between tags, so only there does markup in a span keep it.
  const jsx = /\.(jsx|tsx|js)$/i.test(path);
  const holdsMarkup = (from, to) => jsx && MARKUP.test(text.slice(from, to));
  if (markupFile)
    for (const m of text.matchAll(/<(script|style)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)) {
      const start = m.index + m[0].indexOf(">") + 1;
      blocks.push([start, start + m[2].length]);
    }
  const isCode = (i) => !markupFile || blocks.some(([s, e]) => i >= s && i < e);
  // Blank from i to just past `close`; when it never closes, blank nothing and step over the opener.
  const span = (i, close, opener) => {
    const e = text.indexOf(close, i + opener);
    return e < 0 ? i + opener : blank(i, e + close.length);
  };
  // A quote starts a string only where a value can start: at the start of a line, or after an
  // operator, an opening bracket, a comma or a keyword. After a word, `)`, `>` or `}` it is text
  // (the apostrophe of `It's` in JSX), so it masks nothing.
  const operand = (i) => {
    let j = i - 1;
    while (j >= 0 && (text[j] === " " || text[j] === "\t")) j--;
    if (j < 0 || text[j] === "\n") return true;
    if ("=(,:[{?+-*/%!&|<~^;".includes(text[j])) return true;
    if (!/\w/.test(text[j])) return false;
    let s = j;
    while (s > 0 && /[\w$]/.test(text[s - 1])) s--;
    return VALUE_KEYWORDS.has(text.slice(s, j + 1));
  };
  // Blank a template chunk unless it holds markup; either way the scan resumes at `to`.
  const quiet = (from, to) => (holdsMarkup(from, to) ? to : blank(from, to));
  const open = []; // brace depth at each unclosed `${`
  let depth = 0;
  // From just after a backtick or a `}` closing `${`: blank the literal text up to the next `${` or backtick.
  const template = (start) => {
    for (let j = start; j < n && text[j] !== "\n"; j++) {
      if (text[j] === "\\" && text[j + 1] !== "\n") j++;
      else if (text[j] === "`") return quiet(start, j) + 1;
      else if (text[j] === "$" && text[j + 1] === "{") {
        open.push(depth++);
        return quiet(start, j) + 2;
      }
    }
    return start;
  };
  for (let i = 0; i < n;) {
    const c = text[i];
    if (!isCode(i)) i = c === "<" && text.startsWith("<!--", i) ? span(i, "-->", 4) : i + 1;
    else if (c === "/" && text[i + 1] === "/" && text[i - 1] !== ":") {
      const e = text.indexOf("\n", i);
      i = blank(i, e < 0 ? n : e);
    } else if (c === "/" && text[i + 1] === "*" && !/[\w*]/.test(text[i - 1] ?? "")) i = span(i, "*/", 2);
    else if ((c === '"' || c === "'") && operand(i)) {
      let j = i + 1;
      while (j < n && text[j] !== c && text[j] !== "\n") j += text[j] === "\\" ? 2 : 1;
      i = text[j] === c && !holdsMarkup(i + 1, j) ? blank(i + 1, j) + 1 : i + 1;
    } else if (c === "`") i = template(i + 1);
    else if (c === "}" && open.length && open[open.length - 1] === depth - 1) {
      depth = open.pop();
      i = template(i + 1);
    } else {
      if (c === "{") depth++;
      else if (c === "}") depth--;
      else if (c === "\n") {
        // no template state crosses a line: an earlier line never changes how a later one is read
        open.length = 0;
        depth = 0;
      }
      i++;
    }
  }
  return out.join("");
}

// Raw-HTML sinks and dynamic-render sites, listed for human review only (ARCH-VERIFY-30 e, f).
const ASSIGN = String.raw`\s*(?:\+|\?\?|\|\||&&)?=(?!=)`;
const HTML_SINKS = [
  [/\bdangerouslySetInnerHTML\b/g, "dangerouslySetInnerHTML"],
  [/(?<![\w-])v-html(?![\w-])/g, "v-html"],
  [/\{@html\b/g, "{@html"],
  [new RegExp(String.raw`\.innerHTML${ASSIGN}`, "g"), ".innerHTML ="],
  [new RegExp(String.raw`\.outerHTML${ASSIGN}`, "g"), ".outerHTML ="],
  [/\binsertAdjacentHTML\s*\(/g, "insertAdjacentHTML("],
];
const DYNAMIC_RENDER = [
  [/<component\b(?:[^>"']|"[^"]*"|'[^']*')*?(?<![\w-])(:is|v-bind:is)(?=\s*=|\s|\/?>)/gi, (m) => `<component ${m[1]}`],
  [/<svelte:component\b/g, "<svelte:component"],
  [/\bresolveDynamicComponent\s*\(/g, "resolveDynamicComponent("],
  // import(…) is dynamic unless its argument is one string literal (masked: an empty pair of quotes)
  [/(?<![\w.$@])import\s*\((?!\s*(["'`]) *\1\s*[,)])/g, "import("],
];
function reviewSites(masked, patterns) {
  const hits = [];
  for (const [re, value] of patterns)
    for (const m of masked.matchAll(re))
      hits.push({ value: typeof value === "string" ? value : value(m), index: m.index });
  return hits.sort((a, b) => a.index - b.index);
}

const ROUTE_FILES = /^(page|layout|template|loading|error|not-found|route|default|_layout|_app|_document|index)\./;

// The first identifier an index file declares and exports; re-exports (`export … from`) name nothing.
// A whole PascalCase identifier: it has a lowercase letter and does not run on into `_` or `$`,
// so `CARD_SIZES` and `VARIANTS` are not component names.
const PASCAL = String.raw`(?=[A-Za-z0-9]*[a-z])[A-Z][A-Za-z0-9]*(?![\w$])`;
// An exported function or class with a capitalised name, a constant with a PascalCase name, or an
// all-capitals constant whose value is a function or a component wrapper. So `FAQ()` and
// `FAQ = () => …` are components and the constants `SIZES = [1, 2]` and `API = 3` are not.
// A parenthesised value is a function only when `=>` follows it, so `SIZES = (a ? 1 : 2)` is not.
const FUNCTION_VALUE = String.raw`(?:async\s*)?(?:\((?:[^()]|\([^()]*\))*\)\s*(?::[^=\n]+?)?\s*=>|[A-Za-z_$][\w$]*\s*=>|function\b|(?:React\.)?(?:memo|forwardRef|lazy)\s*\()`;
const EXPORTED_COMPONENT = new RegExp(
  String.raw`export\s+(?:default\s+)?(?:(?:async\s+)?(?:function|class)\s+([A-Z][A-Za-z0-9]*)(?![\w$])|const\s+(${PASCAL})|const\s+([A-Z][A-Z0-9]*)(?![\w$])\s*(?::[^=\n]+)?=\s*${FUNCTION_VALUE})`,
  "g",
);
const EXPORTED_NAME = [
  new RegExp(String.raw`export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+(${PASCAL})`, "g"),
  new RegExp(String.raw`export\s+default\s+(${PASCAL})\s*;?\s*$`, "gm"),
  new RegExp(String.raw`export\s*\{\s*(${PASCAL})[^}]*\}(?!\s*from\b)`, "g"),
];
function indexName(p, content) {
  let first = null;
  for (const re of EXPORTED_NAME) for (const m of content.matchAll(re)) if (!first || m.index < first.index) first = m;
  if (first) return first[1];
  const dir = basename(dirname(p));
  return dir && dir !== "." ? dir : "index";
}

const plainName = (s) => s.toLowerCase().replace(/[-_.]/g, "");
// A component file is named by the component it exports when the two differ only by case or
// separators (`ui/button.tsx` exports `Button`, `pricing-card.tsx` exports `PricingCard`), so a
// move, a clone and a justification are all judged by the inventoried name. With no such export
// the file keeps its stem.
function stemName(stem, content) {
  const names = [];
  for (const re of EXPORTED_NAME) for (const m of content.matchAll(re)) names.push(m[1]);
  for (const m of content.matchAll(EXPORTED_COMPONENT)) names.push(m[1] ?? m[2] ?? m[3]);
  const alike = names.filter((n) => plainName(n) === plainName(stem));
  if (alike.includes(stem)) return stem;
  return alike.find((n) => /[a-z]/.test(n)) ?? alike[0] ?? stem;
}

// `exists(path)` says whether a Components-table path is still on disk (the CLI passes the real
// check). Without it, --all reads existence from the scanned files and diff mode assumes every
// inventoried path exists, so a same-name file is reported, never silently taken for a move.
// `context` files are read by the inventory only (a package.json that makes the app a Nuxt app);
// they are never scanned, so they add no finding.
export function checkReuse({
  designMd,
  files,
  justifications = {},
  all = false,
  inventory = null,
  exists = null,
  context = [],
}) {
  if (formatOf(designMd) !== 2) throw new Error("DESIGN.md is not format 2; rerun design-system init");
  const tokFiles = tokenFilesOf(designMd);
  const scale = scales(designMd);
  const components = tableOf(designMd, "Components");
  const compPaths = new Set(components.map((r) => r.path));
  const layoutPaths = new Set(tableOf(designMd, "Layouts").map((r) => r.path));
  const pkgs = new Map(tableOf(designMd, "Packages").map((r) => [r.package ?? r.name, r.capability || ""]));

  const res = {
    schema: 4,
    new_components: [],
    new_layouts: [],
    raw_colours: [],
    raw_spacing: [],
    raw_motion: [],
    missing_reduced_motion: [],
    new_packages: [],
    unjustified: 0,
    // Review lists: never justified, never counted, never part of the exit code.
    html_sinks: [],
    dynamic_render: [],
  };
  if (all) {
    res.stale_inventory = [];
    res.near_duplicates = [];
  }
  const seenComp = new Set();
  const byPath = new Map(files.map((f) => [f.path.replace(/\\/g, "/"), f.content]));
  const onDisk = exists ?? (all ? (q) => byPath.has(q) : () => true);
  // New unless this file is the inventoried one; a name inventoried at another path is a clone
  // while that path still exists and a move once it is gone (ARCH-VERIFY-30 a).
  const isNew = (name, p) => {
    const rows = components.filter((r) => r.name === name);
    if (!rows.length) return true;
    if (rows.some((r) => r.path === p)) return false;
    return rows.some((r) => r.path && onDisk(r.path));
  };
  const addComponent = (name, p, line) => {
    const id = name + "\0" + p;
    if (seenComp.has(id) || !isNew(name, p)) return;
    seenComp.add(id);
    res.new_components.push(justify({ name, file: p, line }, justifications));
  };
  const tokenTexts = all ? tokenFilePaths(tokFiles, [...byPath.keys()]).map((p) => byPath.get(p)) : [];
  const tctx = { tokens: all ? bindTokens(designMd) : [], spacingPx: spacingBaseOf(tokenTexts) };
  const varCat = new Map(tctx.tokens.map((t) => [t.variable, t.category]));
  // A Component tokens variable aliasing a token counts in that token's category (ARCH-PLUGIN-35).
  const catByName = new Map(tctx.tokens.map((t) => [t.name, t.category]));
  for (const r of all ? componentTokensOf(designMd) : []) {
    const v = (r.variable ?? "").trim();
    const cat = catByName.get((r.semantic ?? "").trim());
    if (v && cat && !varCat.has(v)) varCat.set(v, cat);
  }
  const conforming = { colours: new Set(), spacing: new Set(), motion: new Set() };
  const offClasses = [];
  const offSeen = new Set();
  let animatedConforming = 0;

  // The scanned code as buildInventory reads it (props, variants); built once, only when needed.
  let inventoried = null;
  const current = () => {
    if (inventoried) return inventoried;
    const code = [...files, ...context]
      .filter(
        // package.json lets buildInventory spot Nuxt apps and give .vue files their Nuxt names
        (f) =>
          (/\.([jt]sx?|vue)$/.test(f.path) || /(^|[\\/])package\.json$/.test(f.path)) &&
          !isTokenFile(tokFiles, f.path) &&
          !isDesignDoc(f.path.replace(/\\/g, "/")),
      )
      .map((f) => ({ path: f.path.replace(/\\/g, "/"), content: f.content }));
    return (inventoried = buildInventory(code, { designMd }).components);
  };
  // A file's own inventory entry, the one source for its component name and props: the same
  // name; else the same name ignoring case and separators (`pricing-card.tsx` is `PricingCard`),
  // where one with a lowercase letter is the component (`Plan`) and not a constant beside it
  // (`PLAN`); else in a .vue file a path-prefixed name (Nuxt: `pricing/Card.vue` is
  // `PricingCard`). Never another component of the same file.
  const ownEntry = (name, file) => {
    const found = current().filter((c) => c.path === file);
    const alike = found.filter((c) => plainName(c.name) === plainName(name));
    return (
      found.find((c) => c.name === name) ??
      alike.find((c) => /[a-z]/.test(c.name)) ??
      alike[0] ??
      (/\.vue$/i.test(file) ? found.find((c) => plainName(c.name).endsWith(plainName(name))) : undefined)
    );
  };

  for (const f of files) {
    const p = f.path.replace(/\\/g, "/");
    const base = basename(p);
    const stem = base.replace(/\.[^.]+$/, "");
    if (/(^|\/)package\.json$/.test(p)) {
      let json;
      try {
        json = JSON.parse(f.content);
      } catch (e) {
        throw new Error(`bad JSON in ${p}: ${e.message}`);
      }
      for (const sect of ["dependencies", "devDependencies"]) {
        for (const name of Object.keys(json[sect] || {})) {
          if (pkgs.has(name) || res.new_packages.some((x) => x.name === name)) continue;
          const line = lineOf(f.content, f.content.indexOf(`"${name}"`));
          const item = { name, file: p, line };
          const cap = capOf(name);
          if (cap) {
            const dup = [...pkgs.keys()].find((k) => k !== name && capOf(k) === cap);
            if (dup) item.duplicates = dup;
          }
          res.new_packages.push(justify(item, justifications));
        }
      }
      continue;
    }
    if (/(^|\/)DESIGN\.md$/.test(p) || /\.json$/.test(p)) continue;

    if (isDesignDoc(p)) continue;
    const isLayout =
      /^(layout|_layout)\.[^.]+$/.test(base) || /Layout\.[^.]+$/.test(base) || /(^|\/)layouts\/.+\.vue$/.test(p);
    if (isLayout) {
      if (!layoutPaths.has(p)) res.new_layouts.push(justify({ name: p, file: p, line: 1 }, justifications));
    } else if (/(^|\/)components\//.test(p) && /\.[jt]sx?$|\.vue$|\.svelte$/.test(base)) {
      // Named as the inventory names it; a file the inventory has no entry for is named by a
      // matching export, else by its stem.
      if (!compPaths.has(p)) {
        const name =
          stem === "index" ? indexName(p, f.content) : (ownEntry(stem, p)?.name ?? stemName(stem, f.content));
        addComponent(name, p, 1);
      }
    } else if (/\.[jt]sx$/.test(base) && !ROUTE_FILES.test(base)) {
      for (const m of f.content.matchAll(EXPORTED_COMPONENT))
        addComponent(m[1] ?? m[2] ?? m[3], p, lineOf(f.content, m.index));
    }

    if (!SCAN_EXT.test(p)) continue;
    // The review lists are report-only, so a declared token file is scanned for them too.
    const masked = maskCode(f.content, p);
    for (const [list, patterns] of [
      [res.html_sinks, HTML_SINKS],
      [res.dynamic_render, DYNAMIC_RENDER],
    ])
      for (const h of reviewSites(masked, patterns))
        list.push({ value: h.value, file: p, line: lineOf(f.content, h.index) });
    if (isTokenFile(tokFiles, p)) continue;
    const seen = new Set();
    const report = (list, hits, key) => {
      for (const h of hits) {
        const id = key + "|" + h.value;
        if (seen.has(id)) continue;
        seen.add(id);
        list.push(justify({ value: h.value, file: p, line: lineOf(f.content, h.index) }, justifications));
      }
    };
    report(res.raw_colours, colours(f.content), "c");
    report(res.raw_spacing, scanSpacing(f.content, scale.spacing), "s");
    report(res.raw_motion, scanMotion(f.content, scale.motion), "m");
    if (ANIMATED.some((re) => re.test(f.content)) && !REDUCED.test(f.content)) {
      const idx = Math.min(...ANIMATED.map((re) => re.exec(f.content)?.index ?? Infinity));
      res.missing_reduced_motion.push(justify({ name: p, file: p, line: lineOf(f.content, idx) }, justifications));
    } else if (ANIMATED.some((re) => re.test(f.content))) animatedConforming++;
    if (all) {
      for (const v of tokenRefsIn(f.content, tctx)) {
        const cat = varCat.get(v);
        if (conforming[cat]) conforming[cat].add(p + "\0" + v);
      }
      if (tctx.tokens.length)
        for (const { cls, index } of classesIn(f.content)) {
          if (offSeen.has(cls)) continue;
          const r = resolveClass(cls, tctx);
          if (r.kind !== "unknown" && r.kind !== "ambiguous") continue;
          offSeen.add(cls);
          offClasses.push({ class: cls, reason: r.kind, file: p, line: lineOf(f.content, index) });
        }
    }
  }
  // Each new component names the Components-table rows it duplicates; a row without a `props`
  // cell can only match by name (ARCH-VERIFY-30 d).
  const rows = components.map((r) => ({ name: r.name, path: r.path, props: meaningful(rowProps(r.props)) }));
  for (const item of res.new_components) {
    // With no entry of its own it matches by name only, never by another component's props.
    const own = ownEntry(item.name, item.file);
    const self = { name: item.name, path: item.file, props: meaningful(own ? propSet(own) : []) };
    const dups = [...new Set(rows.filter((r) => nearDuplicate(self, r)).map((r) => r.name))].sort(cmpStr);
    if (dups.length) item.duplicates = dups;
  }
  if (all) {
    const paths = new Set(files.map((f) => f.path.replace(/\\/g, "/")));
    const inv = inventory?.components || [];
    for (const group of [inv, inventory?.layouts || [], inventory?.schemas || []]) {
      for (const e of group)
        if (e.path && !paths.has(e.path))
          res.stale_inventory.push(justify({ name: e.name, file: e.path, line: 1 }, justifications));
    }
    ratiosOf(res, { cur: current(), designMd, justifications, conforming, animatedConforming, offClasses });
    const cur = current().map((c) => ({ name: c.name, path: c.path, props: meaningful(propSet(c)) }));
    for (const c of cur) {
      const dups = cur.filter((o) => nearDuplicate(c, o));
      if (dups.length)
        res.near_duplicates.push(
          justify(
            { name: c.name, file: c.path, line: 1, duplicates: [...new Set(dups.map((d) => d.name))] },
            justifications,
          ),
        );
    }
  }
  for (const k of [
    "component_token_literals",
    "new_components",
    "new_layouts",
    "raw_colours",
    "raw_spacing",
    "raw_motion",
    "missing_reduced_motion",
    "new_packages",
    "stale_inventory",
    "near_duplicates",
  ])
    res.unjustified += (res[k] || []).filter((x) => !x.justified).length;
  return res;
}

// --all only: ratios, component_token_literals and the advisory lists (ARCH-VERIFY-30).
function ratiosOf(res, { cur, designMd, justifications, conforming, animatedConforming, offClasses }) {
  const t = tokensOf(designMd);
  const known = new Set([...t.semantic, ...t.typeScale, ...t.spacing, ...t.motion].map((r) => r.name).filter(Boolean));
  const block = componentTokensOf(designMd);
  res.component_token_literals = [];
  for (const r of block) {
    if (!r.component || known.has(r.semantic)) continue;
    res.component_token_literals.push(
      justify({ name: `${r.component}.${r.variable}`, value: r.semantic, component: r.component }, justifications),
    );
  }
  const litBy = (name) => res.component_token_literals.filter((x) => x.component === name);
  const ct = { conforming: 0, items: [] };
  for (const c of cur) {
    if (!Object.keys(c.variants || {}).length) continue;
    const rows = block.filter((r) => r.component === c.name);
    const lits = litBy(c.name);
    if (rows.length && !lits.length) ct.conforming++;
    else {
      // keyed by name only: a file-path justification is for missing_reduced_motion (ARCH-VERIFY-30)
      const item = { ...justify({ name: c.name }, justifications), file: c.path, line: 1 };
      if (!item.justified && lits.length && lits.every((l) => l.justified)) item.justified = true;
      ct.items.push(item);
    }
  }
  const byProp = new Map();
  for (const c of cur)
    for (const [prop, vals] of Object.entries(c.variants || {})) {
      if (!byProp.has(prop)) byProp.set(prop, []);
      byProp.get(prop).push({ c, joined: [...vals].sort(cmpStr).join(",") });
    }
  const api = { conforming: 0, items: [] };
  const synonyms = new Map();
  for (const [prop, list] of [...byProp].sort((a, b) => cmpStr(a[0], b[0]))) {
    const synKey = (e) => e.joined;
    for (const e of list) {
      if (e.joined.split(",").length < 2) continue;
      const g = synonyms.get(synKey(e)) ?? new Map();
      if (!g.has(prop)) g.set(prop, new Set());
      g.get(prop).add(e.c.name);
      synonyms.set(synKey(e), g);
    }
    if (list.length < 2) continue;
    const freq = new Map();
    for (const e of list) freq.set(e.joined, (freq.get(e.joined) ?? 0) + 1);
    const best = [...freq].sort((a, b) => b[1] - a[1] || cmpStr(a[0], b[0]))[0][0];
    for (const e of list) {
      if (e.joined === best) api.conforming++;
      else
        api.items.push({
          ...justify({ name: `${e.c.name}.${prop}` }, justifications),
          file: e.c.path,
          line: 1,
          values: e.joined.split(","),
          expected: best.split(","),
        });
    }
  }
  const mkRatio = (cat, raw) => ratio(conforming[cat].size, raw);
  const rm = res.missing_reduced_motion;
  res.ratios = {
    colours: mkRatio("colours", res.raw_colours),
    spacing: mkRatio("spacing", res.raw_spacing),
    motion: mkRatio("motion", res.raw_motion),
    reduced_motion: ratio(animatedConforming, rm),
    component_tokens: ratio(ct.conforming, ct.items),
    component_api: ratio(api.conforming, api.items),
  };
  res.off_token_classes = offClasses;
  res.prop_synonyms = [...synonyms]
    .filter(([, g]) => g.size >= 2)
    .map(([joined, g]) => ({
      props: [...g.keys()].sort(cmpStr),
      values: joined.split(","),
      components: [...new Set([...g.values()].flatMap((s) => [...s]))].sort(cmpStr),
    }))
    .sort((a, b) => cmpStr(a.values.join(","), b.values.join(",")));
}

function parseArgs(argv) {
  const a = {};
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i] === "--all") {
      a.all = true;
      i--;
      continue;
    }
    if (!argv[i].startsWith("--") || argv[i + 1] === undefined) throw new Error(`bad argument ${argv[i]}`);
    a[argv[i].slice(2)] = argv[i + 1];
  }
  return a;
}

function main() {
  const a = parseArgs(process.argv.slice(2));
  if (!a.project || !a.run)
    throw new Error("usage: reuse-check.mjs --project <dir> --run <runDir> [--files a,b | --all] [--base <ref>]");
  const designPath = [a.design, join(a.project, "docs/design/DESIGN.md"), join(a.project, "DESIGN.md")].find(
    (p) => p && existsSync(p),
  );
  if (!designPath) throw new Error("DESIGN.md not found");
  const designMd = readFileSync(designPath, "utf8");
  if (formatOf(designMd) !== 2) throw new Error(`${designPath} is not format 2; rerun design-system init`);
  // A relative --run is relative to --project, as design-doc's --reuse is (ARCH-PLUGIN-36);
  // the default justifications.json is read from the same folder reuse.json is written to.
  const runDir = resolve(a.project, a.run);
  const jPath = a.justifications || join(runDir, "justifications.json");
  let justifications = {};
  if (existsSync(jPath)) {
    try {
      justifications = JSON.parse(readFileSync(jPath, "utf8"));
    } catch (e) {
      throw new Error(`bad JSON in ${jPath}: ${e.message}`);
    }
  } else if (a.justifications) throw new Error(`cannot read ${jPath}`);
  // New files are usually untracked until committed, so the diff alone would miss them.
  const gitList = (args) => execFileSync("git", args, { cwd: a.project, encoding: "utf8" }).split("\n").filter(Boolean);
  const names = a.all
    ? listProjectFiles(a.project)
    : a.files
      ? a.files
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [
          ...new Set([
            ...gitList(["diff", "--name-only", "--relative", "--diff-filter=d", a.base || "HEAD"]),
            ...gitList(["ls-files", "--others", "--exclude-standard"]),
          ]),
        ];
  const SKIP =
    /(^|\/)(\.artist|node_modules|\.git|\.worktrees)\/|\.(png|jpe?g|webp|gif|ico|avif|woff2?|ttf|otf|mp4|webm|pdf|zip)$/i;
  const files = names
    .filter((n) => !SKIP.test(n.replace(/\\/g, "/")))
    .map((n) => {
      try {
        return { path: n, content: readFileSync(join(a.project, n), "utf8") };
      } catch (e) {
        throw new Error(`cannot read ${n}: ${e.message}`);
      }
    });
  let inventory = null;
  const invPath = join(a.project, "docs/design/inventory.json");
  if (a.all && existsSync(invPath)) {
    try {
      inventory = JSON.parse(readFileSync(invPath, "utf8"));
    } catch (e) {
      throw new Error(`bad JSON in ${invPath}: ${e.message}`);
    }
  }
  const exists = (p) => existsSync(join(a.project, p));
  // A diff rarely holds package.json, yet it is what makes a .vue file a Nuxt component. The
  // package.json files above each scanned .vue file are passed as context, unscanned.
  const scanned = new Set(files.map((f) => f.path.replace(/\\/g, "/")));
  const pkgPaths = new Set();
  for (const q of scanned) {
    if (!/\.vue$/i.test(q)) continue;
    for (let dir = dirname(q); ; dir = dirname(dir)) {
      pkgPaths.add(dir === "." ? "package.json" : `${dir}/package.json`);
      if (dir === "." || dir === "/" || dir === dirname(dir)) break;
    }
  }
  const context = [];
  for (const q of pkgPaths) {
    if (scanned.has(q) || !existsSync(join(a.project, q))) continue;
    try {
      context.push({ path: q, content: readFileSync(join(a.project, q), "utf8") });
    } catch {
      // unreadable context changes no finding: the component keeps its plain-Vue name
    }
  }
  const result = checkReuse({ designMd, files, justifications, all: !!a.all, inventory, exists, context });
  mkdirSync(runDir, { recursive: true });
  writeFileSync(join(runDir, "reuse.json"), JSON.stringify(result, null, 2) + "\n");
  return result.unjustified ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = main();
  } catch (e) {
    console.error(`reuse-check: ${e.message}`);
    process.exitCode = 2;
  }
}

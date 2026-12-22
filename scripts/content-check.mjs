// 월 1회 내용 점검 도구 — `npm run content:check`
// 전 레슨(content/lessons/**/*.json)을 읽어 다음을 표로 만들고 docs/CONTENT_REVIEW.md의 표시 사이에 써요.
//   1) 'TODO(확인 필요)'가 남은 자리(레슨·필드 경로·앞뒤 글)
//   2) 오래된 updates(마지막 기록이 없거나 기준 일수보다 오래됨)
//   1-1) 레슨 밖 파일(content/providers.json·content/glossary.json)의 'TODO(확인 필요)' 자리 — 없으면 건너뜀, JSON이 깨지면 실패
//   3) 레슨별 피드백 수 — DATABASE_URL이 있을 때만 DB에서 셈(없거나 연결 실패면 건너뜀)
// 레슨을 하나도 못 찾으면(폴더 없음·.json 없음) 결과 파일을 쓰기 전에 실패(종료 코드 1)해요.
// 결과 문서의 표시가 한쪽만 있거나 중복·역순이면 쓰기 전에 실패(종료 코드 1)해요(자동 복구 없음).
// DB는 읽기만(SELECT) 하고, 연결 문자열·오류 내용(주소가 들어 있을 수 있음)은 출력하지 않아요.
//
// 옵션(테스트·수동 실행용):
//   --root <폴더>        레슨을 읽을 저장소 루트(기본: 이 파일의 상위 폴더)
//   --out <파일>         결과를 쓸 파일(기본: <root>/docs/CONTENT_REVIEW.md)
//   --today YYYY-MM-DD   기준 날짜(기본: 오늘, 한국 날짜)
//   --stale-days <일>    이보다 오래된 마지막 updates를 '오래됨'으로(기본 90)
//   --no-db              DATABASE_URL이 있어도 피드백 수를 건너뜀
//   값을 받는 옵션에 값이 없거나 비었거나 -로 시작하면 아무것도 하지 않고 실패(종료 코드 1)해요.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TOKEN = 'TODO(확인 필요)';
export const START = '<!-- content-check:start -->';
export const END = '<!-- content-check:end -->';
export const DEFAULT_STALE_DAYS = 90;

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** 한국 시간 기준 오늘 'YYYY-MM-DD'. */
export function kstToday(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

/** 'YYYY-MM-DD' 모양이고 달력에 실제로 있는 날짜(2026-02-31 같은 날짜는 거부)일 때만 true. */
function isRealDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

function dayNumber(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

/** 레슨 id 정렬('1-2' < '1-10' < '2-1'). */
function compareId(a, b) {
  const [am, an] = a.split('-').map(Number);
  const [bm, bn] = b.split('-').map(Number);
  return am - bm || an - bn || a.localeCompare(b);
}

/** <root>/content/lessons/<모듈>/*.json을 모두 읽어 id순으로 돌려줘요. */
export function loadLessons(root) {
  const dir = path.join(root, 'content', 'lessons');
  const lessons = [];
  if (!fs.existsSync(dir)) return lessons;
  for (const mod of fs.readdirSync(dir).sort()) {
    const modDir = path.join(dir, mod);
    if (!fs.statSync(modDir).isDirectory()) continue;
    for (const file of fs.readdirSync(modDir).sort()) {
      if (!file.endsWith('.json')) continue;
      const rel = path.posix.join('content/lessons', mod, file);
      const data = JSON.parse(fs.readFileSync(path.join(modDir, file), 'utf8'));
      lessons.push({ file: rel, data });
    }
  }
  return lessons.sort((a, b) => compareId(String(a.data.id), String(b.data.id)));
}

/** 값 안의 모든 'TODO(확인 필요)' 자리를 { field, snippet }으로 모아요. field는 'byLevel.beginner.explain[2]' 꼴. */
export function findTodos(value, field = '') {
  const out = [];
  if (typeof value === 'string') {
    let i = value.indexOf(TOKEN);
    while (i >= 0) {
      const from = Math.max(0, i - 30);
      const to = Math.min(value.length, i + TOKEN.length + 30);
      const snippet = (from > 0 ? '…' : '') + value.slice(from, to).replace(/\s+/g, ' ') + (to < value.length ? '…' : '');
      out.push({ field: field || '(값)', snippet });
      i = value.indexOf(TOKEN, i + TOKEN.length);
    }
  } else if (Array.isArray(value)) {
    value.forEach((v, idx) => out.push(...findTodos(v, `${field}[${idx}]`)));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) out.push(...findTodos(v, field ? `${field}.${k}` : k));
  }
  return out;
}

/** 레슨 밖에서 'TODO(확인 필요)'를 훑을 파일(저장소 루트 기준). */
export const EXTRA_FILES = ['content/providers.json', 'content/glossary.json'];

/**
 * 레슨 밖 파일(요금제·용어사전)을 읽어 [{ file, todos }]로 돌려줘요. 없는 파일은 건너뛰어요.
 * JSON이 깨졌으면 그 파일 이름을 담은 오류를 던져요(CLI는 실패 코드로 끝나요).
 */
export function loadExtraContent(root, files = EXTRA_FILES) {
  const out = [];
  for (const rel of files) {
    const p = path.join(root, rel);
    if (!fs.existsSync(p)) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(p, 'utf8'));
    } catch (err) {
      throw new Error(`${rel}: JSON을 읽을 수 없어요 (${err?.name ?? 'Error'})`);
    }
    out.push({ file: rel, todos: findTodos(data) });
  }
  return out;
}

/** 레슨의 마지막 updates 날짜와 지난 일수, 오래됨 여부. */
export function updatesStatus(lesson, today, staleDays) {
  const dates = (Array.isArray(lesson.updates) ? lesson.updates : [])
    .map((u) => (u && isRealDate(u.date) ? u.date : null))
    .filter(Boolean)
    .sort();
  const last = dates.length ? dates[dates.length - 1] : null;
  const days = last ? dayNumber(today) - dayNumber(last) : null;
  return { last, days, stale: last === null || days > staleDays };
}

/** DB에서 레슨별 피드백 수를 읽어요. 없거나 실패하면 { status, counts: null }. */
export async function feedbackCounts({ useDb = true, env = process.env } = {}) {
  if (!useDb) return { status: '건너뜀(--no-db)', counts: null };
  const url = env.DATABASE_URL;
  if (!url || !url.trim()) return { status: '건너뜀(DATABASE_URL 없음)', counts: null };
  let client;
  try {
    const { default: pg } = await import('pg');
    client = new pg.Client({ connectionString: url });
    await client.connect();
    const res = await client.query(
      `SELECT lesson_id, kind, count(*)::int AS n
         FROM feedback WHERE lesson_id IS NOT NULL
        GROUP BY lesson_id, kind`,
    );
    const counts = new Map();
    for (const row of res.rows) {
      const cur = counts.get(row.lesson_id) ?? { total: 0, byKind: {} };
      cur.total += row.n;
      cur.byKind[row.kind] = (cur.byKind[row.kind] ?? 0) + row.n;
      counts.set(row.lesson_id, cur);
    }
    return { status: 'DB에서 읽음', counts };
  } catch (err) {
    // 오류 메시지에는 주소·계정이 들어갈 수 있어 이름만 남겨요.
    return { status: `건너뜀(DB 연결·조회 실패: ${err?.name ?? 'Error'})`, counts: null };
  } finally {
    if (client) await client.end().catch(() => {});
  }
}

const cell = (s) => String(s).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');

/** 점검 결과 마크다운(표시 사이에 들어갈 부분). */
export function buildReport({ lessons, today, staleDays, feedback, extras = [] }) {
  const extraList = Array.isArray(extras) ? extras : [];
  const extraTodos = extraList.reduce((n, x) => n + x.todos.length, 0);
  const rows = lessons.map(({ file, data }) => ({
    id: String(data.id),
    title: String(data.title ?? ''),
    file,
    todos: findTodos(data),
    upd: updatesStatus(data, today, staleDays),
  }));
  const totalTodos = rows.reduce((n, r) => n + r.todos.length, 0);
  const staleCount = rows.filter((r) => r.upd.stale).length;
  const fb = (id) => {
    if (!feedback.counts) return '—';
    const c = feedback.counts.get(id);
    if (!c) return '0';
    const kinds = Object.entries(c.byKind)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, n]) => `${k} ${n}`)
      .join(', ');
    return `${c.total} (${kinds})`;
  };

  const L = [];
  L.push(`_생성: ${today} · \`npm run content:check\` · 이 표시 사이는 도구가 덮어써요(손으로 고치지 않음)_`);
  L.push('');
  L.push('### 요약');
  L.push('');
  L.push('| 항목 | 값 |');
  L.push('| --- | --- |');
  L.push(`| 레슨 수 | ${rows.length} |`);
  L.push(`| ${cell(TOKEN)} 자리 | ${totalTodos} (레슨 ${rows.filter((r) => r.todos.length).length}개) |`);
  if (extraList.length) {
    L.push(`| 레슨 밖 파일의 ${cell(TOKEN)} 자리 | ${extraTodos} (파일 ${extraList.filter((x) => x.todos.length).length}개 / 훑은 파일 ${extraList.length}개) |`);
  }
  L.push(`| 오래된 updates(없음 또는 ${staleDays}일 넘음) | ${staleCount} |`);
  L.push(`| 피드백 수 | ${feedback.status} |`);
  L.push('');
  L.push('### 레슨별 현황');
  L.push('');
  L.push(`| 레슨 | 제목 | 확인 필요 | 마지막 updates | 지난 일수 | 오래됨 | 피드백 |`);
  L.push('| --- | --- | ---: | --- | ---: | --- | --- |');
  for (const r of rows) {
    L.push(
      `| ${cell(r.id)} | ${cell(r.title)} | ${r.todos.length} | ${r.upd.last ?? '없음'} | ${r.upd.days ?? '—'} | ${r.upd.stale ? '예' : ''} | ${fb(r.id)} |`,
    );
  }
  L.push('');
  L.push(`### ${cell(TOKEN)} 목록`);
  L.push('');
  if (totalTodos === 0) {
    L.push(extraList.length ? '레슨에는 남은 항목이 없어요.' : '남은 항목이 없어요.');
  } else {
    for (const r of rows.filter((x) => x.todos.length)) {
      L.push(`<details><summary>${cell(r.id)} ${cell(r.title)} — ${r.todos.length}개 (<code>${r.file}</code>)</summary>`);
      L.push('');
      L.push('| 필드 | 앞뒤 글 |');
      L.push('| --- | --- |');
      for (const t of r.todos) L.push(`| \`${cell(t.field)}\` | ${cell(t.snippet)} |`);
      L.push('');
      L.push('</details>');
      L.push('');
    }
  }
  if (extraTodos > 0) {
    L.push('');
    L.push('레슨 밖 파일:');
    L.push('');
    for (const x of extraList.filter((e) => e.todos.length)) {
      L.push(`<details><summary><code>${x.file}</code> — ${x.todos.length}개</summary>`);
      L.push('');
      L.push('| 필드 | 앞뒤 글 |');
      L.push('| --- | --- |');
      for (const t of x.todos) L.push(`| \`${cell(t.field)}\` | ${cell(t.snippet)} |`);
      L.push('');
      L.push('</details>');
      L.push('');
    }
  }
  return L.join('\n').trimEnd();
}

const DEFAULT_DOC = `# 월 1회 내용 점검

점검 결과는 \`npm run content:check\`가 아래 표시 사이에 써요.

## 점검 결과

${START}
${END}
`;

const START_NAME = 'content-check:start';
const END_NAME = 'content-check:end';

function countOf(doc, needle) {
  let n = 0;
  for (let i = doc.indexOf(needle); i >= 0; i = doc.indexOf(needle, i + needle.length)) n++;
  return n;
}

/**
 * 문서의 표시 위치를 찾아요. 표시가 전혀 없으면 null, 정확히 한 쌍(START가 END보다 앞)이면 { s, e },
 * 그 밖(한쪽만·중복·역순·공백이 바뀐 변형)은 문서 본문 없이 개수만 담아 던져요.
 * 이름('content-check:start'·'content-check:end')은 상수와 따로 세어요.
 */
export function findMarkers(doc) {
  const counts = [countOf(doc, START), countOf(doc, END), countOf(doc, START_NAME), countOf(doc, END_NAME)];
  if (counts.every((n) => n === 0)) return null;
  const [sc, ec, sn, en] = counts;
  const s = doc.indexOf(START);
  const e = doc.indexOf(END);
  if (sc === 1 && ec === 1 && sn === 1 && en === 1 && s < e) return { s, e };
  const order = sc === 1 && ec === 1 && s > e ? ' · 순서가 뒤집혔어요' : '';
  throw new Error(
    `content-check 표시가 망가졌어요 (시작 ${sc}개·끝 ${ec}개, 이름만 센 시작 ${sn}개·끝 ${en}개${order}). 문서를 직접 고친 뒤 다시 실행해 주세요`,
  );
}

/**
 * 기존 문서의 표시 사이만 바꿔요. 파일이 없으면 기본 틀을 쓰고, 표시가 전혀 없으면 끝에 붙여요.
 * 표시가 한쪽만 있거나 중복·역순이면 쓰기 전에 실패(종료 코드 1)해요. 자동 복구는 하지 않아요.
 */
export function mergeIntoDoc(existing, report) {
  if (report.includes(START_NAME) || report.includes(END_NAME)) {
    throw new Error('보고서 안에 content-check 표시가 들어 있어요');
  }
  const block = `${START}\n${report}\n${END}`;
  const doc = existing ?? DEFAULT_DOC;
  const found = findMarkers(doc);
  if (found) return doc.slice(0, found.s) + block + doc.slice(found.e + END.length);
  return `${doc.trimEnd()}\n\n## 점검 결과\n\n${block}\n`;
}

/**
 * 옵션 값 검사 — 문자열이고, 공백을 뺀 길이가 1 이상이고, '-'로 시작하지 않을 때만 받은 그대로(다듬지 않고) 돌려줘요.
 * 아니면 던져요. 받은 값은 메시지에 넣지 않아요.
 */
export function requireOptionValue(name, value) {
  if (typeof value !== 'string' || value.trim() === '' || value.startsWith('-')) {
    throw new Error(`${name} 뒤에 값이 필요해요 (-로 시작하는 이름은 앞에 ./를 붙여 주세요)`);
  }
  return value;
}

/** 숫자만으로 된 안전한 정수(선행 0 허용)면 그 수, 아니면 null. */
function parseDays(text) {
  const n = /^\d+$/.test(text) ? Number(text) : NaN;
  return Number.isSafeInteger(n) ? n : null;
}

function parseArgs(argv) {
  const opts = { root: DEFAULT_ROOT, out: null, today: null, staleDays: DEFAULT_STALE_DAYS, useDb: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => requireOptionValue(a, argv[++i]);
    if (a === '--root') opts.root = path.resolve(next());
    else if (a === '--out') opts.out = path.resolve(next());
    else if (a === '--today') opts.today = next();
    else if (a === '--stale-days') opts.staleDays = parseDays(next());
    else if (a === '--no-db') opts.useDb = false;
    else throw new Error(`모르는 옵션: ${a}`);
  }
  if (opts.today !== null && !isRealDate(opts.today)) throw new Error('--today는 달력에 있는 YYYY-MM-DD 날짜여야 해요');
  if (opts.staleDays === null) throw new Error('--stale-days는 0 이상 정수여야 해요');
  return opts;
}

/** 도구 본체. 쓴 파일 경로와 보고서를 돌려줘요. */
export async function run(argv = [], env = process.env) {
  const opts = parseArgs(argv);
  const today = opts.today ?? kstToday();
  const out = opts.out ?? path.join(opts.root, 'docs', 'CONTENT_REVIEW.md');
  const lessons = loadLessons(opts.root);
  if (lessons.length === 0) throw new Error('레슨을 하나도 찾지 못했어요 (content/lessons)');
  const extras = loadExtraContent(opts.root);
  const feedback = await feedbackCounts({ useDb: opts.useDb, env });
  const report = buildReport({ lessons, today, staleDays: opts.staleDays, feedback, extras });
  const existing = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null;
  const merged = mergeIntoDoc(existing, report); // 실패하면 파일도 폴더도 건드리지 않아요
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, merged);
  return { out, report, lessons: lessons.length, feedbackStatus: feedback.status };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run(process.argv.slice(2))
    .then(({ out, report, lessons, feedbackStatus }) => {
      console.log(report.split('\n### ')[1] ?? report); // 요약 표만 화면에
      console.log(`\n레슨 ${lessons}개 점검 · 피드백: ${feedbackStatus} · 결과: ${path.relative(process.cwd(), out) || out}`);
    })
    .catch((err) => {
      console.error(`content:check 실패: ${err?.message ?? err}`);
      process.exitCode = 1;
    });
}

// lib/legal-text.ts: 약관·처리방침 문구가 실제 동작과 맞는지 확인해요.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ATTEMPT_RETENTION,
  COLLECTED_ITEMS,
  DELETED_ON_WITHDRAWAL,
  KEPT_AFTER_WITHDRAWAL,
  LEGAL_DRAFT_NOTICE,
  PRIVACY,
  TERMS,
} from '../lib/legal-text.ts';

const allText = (doc) =>
  [doc.title, doc.draftNotice, doc.lede, ...doc.sections.flatMap((s) => [s.heading, ...(s.paragraphs ?? []), ...(s.items ?? [])])].join('\n');
const privacy = allText(PRIVACY);
const terms = allText(TERMS);

test('제목과 초안 표시 문구', () => {
  assert.equal(PRIVACY.title, '개인정보 처리방침');
  assert.equal(TERMS.title, '이용약관');
  assert.match(LEGAL_DRAFT_NOTICE, /초안/);
  assert.match(LEGAL_DRAFT_NOTICE, /운영자 확인/);
  assert.equal(PRIVACY.draftNotice, LEGAL_DRAFT_NOTICE);
  assert.equal(TERMS.draftNotice, LEGAL_DRAFT_NOTICE);
});

test('초안 표시는 화면 맨 위(제목 앞)에 그려진다', () => {
  const src = readFileSync(new URL('../components/LegalDocView.tsx', import.meta.url), 'utf8');
  const notice = src.indexOf('doc.draftNotice');
  const title = src.indexOf('doc.title');
  assert.ok(notice > 0 && title > notice, '초안 표시가 제목보다 먼저 나와야 해요');
});

test('수집 항목: 접속 주소 포함 전부', () => {
  const joined = COLLECTED_ITEMS.join('\n');
  for (const w of ['이름', '아이디', '비밀번호 해시', '복구 코드 해시', '진도', '퀴즈 결과', '내 AI 구성', '보낸 의견', '접속 주소(IP)']) {
    assert.ok(joined.includes(w), `수집 항목에 '${w}'가 있어야 해요`);
  }
  assert.match(joined, /접속 주소\(IP\)[^\n]*시도 제한/);
  for (const it of COLLECTED_ITEMS) assert.ok(privacy.includes(it));
});

test('시도 기록: 24시간 보관과 정리 계기(다음 시도 때)', () => {
  assert.match(ATTEMPT_RETENTION, /24시간/);
  assert.match(ATTEMPT_RETENTION, /다음 가입·로그인 시도 때/);
  assert.match(ATTEMPT_RETENTION, /늦어질 수 있어요/);
  assert.ok(privacy.includes(ATTEMPT_RETENTION));
});

test('탈퇴하면 즉시 삭제되는 항목', () => {
  const joined = DELETED_ON_WITHDRAWAL.join('\n');
  for (const w of ['이름', '아이디', '비밀번호 해시', '복구 코드 해시', '진도', '퀴즈 결과', '내 AI 구성', '로그인 세션', '내 아이디로 남은 시도 기록']) {
    assert.ok(joined.includes(w), `삭제 항목에 '${w}'가 있어야 해요`);
  }
  assert.ok(!/의견|접속 주소/.test(joined), '남는 항목이 삭제 목록에 섞이면 안 돼요');
  const sec = PRIVACY.sections.find((s) => s.items === DELETED_ON_WITHDRAWAL);
  assert.ok(sec && /바로/.test(sec.heading));
});

test('탈퇴해도 남는 것: 의견(작성자 연결 끊김)과 접속 주소 기록을 구분', () => {
  const opinion = KEPT_AFTER_WITHDRAWAL.find((s) => s.startsWith('보낸 의견'));
  const ip = KEPT_AFTER_WITHDRAWAL.find((s) => s.startsWith('접속 주소'));
  assert.ok(opinion && ip && opinion !== ip);
  assert.match(opinion, /작성자 연결만 끊기고 내용은 남아요/);
  assert.match(opinion, /적은 정보도 남을 수 있어요/);
  assert.match(ip, /계정과 연결되지 않/);
  assert.match(ip, /24시간/);
  assert.ok(PRIVACY.sections.some((s) => s.items === KEPT_AFTER_WITHDRAWAL));
});

test('정리 시점을 단정하는 문구가 없다', () => {
  for (const t of [privacy, terms]) {
    assert.ok(!/정확히\s*24시간/.test(t));
    assert.ok(!/24시간\s*(뒤|후)에?\s*자동/.test(t));
    assert.ok(!/자동(으로)?\s*삭제/.test(t));
  }
});

test('쿠키 30일·제3자 제공 없음·처리 위탁·문의 방법', () => {
  assert.match(privacy, /30일/);
  assert.match(privacy, /제3자에게 제공하지 않아요/);
  assert.match(privacy, /Vercel/);
  assert.match(privacy, /Neon/);
  assert.match(privacy, /의견 보내기/);
});

test('페이지는 데이터만 그리고 DB·세션·헤더를 쓰지 않는다', () => {
  for (const p of ['app/terms/page.tsx', 'app/privacy/page.tsx', 'components/LegalDocView.tsx']) {
    const src = readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
    assert.ok(!/lib\/db|lib\/auth|next\/headers/.test(src), `${p}는 DB·인증을 import하면 안 돼요`);
  }
  const lib = readFileSync(new URL('../lib/legal-text.ts', import.meta.url), 'utf8');
  assert.ok(!/from\s+['"]@\//.test(lib) && !/<[A-Za-z]/.test(lib));
});

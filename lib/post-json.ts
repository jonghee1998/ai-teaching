// 화면이 API에 JSON을 보내는 도우미(브라우저 전용).
// fetch는 같은 출처라 Origin이 붙고, 본문은 application/json — 3단계 API의 같은 출처·JSON 규칙을 만족해요.
// - postJson·sendJson: 제한 시간이 없어요. 계정 화면은 복구 코드가 응답에 한 번만 와서 제한 시간을 따로 정할 때까지 postJson을 써요.
// - postJsonTimed: 제한 시간(기본 FETCH_TIMEOUT_MS)이 있어요. 넘기면 요청을 끊고 reject해요(부르는 쪽이 catch).

import { FETCH_TIMEOUT_MS, withFetchTimeout } from './learner-actions.ts';
import type { FetchLike } from './learner-store.ts';

export type PostResult = { status: number; body: Record<string, unknown> | null };

export async function postJson(url: string, payload: Record<string, unknown>): Promise<PostResult> {
  return sendJson('POST', url, payload);
}

/** POST·PATCH·DELETE 공용(내 정보 화면의 이름·비밀번호 바꾸기, 탈퇴). */
export async function sendJson(method: 'POST' | 'PATCH' | 'DELETE', url: string, payload: Record<string, unknown>): Promise<PostResult> {
  return requestJson((u, i) => fetch(u, i), method, url, payload);
}

/**
 * 제한 시간이 있는 POST. 응답 본문까지 제한 시간 안에 받아야 하고, 넘기면 'timeout' 오류로 reject해요.
 * 연결 실패도 reject해요. 응답 본문이 JSON 객체가 아니면 body는 null이에요.
 */
export async function postJsonTimed(
  url: string,
  payload: Record<string, unknown>,
  deps: { fetch?: FetchLike; timeoutMs?: number } = {},
): Promise<PostResult> {
  const base: FetchLike = deps.fetch ?? ((u, i) => fetch(u, i));
  return requestJson(withFetchTimeout(base, deps.timeoutMs ?? FETCH_TIMEOUT_MS), 'POST', url, payload);
}

type FetchFn = (url: string, init: RequestInit) => Promise<Response>;

async function requestJson(fetchFn: FetchFn, method: string, url: string, payload: Record<string, unknown>): Promise<PostResult> {
  const res = await fetchFn(url, {
    method,
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'same-origin',
    cache: 'no-store',
  });
  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = await res.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) body = parsed as Record<string, unknown>;
  } catch {
    body = null;
  }
  return { status: res.status, body };
}

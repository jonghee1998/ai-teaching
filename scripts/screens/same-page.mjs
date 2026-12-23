// 지금 주소(url)의 pathname이 기대 경로(path)의 pathname과 같은지 봐요. 쿼리·# 뒤·끝의 /는 무시해요. 던지지 않아요.
function pathnameOf(value) {
  if (typeof value !== 'string' || value.trim() === '') return null;
  try {
    const name = new URL(value, 'http://screens.invalid').pathname;
    return name.length > 1 ? name.replace(/\/+$/, '') || '/' : name;
  } catch {
    return null;
  }
}

export function samePage(url, path) {
  const a = pathnameOf(url);
  const b = pathnameOf(path);
  return a !== null && b !== null && a === b;
}

export { pathnameOf };

// 한 화면 찍기(브라우저 없이 주입해서 테스트해요): 열고 → 주소 확인 → 폭 재기 → 사진 직전 주소 다시 확인 → 사진.
// 다른 화면이면 사진을 찍지 않고 fail 한 번만 남겨요. 던진 오류도 fail로 남겨요.
export async function shootPage({ page, url, path, label, measure, screenshot, fail }) {
  const moved = () => {
    fail(`${label}: 다른 화면으로 옮겨짐 (${pathnameOf(page.url()) ?? page.url()})`);
  };
  try {
    await page.goto(url, { waitUntil: 'networkidle' });
    if (!samePage(page.url(), path)) return moved();
    await measure();
    if (!samePage(page.url(), path)) return moved();
    await screenshot();
  } catch (err) {
    fail(`${label}: 확인 실패 (${String(err?.message ?? err).split('\n')[0]})`);
  }
}

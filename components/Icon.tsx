import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Phosphor 아이콘(@phosphor-icons/core, MIT)을 빌드 때 읽어 인라인 SVG로 그립니다.
// 서버 컴포넌트 전용. 이모지·유니코드 기호를 아이콘 대신 쓰지 않습니다.

export type IconWeight = 'regular' | 'duotone' | 'bold';

const cache = new Map<string, string>();

function load(name: string, weight: IconWeight): string {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`잘못된 아이콘 이름: ${name}`);
  const key = `${weight}/${name}`;
  let svg = cache.get(key);
  if (!svg) {
    const file = join(process.cwd(), 'node_modules/@phosphor-icons/core/assets', weight, `${name}${weight === 'regular' ? '' : `-${weight}`}.svg`);
    svg = readFileSync(file, 'utf8')
      .replace(/^<svg[^>]*>/, '')
      .replace(/<\/svg>\s*$/, '');
    cache.set(key, svg);
  }
  return svg;
}

export function Icon({ name, weight = 'regular', className }: { name: string; weight?: IconWeight; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
      dangerouslySetInnerHTML={{ __html: load(name, weight) }}
    />
  );
}

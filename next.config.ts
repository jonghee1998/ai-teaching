import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // /api/me/**는 실행 중에 content/의 레슨·요금제 파일을 읽어 값을 검사한다(lib/lesson-catalog.ts).
  // 배포 묶음에 그 파일들이 꼭 들어가게 한다.
  outputFileTracingIncludes: {
    '/api/me/**': ['./content/**/*.json'],
  },
};
export default nextConfig;

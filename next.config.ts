import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  // /api/me/**와 /api/feedback은 실행 중에 content/의 레슨·요금제 파일을 읽어 값을 검사한다(lib/lesson-catalog.ts).
  // 배포 묶음에 그 파일들이 꼭 들어가게 한다.
  outputFileTracingIncludes: {
    '/api/me/**': ['./content/**/*.json'],
    // /api/feedback도 레슨 ID·AI 목록을 검사하려고 같은 파일을 읽는다.
    '/api/feedback': ['./content/**/*.json'],
  },
};
export default nextConfig;

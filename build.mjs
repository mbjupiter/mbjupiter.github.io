import { mkdir, readFile, writeFile } from 'node:fs/promises';

// 정적 index.html을 빌드 도구(Vite 등)의 산출물처럼 dist/로 내보내는 테스트용 빌드 스크립트
const html = await readFile('index.html', 'utf8');
await mkdir('dist', { recursive: true });
await writeFile(
  'dist/index.html',
  html.replace('</head>', '  <!-- built-by-node-build -->\n</head>')
);
console.log('dist/index.html 생성 완료');

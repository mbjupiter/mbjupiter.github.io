# mbjupiter.github.io

승준님의 개인 웹앱 공간입니다. `main` 브랜치에 푸시하면 GitHub Actions가 자동으로 빌드해서 **https://mbjupiter.github.io/** 에 배포합니다.

## 지금 올라가 있는 앱

**🌏 여행 영어·일본어 하루 2문장** — 여행지에서 바로 쓰는 회화를 영어·일본어로 나란히 비교하며 하루 2문장씩, 30일(60문장) 동안 익히는 학습 앱입니다.

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면 구조 (오늘의 2문장 / 둘러보기 / 즐겨찾기) |
| `style.css` | 모바일 우선 스타일, 라이트·다크 모드 |
| `app.js` | 학습 진행·연속 기록(localStorage), 음성 듣기(Web Speech API), 가리고 외우기 |
| `data.js` | 30일 × 2문장 커리큘럼 (7개 상황 카테고리) |
| `manifest.webmanifest`, `icon.svg` | 홈 화면에 추가할 때 쓰는 PWA 정보 |

**📜 시조 한 수** (`/sijo/`) — 하루에 한 수씩 시조를 외우고, 쉬운 현대어 풀이·구절별 해설·낱말 풀이·감상 포인트로 함께 공부하는 앱입니다. 엄선한 시조 30수를 초장·중장·종장으로 나누어 담았고, 장별 가리기·빈칸 가리기·낭독(ko-KR)·즐겨찾기·암기 진도(localStorage)를 지원합니다.

| 파일 | 역할 |
| --- | --- |
| `sijo/index.html` | 화면 구조 (오늘의 시조 / 학습 / 30수 목록 / 내 진도) |
| `sijo/style.css` | 한지 질감의 고전 시집 스타일, 라이트·다크 모드 |
| `sijo/app.js` | 진도·즐겨찾기 저장, 가리기 모드, 빈칸 채우기, 낭독 |
| `sijo/data.js` | 시조 30수 원문과 해설 데이터 |
| `sijo/manifest.webmanifest`, `sijo/icon.svg` | 홈 화면에 추가할 때 쓰는 PWA 정보 |

## 무엇을 올리면 되나요

- **정적 사이트** — `index.html`, CSS, JS 파일을 `main`에 그대로 push 하면 됩니다.
  - `public/` 폴더가 있으면 그 안의 내용만 배포됩니다.
- **빌드가 필요한 프로젝트(Vite/React 등)** — `package.json`과 `build` 스크립트를 두고 push 하면 됩니다.
  - `npm ci`(lock 파일이 있으면) 또는 `npm install` 후 `npm run build`가 실행되고, 결과물 `dist/`(없으면 `build/`)가 배포됩니다.

## 배포 흐름

1. `main`에 push (또는 Actions 탭에서 **Deploy to GitHub Pages** 수동 실행)
2. `.github/workflows/deploy.yml` 워크플로가 프로젝트 종류를 자동 판별 → 빌드 → Pages 아티팩트 업로드
3. `deploy` 잡이 Pages에 배포 → 몇 분 안에 https://mbjupiter.github.io/ 반영

배포 상태는 저장소의 **Actions** 탭에서 확인할 수 있습니다.

## 저장소 설정

- **Settings → Pages → Build and deployment → Source: `GitHub Actions`** 로 설정되어 있어야 위 워크플로가 배포할 수 있습니다.

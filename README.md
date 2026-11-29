# mbjupiter.github.io

승준님의 개인 웹앱 공간입니다. `main` 브랜치에 푸시하면 GitHub Actions가 자동으로 빌드해서 **https://mbjupiter.github.io/** 에 배포합니다.

## 무엇을 올리면 되나요

- **정적 사이트** — `index.html`, CSS, JS 파일을 `main`에 그대로 push 하면 됩니다.
  - `public/` 폴더가 있으면 그 안의 내용만 배포됩니다.
- **빌드가 필요한 프로젝트(Vite/React 등)** — `package.json`과 `build` 스크립트를 두고 push 하면 됩니다.
  - `npm ci`(lock 파일이 있으면) 또는 `npm install` 후 `npm run build`가 실행되고, 결과물 `dist/`(없으면 `build/`)가 배포됩니다.

## 배포 흐름

1. `main`에 push (또는 Actions 탭에서 **Deploy to GitHub Pages** 수동 실행)
2. `.github/workflows/`의 배포 워크플로(`deploy.yml`)가 프로젝트 종류를 자동 판별 → 빌드 → Pages 아티팩트 업로드
3. `deploy` 잡이 Pages에 배포 → 몇 분 안에 https://mbjupiter.github.io/ 반영

배포 상태는 저장소의 **Actions** 탭에서 확인할 수 있습니다.

## 저장소 설정

- **Settings → Pages → Build and deployment → Source: `GitHub Actions`** 로 설정되어 있어야 위 워크플로가 배포할 수 있습니다.
- 워크플로 파일 이름은 현재 `deploy.yml` 앞에 공백이 하나 들어가 있습니다(`.github/workflows/ deploy.yml`). 이름을 바꾸려면 GitHub 웹에서 파일명을 수정하면 됩니다.

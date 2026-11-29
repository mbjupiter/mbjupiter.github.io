/* 체스 기물 SVG — 스탠턴 스타일 커스텀 벡터.
   한 기물은 (1) 외곽선+그림자 (2) 그라데이션 본체 (3) 실루엣에 맞춘 광원/음영 (4) 디테일 순서로 그립니다.
   광원은 왼쪽 위에서 오는 것으로 통일했습니다. */

const BASE = [
  '<path d="M13.2 32.1 C13.5 34.5 11.9 35.7 11.2 38.7 L33.8 38.7 C33.1 35.7 31.5 34.5 31.8 32.1 Z"/>',
  '<ellipse cx="22.5" cy="32.0" rx="9.3" ry="1.9"/>',
  '<ellipse cx="22.5" cy="39.1" rx="11.4" ry="2.3"/>'
];

const SHAPES = {
  /* 폰 */
  p: {
    shapes: [
      '<circle cx="22.5" cy="13.0" r="4.7"/>',
      '<path d="M19.6 17.2 C19.8 19.8 18.8 21.3 17.6 23.1 L27.4 23.1 C26.2 21.3 25.2 19.8 25.4 17.2 Z"/>',
      '<ellipse cx="22.5" cy="23.5" rx="8.3" ry="2.0"/>',
      '<path d="M18.2 24.8 C18.9 28.3 16.3 30.2 14.6 32.3 L30.4 32.3 C28.7 30.2 26.1 28.3 26.8 24.8 Z"/>'
    ],
    details: [
      '<path d="M18.1 23.5 C20.0 24.3 25.0 24.3 26.9 23.5"/>',
      '<path d="M20.6 11.0 A3.2 3.2 0 0 1 24.0 11.2"/>'
    ]
  },

  /* 룩 */
  r: {
    shapes: [
      '<path d="M12.4 8.6 L17.2 8.6 L17.2 12.4 L20.2 12.4 L20.2 8.6 L24.8 8.6 L24.8 12.4 L27.8 12.4 L27.8 8.6 L32.6 8.6 L32.6 18.3 L12.4 18.3 Z"/>',
      '<path d="M15.2 18.3 C15.2 20.5 16.2 21.2 16.4 22.6 L28.6 22.6 C28.8 21.2 29.8 20.5 29.8 18.3 Z"/>',
      '<ellipse cx="22.5" cy="23.2" rx="9.2" ry="2.0"/>',
      '<path d="M17.4 24.6 C18.2 27.6 16.2 29.0 14.4 32.3 L30.6 32.3 C28.8 29.0 26.8 27.6 27.6 24.6 Z"/>'
    ],
    details: [
      '<path d="M12.6 15.5 L32.4 15.5"/>',
      '<path d="M19.9 32.2 L19.9 28.8 A2.7 2.7 0 0 1 25.1 28.8 L25.1 32.2"/>',
      '<path d="M15.9 18.9 C18.0 19.6 27.0 19.6 29.1 18.9"/>'
    ]
  },

  /* 나이트 */
  n: {
    shapes: [
      '<path d="M12.6 32.6 C12.9 28.0 14.6 24.1 17.6 21.3 C19.9 19.2 21.5 16.8 22.2 13.6 C22.4 12.0 22.1 10.2 21.6 8.6 L22.7 3.9 L25.3 8.5 L27.8 3.7 L28.9 9.4 C31.5 10.2 34.0 11.9 35.9 14.4 C37.3 16.3 38.1 18.1 38.2 19.7 C38.2 20.8 37.6 21.6 36.5 21.9 C35.3 22.2 33.8 22.0 32.4 22.7 C30.9 23.5 30.1 24.7 30.3 26.5 C30.7 28.7 31.6 30.5 32.2 32.6 Z"/>'
    ],
    details: [
      '<circle class="pc-eye" cx="30.3" cy="14.9" r="1.05"/>',
      '<path d="M36.2 18.2 C37.0 18.6 37.0 19.5 36.2 19.9"/>',
      '<path d="M23.6 12.4 C22.4 15.0 21.4 17.8 20.9 20.4"/>',
      '<path d="M31.0 22.2 C30.6 24.2 30.8 26.8 31.5 29.0"/>',
      '<path d="M16.4 24.6 C15.9 26.0 15.5 27.2 15.3 28.4"/>'
    ]
  },

  /* 비숍 */
  b: {
    shapes: [
      '<circle cx="22.5" cy="6.2" r="1.95"/>',
      '<path d="M22.5 8.4 C17.2 11.4 14.2 15.9 14.9 21.0 C15.4 24.8 18.4 26.8 22.5 26.8 C26.6 26.8 29.6 24.8 30.1 21.0 C30.8 15.9 27.8 11.4 22.5 8.4 Z"/>',
      '<ellipse cx="22.5" cy="27.5" rx="8.6" ry="2.05"/>',
      '<path d="M17.9 28.9 C18.5 30.3 16.5 30.9 14.8 32.3 L30.2 32.3 C28.5 30.9 26.5 30.3 27.1 28.9 Z"/>'
    ],
    details: [
      '<path d="M19.2 14.5 L25.9 19.7"/>',
      '<path d="M22.5 11.4 L22.5 13.0"/>',
      '<path d="M16.9 24.6 C18.9 25.5 26.1 25.5 28.1 24.6"/>'
    ]
  },

  /* 퀸 */
  q: {
    shapes: [
      '<path d="M12.2 17.7 L14.3 9.9 L18.4 15.3 L22.5 7.5 L26.6 15.3 L30.7 9.9 L32.8 17.7 C33.0 20.5 28.6 22.2 22.5 22.2 C16.4 22.2 12.0 20.5 12.2 17.7 Z"/>',
      '<circle cx="12.2" cy="8.7" r="1.7"/>',
      '<circle cx="22.5" cy="5.8" r="1.9"/>',
      '<circle cx="32.8" cy="8.7" r="1.7"/>',
      '<ellipse cx="22.5" cy="23.2" rx="9.7" ry="2.05"/>',
      '<path d="M17.4 24.7 C18.2 28.1 15.8 30.0 14.2 32.3 L30.8 32.3 C29.2 30.0 26.8 28.1 27.6 24.7 Z"/>'
    ],
    details: [
      '<path d="M13.1 18.5 C17.5 20.1 27.5 20.1 31.9 18.5"/>',
      '<path d="M18.7 15.8 L20.2 14.6 M26.3 15.8 L24.8 14.6"/>',
      '<path d="M17.5 27.2 C19.4 28.0 25.6 28.0 27.5 27.2"/>'
    ]
  },

  /* 킹 */
  k: {
    shapes: [
      '<path d="M21.4 3.3 L23.6 3.3 L23.6 6.1 L26.4 6.1 L26.4 8.5 L23.6 8.5 L23.6 11.7 L21.4 11.7 L21.4 8.5 L18.6 8.5 L18.6 6.1 L21.4 6.1 Z"/>',
      '<path d="M12.4 18.7 C12.3 15.3 14.5 12.8 16.9 12.0 L22.5 15.2 L28.1 12.0 C30.5 12.8 32.7 15.3 32.6 18.7 C32.6 20.9 28.4 22.4 22.5 22.4 C16.6 22.4 12.4 20.9 12.4 18.7 Z"/>',
      '<ellipse cx="22.5" cy="23.4" rx="9.7" ry="2.05"/>',
      '<path d="M17.4 24.9 C18.2 28.2 15.8 30.0 14.2 32.3 L30.8 32.3 C29.2 30.0 26.8 28.2 27.6 24.9 Z"/>'
    ],
    details: [
      '<path d="M13.3 19.3 C17.7 20.9 27.3 20.9 31.7 19.3"/>',
      '<path d="M17.6 15.1 L20.1 16.5 M27.4 15.1 L24.9 16.5"/>',
      '<path d="M17.5 27.4 C19.4 28.2 25.6 28.2 27.5 27.4"/>'
    ]
  }
};

let UID = 0;

/* 기물 하나를 인라인 SVG 문자열로 반환 */
export function pieceSVG(type, color, cls = '') {
  const spec = SHAPES[type];
  const all = spec.shapes.concat(BASE).join('');
  const id = 'pc' + (++UID);
  return (
    `<svg class="pc pc-${color} ${cls}" viewBox="0 0 45 45" aria-hidden="true" focusable="false">` +
    `<defs>` +
    `<clipPath id="c${id}">${all}</clipPath>` +
    `</defs>` +
    `<g class="pc-out" filter="url(#pcShadow)">${all}</g>` +
    `<g class="pc-body">${all}</g>` +
    `<g clip-path="url(#c${id})">` +
    `<rect class="pc-hl" x="0" y="0" width="45" height="45" fill="url(#pcHl)"/>` +
    `<rect class="pc-sh" x="0" y="0" width="45" height="45" fill="url(#pcSh)"/>` +
    `</g>` +
    `<g clip-path="url(#c${id})"><g class="pc-inner">${all}</g></g>` +
    `<g class="pc-det">${spec.details.join('')}</g>` +
    `</svg>`
  );
}

/* 페이지에 한 번만 넣는 그라데이션/필터 정의 */
export const GRADIENT_DEFS = `
<svg id="piece-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute">
  <defs>
    <linearGradient id="pgW" gradientUnits="userSpaceOnUse" x1="9" y1="2" x2="35" y2="43">
      <stop offset="0" stop-color="#fffefb"/>
      <stop offset="0.30" stop-color="#fbf4e5"/>
      <stop offset="0.62" stop-color="#ecdfc2"/>
      <stop offset="1" stop-color="#c9b590"/>
    </linearGradient>
    <linearGradient id="pgB" gradientUnits="userSpaceOnUse" x1="9" y1="2" x2="35" y2="43">
      <stop offset="0" stop-color="#8d96a4"/>
      <stop offset="0.30" stop-color="#505863"/>
      <stop offset="0.68" stop-color="#2a3038"/>
      <stop offset="1" stop-color="#0f1318"/>
    </linearGradient>
    <radialGradient id="pcHl" gradientUnits="userSpaceOnUse" cx="15" cy="10" r="26">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/>
      <stop offset="0.45" stop-color="#ffffff" stop-opacity="0.28"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="pcSh" gradientUnits="userSpaceOnUse" cx="36" cy="40" r="26">
      <stop offset="0" stop-color="#2a1a08" stop-opacity="0.55"/>
      <stop offset="0.5" stop-color="#2a1a08" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#2a1a08" stop-opacity="0"/>
    </radialGradient>
    <filter id="pcShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0.35" dy="0.9" stdDeviation="0.55" flood-color="#1c1206" flood-opacity="0.34"/>
    </filter>
  </defs>
</svg>`;

export const PIECE_NAMES = { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' };

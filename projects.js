/* =====================================================================
   프로젝트 목록 — 이 파일만 고치면 홈페이지가 바뀝니다.

   ▸ 추가: { ... }, 덩어리 하나를 복사해서 아래에 붙이고 내용을 바꾸세요.
   ▸ 순서: 이 목록에 적힌 순서대로 나옵니다. (featured: true 는 항상 맨 앞)
   ▸ 숨기기: published: false
   ▸ 삭제: 덩어리를 통째로 지우세요.

   각 항목 설명
   - title       프로젝트명 (필수)
   - category    'GAME' | 'APP' | 'ARCHIVE' | 'SPECIAL' | 'ETC'
                 (게임 / 앱 / 아카이브 / 기념 프로젝트 / 기타)
   - members     ['단체','카르멘','지우','유하','스텔라','주은','에이나','이안','예온'] 중 골라서
                 여러 명 가능. 없으면 []
   - description 짧은 설명 (150자 이내). 없으면 ''
   - image       대표 이미지 경로. images/projects 폴더에 넣고 파일 이름을 적으세요.
                 예: 'images/projects/tamagotchi.png'   없으면 ''
   - url         프로젝트 주소 (https:// 로 시작). 없으면 '' → "준비 중" 표시
   - featured    true 면 맨 앞 + FEATURED 표시
   - published   false 면 홈페이지에 안 보임

   ※ 글자는 꼭 '작은따옴표' 안에, 덩어리 끝에는 쉼표(,)를 잊지 마세요.
   ===================================================================== */

window.PROJECTS = [
  {
    title: '쮸제비의 케이크 하우스',
    category: 'GAME',
    members: ['지우'],
    description: '쮸제비 생일 기념 케이크 만들기 게임',
    image: 'images/projects/쮸제비-mxk60evp.webp',
    url: 'https://jjuzebicakehouse.vercel.app/',
    featured: false,
    published: true,
  },
  {
    title: '쭈일리언 뽑기',
    category: 'GAME',
    members: ['주은'],
    description: '쭈일리언 뽑기 (하루 30판)',
    image: 'images/projects/스크린샷-2026-12-12-174430-mxk65txo.png',
    url: 'https://zuilien-claw.vercel.app/',
    featured: false,
    published: true,
  },
  {
    title: 'Window 하뀨하 다마고치 (쭈일리언)',
    category: 'ETC',
    members: ['주은'],
    description: 'window 바탕화면 펫 (작업표시줄 위 쭈일리언 키우기)',
    image: 'images/projects/스크린샷-2026-12-12-174759-mxk69wex.png',
    url: 'https://posty.pe/p9at2anc',
    featured: false,
    published: true,
  },
  {
    title: 'window 하뀨하 다마고치 (빙핑,쮸제비,노숭이,토라뮈,정땅콩,스텔냥,알쏭햄쏭)',
    category: 'ETC',
    members: ['카르멘', '지우', '유하', '스텔라', '에이나', '이안', '예온'],
    description: 'window 작업표시줄에서 키우는 하뀨하 다마고치',
    image: 'images/projects/스크린샷-2026-12-12-175032-mxk6d7w8.png',
    url: 'https://posty.pe/pku9dobc',
    featured: false,
    published: true,
  },
  {
    title: '쭈일리언 UFO 마우스 커서',
    category: 'ETC',
    members: ['주은'],
    description: '쭈일리언 UFO 마우스 커서 다운로드 파일 (포스타입)',
    image: 'images/projects/스크린샷-2026-12-12-175502-mxk6lc9p.webp',
    url: 'https://posty.pe/p0w8r11c',
    featured: false,
    published: true,
  },
  {
    title: '숭숭월드',
    category: 'GAME',
    members: ['에이나'],
    description: '에이나 생일기념 숭숭월드 RPG 게임',
    image: 'images/projects/스크린샷-2026-12-26-192045-my49r4ip.png',
    url: 'https://soongsoongworld.vercel.app/',
    featured: false,
    published: true,
  },
];

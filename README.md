# aLaDDIN Hub

Lab dashboard. Static site served by GitHub Pages at `/hub/` (no build step).

- Auth: Supabase email one-time code. Only current members in `public.lab_members` can read or write (row level security).
- Data: Supabase Postgres. The publishable key in `core.js` is public by design. Never commit service keys or secrets.
- Everything is self-hosted (fonts, supabase-js). The page only connects to the project's own Supabase (see CSP in `index.html`).

Files (all at repo root):
- `index.html`, `style.css` - markup and design
- `app.js` - start, login, session
- `core.js` - shared helpers and state
- `i18n.js` - Korean / English
- `nav.js` - view switching
- `home.js` - home (characters, modules, weekly panel)
- `weekly.js` - weekly tasks, projects, notes
- `channel.js` - 프로젝트 채널 페이지 (이번 주 목표, 입력, 마일스톤, 누적 할일) 와 준비 중 페이지
- `plan.js` - 마일스톤 표와 연구원별 누적 할일 (채널 페이지에서 사용)
- `clone.js` - 클론 빌더 페이지 (벡터·태그·서열 선택, 인벤토리에 넣기)
- `snapgene.js` — SnapGene .dna 읽기(피처·절단 자리 요약)와 실제 원형 지도
- `clonemap.js` - 벡터 데이터와 원형 벡터맵 (클론 빌더, 인벤토리 상세 공용)
- `members.js`, `inventory.js` - members list, inventory
- `supabase.js` - bundled supabase-js
- `*.woff2` - fonts, `*.png` - images

- `dd.js` — Drug Discovery 탭: 화합물 ID·Project·SMILES 입력, RDKit(브라우저)로 구조·물성, ADMET-AI 결과 CSV 연결과 거미줄 지도
- `RDKit_minimal.js`, `RDKit_minimal.wasm` — RDKit 웹 버전(@rdkit/rdkit, BSD). 저장소에 넣어 자체 호스팅

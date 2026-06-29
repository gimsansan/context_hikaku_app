# React Web Code Comparison Tool - AI 에이전트 구현 프롬프트

> **[사용 방법]**
> 이 문서는 새로운 AI 에이전트(또는 새로운 챗 세션)에게 제공할 **프롬프트 가이드**입니다. 이 내용을 그대로 복사하여 AI에게 전달하면, 기존의 React Native 비교 앱과 동일한 퀄리티와 기능을 가진 **React Web 전용 폴더 비교 애플리케이션**을 빠르고 정확하게 구현할 수 있습니다.

---

## 🎯 1. 프로젝트 목표 (Project Goal)
당신(AI)은 두 개의 React Web 로컬 프로젝트 폴더(A: 원본, B: 신버전)를 로드하여, 코드의 변경 사항(추가, 수정, 삭제)을 한눈에 파악할 수 있는 **웹 전용 로컬 코드 비교(Diff) 애플리케이션**을 구축해야 합니다.

* **기술 스택**: Vite, React, 순수 CSS (또는 TailwindCSS), `lucide-react` (아이콘)
* **타겟 폴더 구조 (React Web 특화)**: 
  * `src/pages` (라우팅 뷰)
  * `src/components` (재사용 컴포넌트)
  * `src/hooks` (커스텀 훅)
  * `src/context` / `src/store` (상태 관리)
  * `src/utils` / `src/api` (유틸리티 및 API)

---

## 🏗️ 2. 핵심 아키텍처 및 상태 관리 (Architecture & State)

### 상태(State) 설계 요구사항
최상위 컴포넌트(`App.jsx`)에서 중앙 집중식으로 상태를 관리해야 합니다.
1. **`folders`**: `{ A: null, B: null }` (로컬 폴더 핸들 상태)
2. **`files`**: `{ A: [], B: [] }` (파싱된 파일 목록)
3. **`comparison`**: `[{ path, type, aContent, bContent }]` (파일 비교 결과)
   * `type`: `'added'`, `'modified'`, `'deleted'`, `'renamed'`, `'unchanged'`
4. **`activeFilter`**: 대시보드에서 클릭한 필터 상태 (`null` 또는 위 `type` 중 하나)
5. **`viewType`**: 리스트 뷰와 트리 뷰 전환 상태 (`'tree'` | `'list'`)

---

## ✨ 3. 필수 UI/UX 기능 (Core Features)

### A. 폴더 선택 (Folder Selector)
* HTML5의 `<input type="file" webkitdirectory directory />` 또는 File System Access API를 활용해 로컬 폴더 2개(A와 B)를 업로드.
* 원본과 신버전의 위치를 스왑(Swap)할 수 있는 버튼 제공.

### B. 상단 대시보드 통계 및 필터링 (Dashboard)
* 6개의 통계 카드 제공: **Total(전체), Modified(수정됨), Added(추가됨), Deleted(삭제됨), Renamed(이름변경), Unchanged(변경없음)**
* 각 카드 클릭 시 `.active` 네온 글로우(Neon Glow) 이펙트 활성화.
* 카드를 클릭하면 하위의 **[파일 트리/리스트]** 가 해당 타입의 파일만 보이도록 즉시 필터링됨.

### C. 파일 트리 및 리스트 뷰 (File Browser)
* **검색바 내 뷰 전환 토글**: 트리(Tree 🌲) 모드와 리스트(List 📋) 모드를 쉽게 전환.
  * **Tree 모드**: 폴더 계층 유지, 폴더 열기/닫기 지원.
  * **List 모드**: 폴더 계층 제거, 일렬로 파일명 배치 (파일명 아래 작게 전체 경로 표시). 대시보드 필터 클릭 시 자동으로 List 모드로 전환될 것.
* **로컬 파일 검색**: 파일명 및 경로 기반의 실시간 텍스트 필터링.
* 완료 표시(체크박스 및 취소선)를 통해 코드 리뷰 진행 상황 추적 가능.

### D. 코드 차이점 뷰어 (Diff Viewer)
* 파일을 클릭하면 원본(A)과 신버전(B)의 코드 차이를 보여줌.
* **3-Tab Layout**: `Original (A)`, `New (B)`, `Common (공통)`
* **Diff 마커 표시**: 추가된 라인은 초록색 바탕 및 `+`, 삭제된 라인은 빨간색 바탕 및 `-` 기호 표시.
* **단일 파일 내 텍스트 검색 (Diff Search)**:
  * 검색어 입력 시, A와 B 콘텐츠 전체를 대상으로 검색하고 결과 하이라이팅 처리 (노란색 배경).
  * 검색 결과를 순회할 수 있는 `이전/다음` 화살표 제공.
  * 검색된 라인의 배경색(빨강, 초록, 회색)을 통해 해당 텍스트가 원본(A)에만 있는지, 신버전(B)에 추가되었는지 즉각 식별 가능하게 설계.

---

## 🛡️ 4. 안전 및 성능 최적화 규칙 (Performance & Guards)

절대적으로 준수해야 하는 퍼포먼스 보호 로직입니다. (브라우저 크래시 방지)
1. **무시할 파일**: `.git`, `node_modules`, `dist`, `build`, `public` 폴더는 파싱에서 제외.
2. **거대 파일 차단**: `package-lock.json`, `pnpm-lock.yaml`, `yarn.lock` 같은 락(Lock) 파일이나 용량이 **50KB**를 초과하는 파일은 텍스트 렌더링을 차단하고 "파일이 너무 커서 표시할 수 없습니다"라는 경고 메시지를 노출할 것.
3. **긴 라인 렌더링 방어**: 각 줄의 길이가 800자를 넘어가면, 문자 단위(Character-level) 디테일 비교 로직을 스킵하고 라인 단위로만 단순 비교할 것.
4. **리렌더링 방지**: `useMemo`와 `useCallback`을 적극 활용하여 파일 트리가 불필요하게 리렌더링되는 현상을 방어.

---

## 🎨 5. 디자인 시스템 가이드 (Design Aesthetics)
* 단조로운 색상 피하기. 다크 모드를 기본으로 하되, 프리미엄 스튜디오 도구처럼 세련된 Glassmorphism (유리 질감 효과) 및 부드러운 박스 섀도우를 사용.
* 폰트는 `Inter`, `Roboto`, `Fira Code`(코드블록용) 등 모던한 웹 폰트 적용.
* 버튼 호버, 카드 클릭, 폴더 토글 시 마이크로 인터랙션(부드러운 전환 애니메이션 0.2s) 적용 필수.

> **AI 에이전트 지시사항**: 위 명세서를 바탕으로 로컬 테스트 및 구동이 가능한 Vite + React 보일러플레이트 기반 코드를 즉시 작성하십시오. 뼈대(`index.css`, `App.jsx`)부터 각 세부 컴포넌트까지 전부 위 명세에 맞춰 분리하여 구축하십시오.

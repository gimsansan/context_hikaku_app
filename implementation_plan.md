# React Native 프로젝트 폴더 비교 웹 애플리케이션 (Context Hikaku App)

React Native 앱을 개발할 때 여러 버전이나 백업본을 폴더 형태로 저장해 둔 경우, 두 폴더 간의 실제 코드 변경 사항을 쉽고 빠르게 비교할 수 있는 웹 애플리케이션 개발 계획입니다.

## User Review Required

> [!IMPORTANT]
> **동작 방식 (완전한 클라이언트 사이드 vs 로컬 백엔드 동반)**
> - 본 계획안은 **웹 브라우저의 Directory Upload API**(`webkitdirectory`)를 사용하여 사용자의 로컬 컴퓨터에서 서버 전송 없이 **100% 클라이언트 사이드**에서 두 폴더를 읽고 비교하는 방식을 제안합니다.
> - 이 방식은 추가적인 백엔드 서버를 띄울 필요가 없어 매우 안전하고 빠르며 설치가 간단합니다.
> - 다만, 수십만 개의 파일이 있는 거대한 `node_modules`까지 브라우저 메모리에 로드하는 것을 방지하기 위해, 폴더 선택 시 `node_modules` 등을 제외하고 업로드할 수 있도록 사용자 인터페이스 및 필터링을 세심하게 처리할 예정입니다.
> - 만약 로컬 경로(예: `D:/Projects/App_v1`, `D:/Projects/App_v2`)를 직접 텍스트로 입력하여 로컬 시스템의 파일을 바로 읽어오는 방식을 선호하신다면, 간단한 Express.js 백엔드를 추가하는 아키텍처로 변경해야 합니다. 이에 대한 피드백을 부탁드립니다. (기본 제안은 브라우저 업로드 방식입니다.)

> [!IMPORTANT]
> **하위 폴더 비교 및 존재하지 않는 폴더/파일 대응**
> - **하위 디렉토리 재귀 비교**: A 폴더와 B 폴더의 하위 경로(예: `screens/HomeScreen.tsx`, `components/Button.tsx` 등)를 끝까지 추적하여 1:1로 매칭하고 비교합니다.
> - **존재하지 않는 폴더/파일 처리**:
>   - **A에는 있고 B에는 없는 경우**: B에서 **삭제(Deleted)**된 것으로 간주하여 트리뷰에 붉은색(Red)으로 표시하고, 해당 파일의 전체 코드가 삭제된 상태의 Diff를 보여줍니다.
>   - **B에는 있고 A에는 없는 경우**: B에서 새롭게 **추가(Added)**된 것으로 간주하여 트리뷰에 초록색(Green)으로 표시하고, 해당 파일의 전체 코드가 새로 추가된 상태의 Diff를 보여줍니다.
>   - **폴더 자체가 한쪽에만 없는 경우**: 하위 파일 전체가 일괄 추가/삭제된 것으로 인식하여 디렉토리 트리 구조에 시각적으로 반영합니다.

## 루트(Root) 레벨 개별 파일 비교 정책 및 내역

루트 폴더 바로 아래에 존재하는 설정 파일 및 스크립트 파일들의 비교 정책은 다음과 같이 세분화하여 처리합니다.

> [!IMPORTANT]
> **1. 핵심 설정 파일 (전체 코드 비교 필수)**
> - `package.json`, `app.json`, `tsconfig.json`, `babel.config.js`, `metro.config.js`, `eas.json`, `.gitignore` 등
> - **이유**: 의존성 라이브러리 버전(`.json`)이나 빌드/컴파일러 설정(`.js`, `.ts`) 변화는 빌드 성공 여부에 직결되므로, 단순히 존재 여부만 비교해서는 안 되며 **반드시 파일 내부 텍스트 차이(Diff)를 제공**해야 합니다.
> 
> **2. 일반 텍스트/스크립트 파일 (전체 코드 비교 지원)**
> - `*.md` (보고서/가이드), `*.py` (스프라이트 생성 스크립트 등), `index.ts`, `1.txt` 등
> - **이유**: 개발자가 직접 수정한 커스텀 스크립트나 마크다운 문서이므로 텍스트 디프 뷰어로 내용 수정을 비교할 수 있도록 지원합니다.
> 
> **3. 대용량/바이너리 및 자동생성 파일 (요약/메타데이터만 비교)**
> - `package-lock.json` (자동 생성용 대용량 파일), `*.7z` / `*.zip` (압축 파일), 이미지 파일 등
> - **이유**: 
>   - `package-lock.json`은 크기가 수백 KB에서 수 MB에 달해 전체 텍스트 디프를 렌더링하면 브라우저가 느려집니다. 따라서 파일 존재 여부 및 파일 크기 변화(예: "614KB -> 620KB")만 요약 표시합니다.
>   - 압축 파일이나 이미지 등 바이너리 파일은 텍스트 비교가 불가능하므로 크기 및 수정 날짜 비교 등 메타데이터만 노출하고 텍스트 비교는 차단합니다.

## 추가 제안 및 개선할 점 (개발자 편의 기능)

> [!TIP]
> **1. 변경 상태 필터링 (Status Toggle)**
> - 트리 뷰에서 "수정된 파일만 보기", "추가된 파일만 보기", "삭제된 파일만 보기" 스위치를 제공하여 수백 개의 파일 중 변한 것만 즉시 필터링할 수 있도록 합니다.
> 
> **2. 파일명 및 코드 내용 검색 (Search)**
> - 파일명 검색 뿐만 아니라, 변경된 코드 라인 중에서 특정 키워드(예: 특정 함수명, 변수명)를 검색할 수 있는 기능을 제공합니다.
> 
> **3. A/B 폴더 좌우 스왑 (Swap Folders)**
> - 실수로 A(이전 버전)와 B(새 버전)를 반대로 올렸을 때, 새로 폴더를 선택할 필요 없이 버튼 하나로 A와 B의 비교 기준을 뒤바꿀 수 있는 스왑 버튼을 제공합니다.
> 
> **4. 인트라라인 디프 (Intraline Diff)**
> - 단순히 라인이 달라졌음을 보여주는 것을 넘어, 동일한 라인 안에서 **어느 단어/글자가 수정되었는지** 하이라이트(진한 초록/빨강)하여 디버깅을 돕습니다.
> 
> **5. 파일명/위치 이동 감지 (Renamed/Moved Detection)**
> - 한쪽에서 삭제되고 다른 쪽에 새로 추가된 파일들 중, 내용이 일치하는 경우 "이름 변경 또는 폴더 이동됨"으로 안내해 주면 리팩토링 추적이 매우 쉬워집니다.
> 
> **6. 파일별 리뷰 완료(체크) 기능 (Mark as Reviewed)**
> - GitHub의 PR(Pull Request) 시스템처럼, 변경 사항을 확인한 파일 옆에 **"리뷰 완료/패스"** 체크박스를 두어 체크하면 흐리게 처리(Dimmed)되도록 합니다. 이를 통해 많은 파일 중 무엇을 검토했고 무엇을 더 봐야 하는지 직관적으로 관리할 수 있습니다.
> 
> **7. 사용자 맞춤형 폴더/파일 필터 (Custom Folder/File Filter)**
> - 기본 필터 패턴(예: `node_modules`, `.expo` 제외) 외에도, 사용자가 UI에서 특정 폴더나 확장자를 켜고 끌 수 있는 체크박스나 필터 입력 창을 제공합니다 (예: `screens` 폴더만 비교하기, 또는 `*.py` 파일은 제외하기).

> [!TIP]
> **핵심 필터링 대상 폴더**
> - 사용자 요청에 따라 `.expo`, `.git`, `node_modules`, `android`, `ios` 등은 노이즈로 간주하고 필터링합니다.
> - `app`, `components`, `constants`, `context`, `hooks`, `screens`, `services`, `types` 폴더와 `package.json`, `app.json` 같은 핵심 설정 파일을 최우선으로 비교하여 보여줍니다.

---

## Proposed Changes

새로운 React + Vite 프로젝트를 생성하여 아래의 구조로 애플리케이션을 구현합니다.

### [Component: Frontend Web App]

새로운 React 프로젝트를 생성하고 아래 파일들을 구현합니다.

#### [NEW] [index.html](file:///d:/Projects/context_hikaku_app/index.html)
- 애플리케이션의 기본 HTML 마크업 및 Google Fonts (Inter, Outfit) 링크 제공.

#### [NEW] [src/index.css](file:///d:/Projects/context_hikaku_app/src/index.css)
- 다크 모드 및 글래스모피즘(Glassmorphism) 스타일 테마 정의.
- 커스텀 CSS 변수(Variables)를 사용한 색상 시스템(Harmonious Neon Dark palette).
- 애니메이션 및 반응형 레이아웃 스타일링.

#### [NEW] [src/App.jsx](file:///d:/Projects/context_hikaku_app/src/App.jsx)
- 전체 상태 관리 (업로드된 폴더 A/B 데이터, 필터링 조건, 선택된 파일, 비교 결과 등).
- 폴더 입력부, 통계 대시보드, 파일 트리 브라우저, 디프 뷰어 조립.

#### [NEW] [src/components/FolderSelector.jsx](file:///d:/Projects/context_hikaku_app/src/components/FolderSelector.jsx)
- "원본 폴더(A)" 및 "비교 대상 폴더(B)"를 드래그 앤 드롭하거나 선택할 수 있는 업로드 컴포넌트.
- 업로드된 파일들을 디렉토리 트리 형태로 파싱하여 메모리에 적재.

#### [NEW] [src/components/Dashboard.jsx](file:///d:/Projects/context_hikaku_app/src/components/Dashboard.jsx)
- 두 폴더 간의 전체 차이 요약 (추가된 파일 수, 삭제된 파일 수, 변경된 파일 수, 변경 없음 파일 수).
- 폴더별 용량 변화 및 주요 변경 카테고리 비주얼 요약.

#### [NEW] [src/components/FileTree.jsx](file:///d:/Projects/context_hikaku_app/src/components/FileTree.jsx)
- 좌측 사이드바에 위치할 디렉토리 트리 구조 뷰어.
- 핵심 폴더(`app`, `types` 등)를 상단에 강조하거나 쉽게 필터링할 수 있는 필터 옵션 탑재.
- 추가(Green), 수정(Yellow), 삭제(Red) 상태별 아이콘 및 뱃지 표시.

#### [NEW] [src/components/DiffViewer.jsx](file:///d:/Projects/context_hikaku_app/src/components/DiffViewer.jsx)
- 선택된 파일의 변경 내용을 보여주는 컴포넌트.
- 두 텍스트의 차이를 라인 단위로 계산하여 Side-by-Side (좌우 비교) 및 Split (상하/인라인 비교) 모드로 렌더링.
- 변경된 부분에 형광펜 효과(Green/Red 배경색) 적용 및 라인 번호 매칭.

#### [NEW] [src/utils/diffHelper.js](file:///d:/Projects/context_hikaku_app/src/utils/diffHelper.js)
- 두 파일의 텍스트 콘텐츠를 비교하여 변경 사항(추가, 삭제, 수정)의 라인 정보를 추출하는 자바스크립트 디프 엔진 유틸리티.

---

## Verification Plan

### Automated Tests
- `npm run build`를 통한 빌드 무결성 검증.
- 필요한 경우 핵심 비교 알고리즘에 대한 단위 테스트 구현.

### Manual Verification
- 실제 샘플 React Native 구조를 가진 폴더 2개(예: `sample_old`, `sample_new`)를 임시 생성하여 직접 업로드하고 비교 기능 테스트.
- 대용량 텍스트 파일 및 다양한 확장자(.json, .js, .ts, .tsx) 파일의 비교 결과 정합성 검증.
- 브라우저 반응형 레이아웃 및 다크 모드 디자인 심미성 검토.

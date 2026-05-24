# 냉털플랜 (NaengTerl Plan)

냉장고에 남아 있는 재료를 기준으로 레시피를 추천하고, 장보기 목록과 주간 식단까지 한 흐름으로 관리할 수 있는 1인 가구 맞춤형 웹 서비스입니다.

정적 HTML, CSS, Vanilla JavaScript로 구현되어 있으며, 브라우저 `localStorage`와 `sessionStorage`를 사용해 로그인 상태와 서비스 데이터를 저장합니다. 현재 저장 구조와 화면 동작을 기준으로 서버 연동용 API/DB 설계 문서도 함께 정리되어 있습니다.

## 프로젝트 개요

냉털플랜은 다음 흐름을 한 서비스 안에서 자연스럽게 이어주는 데 초점을 맞췄습니다.

- 냉장고 재료를 등록하고 유통기한을 관리한다.
- 보유 재료 기준으로 바로 만들 수 있는 레시피를 추천받는다.
- 부족한 재료를 장보기 목록에 자동으로 추가한다.
- 주간 식단표를 보고 식사 흐름을 조정한다.

현재 버전은 발표용 화면 구성과 데모 사용성을 고려해 핵심 기능 중심으로 UI를 정리한 상태입니다.

## 구현 범위와 문서 기준

- 현재 실행 가능한 서비스는 브라우저 저장소 기반 프론트엔드 데모입니다.
- 실제 백엔드 API 서버와 DB는 아직 연결되어 있지 않습니다.
- [`2반_박상아_냉털플랜-API.yml`](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-API.yml)은 현재 화면 기능을 서버 API로 치환했을 때의 기준 명세입니다.
- [`2반_박상아_냉털플랜-DB.dbml`](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-DB.dbml)은 서버 연동을 고려한 데이터 모델 설계 문서입니다.
- 따라서 README의 기능 설명은 “현재 프론트 구현 기준”, API/DB 문서는 “연동 확장 기준”으로 읽으면 가장 정확합니다.

## 핵심 기능

### 1. 인증

- 로그인, 회원가입, 로그아웃 흐름 제공
- 로그인 상태 유지 지원
- `로그인 상태 유지` 선택 시 세션 유지 지원
- 가입되지 않은 이메일로 로그인 시 회원가입 유도 팝업 제공
- 비밀번호 찾기, Google 로그인, 카카오 로그인은 안내 메시지만 제공
- `내 계정` 페이지에서 이메일과 닉네임 확인 가능

### 2. 메인 대시보드

- 핵심 지표 3종 제공
  - 보유 재료 수
  - 추천 레시피 수
  - 장보기 항목 수
- 추천 레시피 3개를 카드형으로 요약 제공
- 주간 식단표를 가로 스크롤 형태로 한눈에 확인 가능
- 식단 변경 팝업에서 레시피 사진, 메뉴명, 재료 매칭률만 간단히 선택 가능

### 3. 냉장고 관리

- 식재료 추가, 수정, 삭제
- 식재료명, 카테고리, 수량, 단위, 유통기한 입력 지원
- 검색 및 카테고리 필터 제공
- 유통기한 상태를 표에서 바로 확인 가능

### 4. 레시피 추천

- 보유 재료 기준 레시피 매칭률 계산
- 검색, 난이도 필터, 정렬 기능 지원
- 카테고리 칩 기반 탐색 지원
- 추천 카드에 조리 시간, 인분, 부족 재료, 매칭률 표시

### 5. 레시피 상세

- 대표 이미지, 메뉴명, 설명, 난이도 표시
- 조리 시간, 분량, 재료 매칭률, 칼로리 확인 가능
- 필요한 재료와 보유 여부 확인 가능
- 조리 순서와 조리 팁 제공
- 부족 재료를 장보기 목록에 바로 추가 가능
- 개별 레시피 기준 영양 정보 제공
- 비슷한 레시피 추천 카드 제공

### 6. 장보기 리스트

- 항목 직접 추가, 완료 체크, 삭제 가능
- 레시피 부족 재료를 자동 생성 가능
- 여러 레시피를 선택해 장보기 목록 자동 생성 가능
- 구매 진행률과 요약 정보 자동 반영

### 7. 주간 식단

- 이번 주 식단 구성 제공
- 아침, 점심, 저녁 기준으로 한 주 식단 자동 배치
- 드래그 앤 드롭으로 식사 슬롯 위치 변경 가능
- `장보기 자동 추가` 버튼으로 부족 재료를 모아 장보기 목록에 반영
- 주간 장보기 체크리스트 제공

### 8. 관리자 화면

- 발표 및 운영 설명용 관리자 시안 페이지 제공
- 회원, 레시피, 운영 상태, 로그를 정적 화면으로 확인 가능
- 현재는 실제 관리 기능이 연결된 운영 도구가 아니라 설명용 UI 시안

## 최근 반영 사항

- 주간 영양 정보 기능 제거
- 주간 식단표 출력 기능 제거
- 저장된 주간 식단 스냅샷 기능은 상태 구조에만 남아 있고 현재 화면에서는 노출하지 않음
- 주간 식단 페이지를 핵심 기능만 남기도록 정리
  - 이번 주 식단 구성
  - 장보기 자동 추가
  - 주간 장보기 체크리스트
- 메인 대시보드를 발표용으로 단순화
  - 핵심 지표
  - 추천 레시피
  - 주간 식단표
- 회원가입 페이지를 단일 가입 패널 중심 UI로 재구성
- 레시피 이미지와 추천 카드 레이아웃을 화면별로 정리
- 식단 변경 팝업을 목록형 UI로 단순화
- 현재 서비스 반영 기준으로 API 명세 문서(`2반_박상아_냉털플랜-API.yml`)를 재정리

## 기술 스택

- HTML
- CSS
- Vanilla JavaScript
- Browser `localStorage`
- Browser `sessionStorage`

## 데이터 저장 방식

서버 없이 브라우저 저장소만 사용합니다.

- 회원 정보: `localStorage`
- 로그인 상태: `localStorage`, `sessionStorage`
- 냉장고 재료: `localStorage`
- 레시피 데이터: `localStorage`
- 장보기 목록: `localStorage`
- 주간 식단 상태: `localStorage`
- 주간 체크리스트 상태: `localStorage`

즉, 현재 구현은 실제로 상호작용 가능한 프론트엔드 데모이며, 데이터는 현재 브라우저 환경에만 저장됩니다.

저장 키는 아래와 같습니다.

- 전체 서비스 상태: `nt-plan-state`
- 세션 인증 상태: `nt-plan-session-auth`

## 페이지 구성

- [index.html](/Users/sanga/home/workspace/nt-plan/index.html)
  진입 페이지, 로그인 화면으로 연결
- [login.html](/Users/sanga/home/workspace/nt-plan/src/pages/login.html)
  로그인
- [signup.html](/Users/sanga/home/workspace/nt-plan/src/pages/signup.html)
  회원가입
- [dashboard.html](/Users/sanga/home/workspace/nt-plan/src/pages/dashboard.html)
  메인 대시보드
- [fridge.html](/Users/sanga/home/workspace/nt-plan/src/pages/fridge.html)
  냉장고 관리
- [recipes.html](/Users/sanga/home/workspace/nt-plan/src/pages/recipes.html)
  레시피 추천
- [recipe-detail.html](/Users/sanga/home/workspace/nt-plan/src/pages/recipe-detail.html)
  레시피 상세
- [shopping.html](/Users/sanga/home/workspace/nt-plan/src/pages/shopping.html)
  장보기 리스트
- [weekly-plan.html](/Users/sanga/home/workspace/nt-plan/src/pages/weekly-plan.html)
  주간 식단표
- [account.html](/Users/sanga/home/workspace/nt-plan/src/pages/account.html)
  내 계정
- [admin.html](/Users/sanga/home/workspace/nt-plan/src/pages/admin.html)
  관리자 운영 화면 시안

## 디렉토리 구조

```text
nt-plan/
├── index.html
├── README.md
└── src/
    ├── css/
    │   └── style.css
    ├── images/
    │   ├── google-logo.png
    │   ├── kakao-logo.jpeg
    │   └── nt-logo.png
    ├── js/
    │   ├── app.js
    │   └── mock-data.js
    └── pages/
        ├── admin.html
        ├── account.html
        ├── dashboard.html
        ├── fridge.html
        ├── login.html
        ├── recipe-detail.html
        ├── recipes.html
        ├── shopping.html
        ├── signup.html
        └── weekly-plan.html
```

## 실행 방법

별도 빌드 없이 바로 실행할 수 있습니다.

1. 프로젝트 폴더를 엽니다.
2. `index.html` 또는 `src/pages/login.html`을 브라우저에서 실행합니다.
3. 회원가입 후 로그인하면 전체 기능을 사용할 수 있습니다.

## 설계 문서

- [2반_박상아_냉털플랜-API.yml](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-API.yml)
  현재 프론트 기능 기준 서버 연동용 OpenAPI 명세
- [2반_박상아_냉털플랜-DB.dbml](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-DB.dbml)
  서버 확장을 고려한 데이터베이스 모델 설계

## 주요 파일

- [app.js](/Users/sanga/home/workspace/nt-plan/src/js/app.js)
  페이지별 렌더링, 상태 관리, 이벤트 처리
- [mock-data.js](/Users/sanga/home/workspace/nt-plan/src/js/mock-data.js)
  초기 사용자, 식재료, 레시피 데이터
- [style.css](/Users/sanga/home/workspace/nt-plan/src/css/style.css)
  전체 UI 스타일과 페이지별 컴포넌트 스타일
- [2반_박상아_냉털플랜-API.yml](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-API.yml)
  현재 서비스 반영 기준 API 명세
- [2반_박상아_냉털플랜-DB.dbml](/Users/sanga/home/workspace/nt-plan/2반_박상아_냉털플랜-DB.dbml)
  서비스 데이터 구조 설계 문서

## 레시피 데이터 예시

현재 목업 데이터에는 한식, 양식, 일식 중심의 레시피가 다수 포함되어 있습니다.

- 쉬움: 김치볶음밥, 대파 계란국, 계란간장밥, 참치마요 덮밥, 스팸마요 덮밥, 계란토스트
- 보통: 감자 오믈렛, 된장찌개, 제육볶음, 카레라이스, 오므라이스, 순두부찌개
- 어려움: 로제 파스타, 감바스 알 아히요, 리조또, 마파두부, 규동, 오코노미야끼

## 특징 요약

- 실제 로그인/회원가입 흐름이 동작하는 프론트엔드 데모
- 페이지 간 상태 공유와 브라우저 저장 지원
- 냉장고 재료 기반 레시피 추천
- 장보기 자동 생성과 체크 관리
- 주간 식단표 편집과 체크리스트 연결
- 현재 구현 기준으로 정리된 API/DB 설계 문서 포함
- 발표용으로 정리된 민트톤 UI

## 고려사항 및 향후 확장 방향

- 현재 관리자 페이지는 운영 설명용 시안 화면이며, 실제 관리자 데이터 조회/수정 기능은 아직 연결되어 있지 않습니다.
- 추후 관리자 기능을 확장할 경우 회원 목록 조회, 레시피 등록/수정/삭제, 운영 지표 조회, 로그 조회 API를 별도로 정의할 수 있습니다.
- 현재 인증은 브라우저 저장소 기반 데모 흐름이므로, 실제 서비스 전환 시 서버 세션 또는 토큰 기반 인증 구조로 전환이 필요합니다.
- 현재 레시피 추천은 보유 재료 일치 여부 중심의 단순 매칭 방식이므로, 추후에는 선호도, 카테고리, 유통기한 임박 재료 우선순위까지 반영한 추천 로직으로 확장할 수 있습니다.
- 장보기 목록과 주간 식단은 현재 사용자 단일 브라우저 환경에 저장되므로, 서버 연동 시 사용자별 동기화와 다중 기기 접근을 고려해야 합니다.
- 저장된 주간 식단 스냅샷 관련 상태 구조는 남아 있으므로, 추후 저장/불러오기 UI를 다시 연결해 식단 템플릿 기능으로 확장할 수 있습니다.
- 소셜 로그인, 비밀번호 찾기 기능은 현재 안내 메시지만 제공하므로, 실제 서비스 단계에서는 외부 인증 연동과 계정 복구 절차 설계가 필요합니다.
- 현재 API 명세와 DB 설계 문서는 프론트 구현 기준으로 정리되어 있으므로, 실제 백엔드 개발 시 권한 체계, 예외 처리, 검증 규칙, 운영 정책을 추가로 구체화해야 합니다.

## 참고

- 현재 서비스는 백엔드 API와 데이터베이스 없이 동작합니다.
- 배포 환경이나 서버 인증은 아직 연결되어 있지 않습니다.
- 다만 현재 화면 기준으로 서버 연동이 가능하도록 API 명세와 DB 설계 문서를 함께 유지하고 있습니다.
- 추후 서버 연동 시 사용자 계정, 레시피 데이터, 추천 로직을 확장하기 쉽도록 프론트엔드 상태 구조를 분리해두었습니다.

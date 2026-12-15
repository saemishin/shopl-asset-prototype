# 메모 에디터 번들

`asset-memo.source.js`는 대시보드의 Tiptap 3.29.2 설정을 정적 프로토타입에 적용하는 어댑터다. `asset-memo.js`는 의존성을 포함한 생성 파일이며 HTML에서 직접 로드한다. 페이지 실행에는 CDN이나 패키지 설치가 필요 없다.

빌드할 때 임시 폴더에 다음 패키지의 3.29.2 버전을 설치한다: `@tiptap/core`, `@tiptap/starter-kit`, `@tiptap/extension-highlight`, `@tiptap/extension-list`, `@tiptap/extension-text-align`, `@tiptap/extensions`, `@tiptap/extension-link`, `@tiptap/pm`. 빌드 도구는 `esbuild@0.25.12`를 사용한다.

직접 의존성뿐 아니라 모든 `@tiptap/*` 전이 의존성도 3.29.2로 고정한다. pnpm을 쓰는 경우 `pnpm-workspace.yaml`의 `overrides`에 설치된 모든 Tiptap 패키지를 지정한다. 기본 범위 의존성만 설치하면 다른 버전이 섞일 수 있다.

소스를 임시 폴더로 복사하여 의존성을 해석한 뒤 아래 명령으로 번들을 생성한다.

```sh
esbuild asset-memo.source.js --bundle --format=iife --target=es2020 --minify --legal-comments=inline --outfile=/path/to/shopl-asset-prototype/js/asset-memo.js
```

기존 형식 없는 시드 메모는 HTML 특수문자를 이스케이프해 변환한다. `_noteFormat`은 프로토타입용 형식 표시이며 실제 서버 API 필드 계약이 아니다. 저장되는 본문 HTML과 읽기 전용 표시·빈 값 판정·본문 텍스트 변환은 동일 어댑터에서 처리한다. 실제 앱/서버의 동기화나 데이터 마이그레이션을 이 번들로 구현한 것은 아니다.

메모 전용 팝업은 저장 콜백이 성공한 뒤에 닫는다. 동기 예외·비동기 거부·명시적 `false`는 실패로 처리하여 현재 내용·서식·편집기를 유지하고 재시도할 수 있게 한다. 저장 중에는 중복 저장과 편집·닫기를 막는다. 실제 API 연동 시 자산과 이력은 성공 응답 이후에 갱신해야 한다. 동시 저장은 마지막으로 성공한 저장값을 적용하며, 서버의 저장·이력 원자성과 네이티브 연결은 별도 개발 계약이다.

MIT 라이선스: Tiptap 및 ProseMirror. 번들 재생성 시 패키지 버전과 라이선스를 유지한다.

## 구현 명세

앱에서는 입력과 붙여넣기에 글자 수 상한을 두지 않는다. 실시간 글자 수가 500자를 넘으면 오류 상태를 표시하고 저장을 막는다. 대시보드는 기존 CharacterCount 제한을 유지한다.

확정 정책은 `asset-memo.source.js` 상단 주석에 명시한다. 본문 500자, 공통 빈 값 판정, 폼 직접 편집과 상세 팝업, 내용·서식 변경 감지, 수정 중단 확인, 링크 및 붙여넣기 기준을 적용한다. UI 통합 파일은 `asset-register.js`, `detail.js`, `app.js`, `leader.js`이며 목록 판정은 `assets.js`, `mapp-asset-filter.js`에서 같은 어댑터를 사용한다.

2026-12-14 검증 기준은 대시보드 2.63.2의 [작성 가이드](https://github.com/shopl/shopl-web-workspace/blob/f6aa11655dbc8b3e9ab6eca8fc1273257eaa96ac/apps/shopl-dashboard/src/version2/features/report/ui/template-items/sections/BasicInfoSection.tsx#L95-L102)와 [툴바](https://github.com/shopl/shopl-web-workspace/blob/f6aa11655dbc8b3e9ab6eca8fc1273257eaa96ac/packages/ui-kit/src/components/text-rich-editor/toolbar.tsx#L99-L262)다. 실행 취소·다시 실행, 제목 1~3, 굵게·기울임·밑줄·취소선·형광펜, 글머리 기호·번호 목록, 왼쪽·가운데·오른쪽·양쪽 정렬, 인용구, 링크를 제공한다. 체크 목록·인라인 코드·코드 블록·구분선은 붙여넣기와 재편집 시 보존한다.

자산 메모는 이미지 확장을 등록하지 않는다. 이미지만 붙여넣거나 끌어놓으면 선택 영역과 본문을 유지한다. 혼합 HTML에서는 이미지를 제거하고 나머지 글과 서식을 반영한다. 메모를 불러오거나 저장할 때와 이력 비교·표시에도 같은 기준을 적용한다. 자산 사진 필드는 별도로 처리한다. 일괄 추가의 메모는 입력 중 서식을 표시하고, 저장 대상과 변경 여부는 일반 텍스트·줄바꿈으로 판단한다.

2026-10-29 확정 명세 반영: 입력 모달의 바깥 클릭은 무동작이며 링크는 공통 브라우저 기본 prompt를 사용하며 이를 지원하지 않는 내장 미리보기에서만 호환 URL 모달을 사용한다. 2026-12-15부터 회사·Shopl 엑셀 메모는 확인 테이블에 반영하기 전에 앞 500자까지 가져오며, 공통08에서는 이 행 초안을 연다. 소스와 생성 번들을 함께 갱신한다.

2026-11-01: 대시보드 메모 편집 Modal은 Header에 제목만 표시하고 Footer의 취소·저장을 사용한다. 앱 풀스크린 팝업의 기존 X는 유지한다. 저장 중 닫기 방지·수정 중단 확인·Escape·바깥 클릭 무동작 기준은 유지한다.

2026-12-11: 앱 상세 메모와 자산 추가·수정 폼은 편집 중 키보드 위에 서식 툴바와 URL 입력줄을 표시한다. 상세 메모는 상단 X와 기기 뒤로가기로 닫고, 하단에는 저장 버튼을 둔다. 대시보드는 기존 링크 입력 방식을 사용한다.

2026-12-15 대시보드 공통08. 제목·목록·인용구 등의 끝에 편집기가 빈 문단을 추가하지 않도록 설정한다. 사용자가 추가한 줄바꿈은 보존한다. 붙여넣기를 자를 때 UTF-16 서로게이트 쌍을 분리하지 않는다. 자산 상세의 저장 실패는 Web08 9번의 Toast로 알리고 편집기와 초안을 유지한다. 상세 패널의 ‘다음 저장 1회 실패’로 재시도를 확인할 수 있다.

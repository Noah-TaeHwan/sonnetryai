# Chrome Extension 에러 해결 방법

## 문제 확인
Extension ID: `pejdijmoenmkgeppbflobdenhhabjlaj`
파일: completion_list.html, utils.js, extensionState.js, heuristicsRedefinitions.js

## 해결 방법

### 1. Extension 찾기 및 비활성화
1. Chrome 주소창에 `chrome://extensions/` 입력
2. Extension ID `pejdijmoenmkgeppbflobdenhhabjlaj` 검색
3. 해당 확장 프로그램 비활성화 또는 제거

### 2. 개발자 도구에서 필터링
1. F12 → Console 탭
2. Filter 입력창에 `-chrome-extension` 입력
3. 또는 Settings → "Hide network" 체크

### 3. 시크릿 모드 사용
- 개발 중에는 시크릿 모드 사용 (확장 프로그램 자동 비활성화)

### 4. 코드 레벨 보호 (이미 적용됨)
- CSP 헤더 추가
- autoComplete="off" 속성
- data-lpignore="true" 속성
- data-form-type="other" 속성
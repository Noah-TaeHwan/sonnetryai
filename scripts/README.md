# Scripts Directory

프로젝트 관리 및 운영을 위한 스크립트들을 카테고리별로 정리했습니다.

## Directory Structure

### 📊 `database/`
데이터베이스 관련 스크립트들
- 연결 테스트, 상태 확인
- 데이터 마이그레이션
- RLS 이슈 디버깅
- 프로젝트 데이터 복구

### 🧪 `testing/`
테스트 관련 스크립트들
- 설정 테스트
- 스마트 임포트 테스터
- 통합 테스트 도구

### 🚀 `deployment/`
배포 및 환경 설정 스크립트들
- 프로덕션 배포
- Vercel 환경 설정
- Supabase 프로덕션 설정
- 환경 변수 검증

### 🔒 `security/`
보안 및 의존성 관리 스크립트들
- 보안 검사
- 의존성 감사
- 라이선스 확인
- 의존성 정리

### 📈 `monitoring/`
모니터링 및 관찰 가능성 스크립트들
- 모니터링 설정
- 도메인 모니터링

### 🛠️ `utils/`
유틸리티 및 분석 도구들
- 번들 분석
- OAuth 검증
- 번역 완성도 체크

## Usage

각 카테고리의 스크립트들은 프로젝트 루트에서 실행:

```bash
# 예시
npx tsx scripts/database/check-database-connection.ts
npx tsx scripts/deployment/validate-env.ts
npx tsx scripts/security/dependency-audit.ts
```
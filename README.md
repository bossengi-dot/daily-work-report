# 일일업무보고

직원 일일업무보고 · 매니저 보드 · 주간/월간 요약 웹앱.

## Auth

### Cursor 호스팅 (기본)

- `AUTH_MODE` 미설정 또는 `cursor`
- Cursor private/team 앱 로그인(SSO)
- 첫 관리자는 `BOOTSTRAP_MANAGER_EMAIL`(및/또는 `BOOTSTRAP_MANAGER_CURSOR_SUB`)과 일치하는 계정만 자동 승격 (임의 첫 로그인 승격 없음)
- 직원은 가입 신청 → 관리자 승인

### NAS / 시놀로지 (로컬)

Cursor 신원은 NAS에서 동작하지 않습니다. Docker 배포는 `AUTH_MODE=local` 을 사용합니다.

- 이메일 + 비밀번호 (서버에 scrypt 해시 저장)
- `BOOTSTRAP_MANAGER_EMAIL` / `BOOTSTRAP_MANAGER_PASSWORD` 로 첫 관리자 자동 생성
- 직원은 초대 코드(`INVITE_CODE` 또는 관리자 발급 1회용 코드)로 계정 생성 → 가입 신청 → 관리자 승인
- 관리자는 「구성원」 화면에서 이메일·비밀번호로 직원을 바로 등록하거나, 구성원 정보(이름·부서·이메일·비밀번호)를 수정하거나, 구성원 삭제(계정·역할·보고 정리) 후 같은 이메일로 재등록할 수 있습니다
- 삭제 후 남은 고아 계정(역할만 남음)·초대만 한 계정·시드(미연결) 이름도 관리자 등록 시 재사용됩니다 (`npm run smoke:member-reregister`)
- 관리자·직원은 일일보고 이력을 「텍스트로보내기」로 .txt 파일로 내려받을 수 있습니다 (구성원 목록·설정·매니저 보드)

자세한 설치: 프로젝트 문서 `docs/synology-nas-setup.md` (Agent Store)

## Develop

```bash
npm install
npm run dev
```

## Docker (시놀로지 Container Manager)

```bash
cp .env.example .env   # 비밀번호·이메일 수정
docker compose up -d --build
```

브라우저: `http://NAS주소:3080`  
첫 관리자: `.env` 의 `BOOTSTRAP_MANAGER_EMAIL` / `BOOTSTRAP_MANAGER_PASSWORD`

관리자 주간/월간 브리프는 규칙 기반 초안입니다. 검토 후 공유하세요.

## Build

```bash
npm run build
# DATABASE_URL 이 있으면
npm run migrate
```

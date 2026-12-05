# 보카북이

독립 Cloudflare Workers 앱입니다. ChatGPT Sites 인증, 저장소, 호스팅을 사용하지 않습니다. Gemini는 사진 속 단어 인식과 영작 피드백에만 사용합니다.

## 실행

Node.js 22 이상에서 `npm ci`, `npm run dev`를 실행합니다. `npm run build`로 배포 빌드를 확인합니다. 로컬 D1 저장소에 `db/standalone.sql`을 적용하고 `.dev.vars`에 `APP_PASSWORD_HASH`, `SESSION_SECRET`, `GEMINI_API_KEY`를 설정해야 로그인과 동기화, 사진 분석이 작동합니다. `.dev.vars`는 Git에 올리지 않습니다.

## 배포

`vite.config.ts`의 `DB` 바인딩이 `vocaboogie-standalone-db`를 가리킵니다. `npm run build` 후 생성된 `dist/server/wrangler.json`을 사용해 Worker를 배포합니다. `APP_PASSWORD_HASH`, `SESSION_SECRET`, `GEMINI_API_KEY`는 Worker secret으로 넣습니다. `APP_PASSWORD_HASH` 형식은 `16바이트 salt의 hex:PBKDF2-SHA256 결과 32바이트의 hex`이며 반복 횟수는 100,000회입니다. 비밀번호는 충분히 긴 무작위 문자열을 사용하세요.

로그인 시도는 D1의 `login_attempts` 테이블에서 계정 전체 기준으로 제한합니다. 연속 오답 3회부터 잠금 시간이 늘어납니다. 비밀번호를 교체할 때는 `SESSION_SECRET`도 함께 바꿔 기존 세션을 만료시킵니다.

## 데이터

`/api/sync`는 로그인한 소유자의 단어, Review Quiz 단어, 오답, 학습 기록을 D1에 저장합니다. 브라우저의 로컬 저장은 네트워크가 끊겼을 때도 유지됩니다. 첫 동기화 때 로컬 데이터와 서버 데이터를 병합합니다. `db/standalone.sql`이 빈 데이터베이스의 테이블을 만듭니다.

Gemini 사용 한도가 부족할 때 영작 평가는 기본 표기 점검을 보여줍니다. 사진 가져오기는 앱에 포함된 Tesseract 영문 OCR로 단어를 읽고, 사용자가 뜻과 예문을 확인해 저장할 수 있습니다.

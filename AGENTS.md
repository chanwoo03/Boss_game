# AGENTS.md

이 프로젝트의 AI 작업 안내서는 **[CLAUDE.md](CLAUDE.md)** 한 곳에 모아 두었습니다.
어떤 AI 도구(Claude Code, Codex, Cursor, Copilot 등)로 작업하든 먼저 CLAUDE.md를 끝까지 읽으세요.

요약:
- 한국어로 답하고, 주석과 문서도 한국어로.
- 빌드 없음: `python3 -m http.server 8765` 후 `http://localhost:8765`.
- 내용(맵, 물건, 대사, 난이도, 음악)은 `js/config.js`에서 바꿈.
- 이미지는 `python3 -I tools/process_images.py <폴더> assets`로 넣고, `tools/measure.py`로 위치를 맞춤.
- 끝났다고 말하기 전에 `node tests/smoke.js` 실행 + `tests/shots/` 화면을 직접 확인.

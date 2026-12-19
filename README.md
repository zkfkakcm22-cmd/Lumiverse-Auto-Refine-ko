# Auto Refine-ko 🇰🇷

## 바로 설치하기

Lumiverse 확장 프로그램 → GitHub URL 설치에 아래 주소를 입력하고 설치하세요. 기존 원본 확장과 식별자가 같으므로 먼저 설정을 백업하세요.

```text
https://github.com/zkfkakcm22-cmd/Lumiverse-Auto-Refine-ko
```

한국어판 자체 업데이트를 사용하기 위해 이 공개 배포본에 한해 github 주소와 dev_mode를 조정했습니다.

Lumiverse Spindle 확장 프로그램 Auto Refine의 비공식 한국어판입니다. 원본 제작자 **starlitcode**의 [Auto Refine](https://github.com/starlitcode/Lumiverse-Auto-Refine) stable 1.72.1(커밋 `5ab69656f2f98275d7085d99675c51652f1eafb3`)을 기반으로 제작했습니다. 한국어판 수정일: 2026-12-11.

한국어는 UI에 적용하며 모델에게 보내는 기본 프롬프트와 사용자가 작성한 설정의 원문은 변경하지 않습니다. 번역 사전에 없는 동적 문구는 원문으로 표시됩니다. 실제 Lumiverse 앱과 유료 모델에서는 테스트하지 않았으므로 [검증 보고서](VERIFICATION-ko.md)를 함께 읽어 주세요.

## 바로 시작하기

- [초보자 설치·업데이트·전환 가이드](GUIDE-INSTALL-ko.md)
- [119개 설정 항목별 사용 설명서](GUIDE-SETTINGS-ko.md)
- [한국어판 변경 사항](CHANGELOG-ko.md)
- [검증 결과 및 미검증 항목](VERIFICATION-ko.md)
- [원본 영어 README](README.upstream.md)
- [원본 변경 기록](CHANGELOG.md)

## 기능

리파인은 채팅에서 완성된 답변을 다른 모델 호출로 보내 문장 규칙에 따라 수정하는 기능입니다. 검사에 통과한 결과만 저장합니다. 기존의 원문 복원, 스와이프 추가, 일괄 처리, 사용자 메시지/초안 리파인, 선택 텍스트 리파인 및 삭제, 프리셋, 여러 패스, 모델 구성, 단어 치환, 군더더기 삭제, 새 이름, 보조 모델, 로그·미리보기, 알림, 위젯, 가져오기/내보내기를 유지합니다.

- 처음에는 **새 답변마다 자동으로 리파인**을 끄고 테스트용 채팅에서 최신 답변을 수동 리파인하세요.
- 인사말은 기본적으로 리파인하지 않습니다. 1.72.1에는 수동 인사말 리파인 옵션이 있으며 자동 처리에서는 인사말을 제외합니다.
- 원문 복원을 사용하려면 원문 보존 옵션을 켜야 합니다. 업데이트·재시작 후에도 복원하려면 별도의 보존 옵션을 켜야 합니다.
- 내 메시지와 초안은 수동으로만 처리합니다.
- 리파인은 별도의 모델 호출이며 토큰 비용이 발생할 수 있습니다.

| 탭 | 주요 기능 |
|---|---|
| 프롬프트 | 답변/내 메시지 전용 블록, 매크로, 프리셋, 패스 |
| 컨텍스트 | 채팅 기록, 로어북, 추론, 실제 전송 요청 미리보기 |
| 모델 | 연결, 추론, 타임아웃, 샘플러, 비용, 모델 구성, 두 모델 모드 |
| 검사·보호 | 형식 보존, 결과 검사, 저장 전 확인, 단어 치환, 군더더기 삭제, 새 이름 |
| 로그 | 작동 상태, 리파인 전후, 폐기 및 복원, 검사 결과, 모델 메모, 활동·디버그 정보 |
| 설정 | 권한, 채팅별 활성화, 팝업·소리, 버튼·위젯, 설정 백업·복원 |

## 기본 프리셋 (영문 원본 유지)

| 프리셋 원문명 | 대상 | 한국어 설명 |
|---|---|---|
| A judge | AI 답변 | 즉시 감점, 군더더기, 반복, 리듬, 대사, 몸짓, 등장인물 확인, 마무리 등을 규칙별로 검사합니다. 명백하게 규칙을 위반한 부분만 수정합니다. |
| A judge that thinks | AI 답변 | 추론 모델에 맞춘 답변 검사용입니다. 주요 문제와 등장인물을 점검하고 원래 문체를 유지하며 결과를 검토합니다. |
| A line judge | 내 메시지 및 초안 | 실수, 누락된 단어, 문장부호 등 명백한 오류만 수정하고 작성자의 표현과 문체를 그대로 둡니다. |
| A line judge that thinks | 내 메시지 및 초안 | 추론 모델용 문장 교정입니다. 실수와 의도적인 표현을 구분하고 점수표 및 수정 제외 사항을 확인합니다. |

프리셋 이름은 파일, 다중 패스와의 호환을 위해 영문 그대로 저장되고, UI에서는 한국어 설명을 덧붙입니다. 프롬프트 본문이나 기본 체크 목록의 매크로, 정규식, 영문 지침은 번역하지 않습니다. 원본의 사용 조건과 내장 프롬프트 내용도 유지됩니다.

### 프롬프트 블록

Cast Sheet(등장인물 정보), Player Sheet(사용자 페르소나), World Facts(세계관), Memories(장기 기억), Earlier Turns(이전 턴), Passage(수정할 메시지), Reply Around It(부분 리파인 문맥), Writers Plan(기존 추론), This Time(이번 지침), Protected Formatting(형식 보호), Worn Out(과사용 문구), Checks Found(보조 모델 검사 결과)는 문맥과 입력을 구성합니다. The Judge/Line Judge는 작업 규칙, Scorecard는 검사표, Hand It In/Hand In Edits는 출력 형식입니다.

## 원본 설명서 (영문 원문)

- [추천 설정](docs/recommended.md)
- [전체 설정 및 기능](docs/settings.md)
- [프롬프트 작성](docs/prompt.md)
- [컨텍스트](docs/context.md)
- [모델](docs/model.md)
- [비용](docs/costs.md)
- [검사·보호](docs/guardrails.md)
- [두 모델](docs/two-models.md)
- [단어 치환](docs/swaps.md)
- [군더더기 삭제](docs/filler.md)
- [새 이름](docs/names.md)
- [로그](docs/log.md)
- [설정](docs/setup.md)
- [개인정보](docs/privacy.md)
- [규칙](docs/rules.md)

## 설치 규격과 저작권

공식 [Spindle 시작 가이드](https://docs.lumiverse.chat/getting-started/quick-start/), [매니페스트 규격](https://docs.lumiverse.chat/getting-started/manifest/), [설치 수명 주기](https://docs.lumiverse.chat/lifecycle/)를 참고했습니다. ZIP에는 `spindle.json`, `src/`, `dist/`, 테스트, 개발 도구와 원본 라이선스가 포함됩니다.

원본 GPL-3.0-only, 제작자 starlitcode. [LICENSE](LICENSE) 원문을 포함합니다. 수정본은 비공식이며 제작자의 직접 관리 또는 승인을 의미하지 않습니다. 한국어 번역 표시 코드 또한 GPL-3.0-only로 배포합니다.

## 1.73.0 개발 테스트

한국어 포크의 독립 기능 업데이트입니다 (기반 업스트림: 1.72.1). 플로팅 버튼의 기본 동작을 입력창 초안으로 변경할 수 있고, 초안 컨텍스트의 자동 수집·미리보기를 지원합니다. 상세 설정은 [GUIDE-SETTINGS-ko.md](GUIDE-SETTINGS-ko.md)의 1.73.0 절을 참조하세요. 기존 설정은 유지됩니다. 비공개 저장소에서는 설치 환경의 인증된 접근이 필요할 수 있습니다.

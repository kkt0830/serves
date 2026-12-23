# AI 학습·연구·개발 관리 서비스 시장 조사 보고서

조사일은 2026년 12월 22일(한국 시간)이다. 이 보고서에서 **AI 학습**은 모델 훈련과 파인튜닝을 뜻한다. **AI 연구**는 질문 설정, 가설 검증과 결과 기록을, **AI 개발**은 모델·프롬프트·RAG·에이전트의 구현, 평가와 변경 검토를 포함한다.

## 1. 요약

**제품의 주 목적은 AI 학습, 연구, 개발을 쉽게 관리하는 것이다.** 팀은 한 프로젝트에서 무엇을 검증하는지, 어떤 조건으로 실행했는지, 결과가 어땠는지, 무엇을 채택했고 왜 그랬는지를 확인할 수 있어야 한다.

이 범위와 겹치는 제품은 이미 있다. W&B는 모델 학습 실험의 시각화와 공유, MLflow는 학습·생성형 AI 추적과 평가, LangSmith는 LLM·에이전트의 디버깅과 평가, DagsHub는 코드·데이터·실험의 연결과 팀 협업에 강하다. 특히 **MLflow는 학습과 개발을 모두 지원**하고 **DagsHub는 프로젝트 협업과 변경 검토까지 지원**해 가장 가까운 비교 대상이다. [W&B Models](https://www.coreweave.com/products/coreweave-forge/weights-and-biases-models) · [MLflow 학습 추적](https://mlflow.org/docs/latest/ml/tracking/) · [MLflow 생성형 AI 데모](https://mlflow.org/docs/latest/genai/demo/) · [LangSmith 관측성](https://www.langchain.com/langsmith/observability) · [DagsHub Pipelines](https://dagshub.com/docs/feature_guide/pipeline/)

첫 시장으로 **연구와 제품 개발을 함께 하는 3~15인 AI 팀**을 가정한다. 진입점은 기존 도구의 실행 결과를 가져와 **가설 → 비교 → 채택·보류·기각 결정 → 다음 작업**을 연결하는 것이다. 가장 중요한 검증은 팀원이 과거 실험과 결정을 설명하는 데 걸리는 시간이 실제로 줄어드는지다.

## 2. 경쟁 구도

| 제품 | 서비스 형태와 대표 사용 방식 | 우리 서비스와 겹치는 부분 |
| --- | --- | --- |
| **Weights & Biases Models** | 학습 스크립트에서 실행과 지표를 기록하고, Workspace에서 실행을 필터링·비교한다. Reports로 결과를 공유하고 Artifacts로 파일 버전을 관리한다. | 학습 추적, 실험 비교, 결과 공유와 아티팩트 관리 |
| **MLflow** | 오픈소스 추적 서버를 통해 매개변수, 지표, 파일과 모델을 기록한다. 생성형 AI 영역에서 트레이스, 평가 데이터셋, 평가 실행과 프롬프트 버전도 다룬다. | 학습과 생성형 AI 개발의 공통 기록, 버전과 지표 비교 |
| **LangSmith** | LLM·에이전트 실행을 트레이스로 기록해 모델·도구 호출을 확인한다. 사전 데이터셋 평가와 운영 트레이스를 활용한 평가를 지원한다. | AI 개발의 버전 비교, 평가 결과와 실패 분석 |
| **DagsHub** | 저장소 중심으로 Git 코드, DVC 데이터, MLflow 실험을 연결한다. 커밋별 파이프라인과 데이터 변경을 살피고 PR·논의로 협업한다. | 코드·데이터·실험 연결, 재현 준비, 팀 검토와 협업 |

제품별 기능은 공식 문서와 공개 화면에서 확인했다. [W&B Models](https://www.coreweave.com/products/coreweave-forge/weights-and-biases-models) · [MLflow 학습 추적](https://mlflow.org/docs/latest/ml/tracking/) · [MLflow 생성형 AI 데모](https://mlflow.org/docs/latest/genai/demo/) · [LangSmith 평가](https://docs.langchain.com/langsmith/evaluation-types) · [DagsHub 실험 추적](https://dagshub.com/docs/feature_guide/experiment_tracking/) · [DagsHub Pipelines](https://dagshub.com/docs/feature_guide/pipeline/) · [DagsHub 변경 검토](https://dagshub.com/docs/feature_guide/data_science_pull_requests/)

**실제 도입 경쟁은 기존 조합과도 벌어진다.** 팀은 GitHub Projects의 이슈·PR·보드에 진행 상황을 기록하고 실험 추적기나 문서에 결과를 남길 수 있다. 이 조합과 비교할 때 우위는 새 보드의 편의성보다 실험 비교와 의사결정 근거를 연결하는 시간에서 입증해야 한다. [GitHub Projects 개요](https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-projects)

## 3. 사용자가 공개적으로 보고한 불편

공식 자료는 기능 확인에 사용했다. 아래 불편은 이슈, 커뮤니티와 리뷰에 나온 개별 경험의 요약이다. 게시 시점과 버전이 다르며, 발생률이나 현재 버전의 결함 여부까지 판단할 수 없다. 고객 인터뷰와 동일 조건의 성능 벤치마크는 수행하지 않았다.

| 제품 | 관찰된 불편과 근거 | 우리 제품에서 검증할 대응 |
| --- | --- | --- |
| **W&B** | 장시간 오프라인 학습 중 일부 결과를 동기화하려던 사용자가 어려움을 보고했다. 해당 이슈의 답변은 진행 중 실행의 동기화에 종료 시 생성되는 정보가 필요하다고 설명한다. 별도 커뮤니티 글에서는 소규모 팀 사용자가 비용을 부담으로 꼽았다. [GitHub #9525](https://github.com/wandb/wandb/issues/9525) · [r/MachineLearning 비용 논의](https://www.reddit.com/r/MachineLearning/comments/1ajg85m/d_any_larger_teams_switching_away_from_wandb/) | 종료 결과를 파일로 가져오고 실패 내역과 재시도 방법을 보여준다. 실시간 동기화 수요와 지불 의사는 별도로 확인한다. |
| **MLflow** | 2026년 6월 이슈에서 지표 종류가 많아 차트가 늘어나면 화면이 버벅이고 응답을 멈춘다는 사례가 보고됐다. 2025년 기능 요청자는 동료마다 차트·필터를 다시 구성해야 했고, 링크로 설정을 공유하기 어려워 화면을 캡처해 전달했다고 적었다. [차트 성능 이슈](https://github.com/mlflow/mlflow/issues/24012) · [공유 화면 기능 요청](https://github.com/mlflow/mlflow/issues/16964) | 주요 지표를 먼저 표시하고 나머지는 펼쳐서 본다. 팀이 저장한 비교 설정을 새 실행에도 적용할 수 있는지 테스트한다. |
| **LangSmith** | G2의 일부 리뷰는 추적·평가 개념을 익히는 데 시간이 걸리고, 트레이스가 많을 때 필요한 실행을 찾기 어렵거나 사용량과 팀 규모 증가에 따라 비용 부담이 커진다고 설명했다. 공식 가격표는 보관기간이 다른 트레이스 단위를 명시한다. [G2 사용자 리뷰](https://www.g2.com/products/langsmith/reviews?page=2) · [공식 가격과 보관조건](https://www.langchain.com/pricing) | 실행 결과를 요약해 보여주고 실패 사례에서 원본 트레이스로 이동한다. 저장 한도와 초과 동작을 설정 화면과 가져오기 전에 표시한다. |
| **DagsHub** | DVC 포럼에서 DagsHub 튜토리얼을 따른 사용자가 원격 저장소 설정 수정 중 오류가 발생했다고 설명했다. 다른 사용자는 튜토리얼 진행 중 `dvc checkout`에서 막혔고 원인을 DVC 쪽으로 설명했다. 두 사례는 DVC 연동 과정에서의 진입 장벽을 보여준다. [원격 설정 사례](https://discuss.dvc.org/t/strange-error-after-trying-to-manually-edit-config/2042) · [체크아웃 사례](https://discuss.dvc.org/t/strange-error-when-trying-to-dvc-checkout/2299) | 파일과 원본 링크로 첫 프로젝트를 시작하게 한다. 저장소 연동은 별도 단계에서 연결 상태, 누락된 권한과 해결 방법을 안내한다. |

## 4. 경쟁 서비스 화면 증빙

Orca 내장 브라우저에서 2026년 12월 22일에 직접 캡처했다. 1~3번은 공개 제품 UI다. 4번은 DagsHub 저장소 시도가 로그인으로 이동해 공식 문서의 제품 예시를 캡처했다. 각 이미지의 원본 페이지로 같은 화면의 출처를 확인할 수 있다.

### 1. W&B 공개 학습 프로젝트

`teams-training-together` Workspace에서 실행 목록, dropout과 accuracy 열, 미디어 패널이 보인다. [공개 워크스페이스](https://forge.coreweave.com/wandb/wandb/teams-training-together?nw=nwuser_scott)

![W&B 공개 학습 실험의 실행 목록과 성능 지표](screenshots/weights-and-biases-workspace.png)

### 2. MLflow 공식 라이브 데모

`Evaluation runs`에 예제 평가 실행, 지표 변화와 데이터셋 열이 표시된다. 사이드바에서 모델 학습과 GenAI 영역을 확인할 수 있다. [라이브 평가 화면](https://demo.mlflow.org/#/experiments/1/evaluation-runs) · [공식 데모 안내](https://mlflow.org/docs/latest/genai/demo/)

![MLflow 라이브 데모의 평가 지표 추이와 평가 실행 목록](screenshots/mlflow-evaluation-runs.png)

### 3. LangSmith 공개 트레이스

LangGraph 실행에서 모델 요청, 검색 도구 호출, 소요시간과 입출력을 단계별로 확인할 수 있다. [공개 트레이스](https://smith.langchain.com/public/69d484e7-bfb9-408f-b644-d5bf79d126ad/r)

![LangSmith 공개 트레이스의 단계별 모델과 도구 호출](screenshots/langsmith-public-trace.png)

### 4. DagsHub 공식 제품 문서

Pipelines 문서는 코드, 데이터와 지표를 연결한 커밋별 파이프라인 예시를 보여준다. [DagsHub 제품 문서](https://dagshub.com/docs/feature_guide/pipeline/)

![DagsHub 공식 문서의 버전별 파이프라인 제품 예시](screenshots/dagshub-pipelines-docs.png)

## 5. 차별화와 시장 진입

| 우선순위 | 제품 차별점 | 고객 가치와 검증 방법 |
| --- | --- | --- |
| **1. 연구 질문과 팀 결정을 연결** | 가설, 기준선, 비교 대상, 채택·보류·기각 결정과 이유, 다음 작업을 연결한다. 실패한 실험도 검색하고 담당자와 상태를 확인한다. | 다른 팀원이 결정 근거를 찾는 시간과, 근거가 연결된 결정 비율을 측정한다. |
| **2. 기존 도구 위에서 시작** | CSV·JSON, 기존 실행 URL, Git 커밋과 PR을 묶는다. 2단계로 MLflow의 읽기 전용 가져오기를 검증한다. | 기존 추적기를 유지한 상태로 15분 안에 첫 비교를 완료하는지 측정한다. |
| **3. 비교 조건을 함께 보여주기** | 학습에서는 데이터·설정·코드를, LLM에서는 데이터셋·모델·프롬프트·평가자 버전을 비교한다. 누락과 불일치를 표시하고 기준선과 비교한다. | 잘못된 조건으로 비교하는 사례가 줄어드는지, 결정을 내리기까지 걸리는 시간이 줄어드는지 확인한다. |
| **4. 결과를 바로 공유하고 가져가기** | 근거 링크가 붙은 Markdown, 표 형태의 CSV, 구조화된 JSON을 내보낸다. 프로젝트별 주요 지표와 실행 비교 화면을 팀 기준으로 고정한다. | 회의 직전에 자료를 재정리하는 시간과 내보낸 결과를 재사용하는 비율을 측정한다. |

진입 채널은 대학 연구실, AI 스타트업과 제품팀의 실무 리드다. 첫 데모는 **학습 모델 변경 검토**와 **RAG 프롬프트 변경 검토** 두 가지로 구성한다. DagsHub는 이미 PR에서 실험과 데이터 변경을 검토할 수 있다. 따라서 차이는 여러 도구의 결과를 한 가설에 묶고, 과거 판단을 찾아 다음 실험을 시작하는 데 걸리는 시간으로 검증한다. 실제 팀 5곳에서 기존 도구와 시제품으로 비슷한 난이도의 검토 과제를 수행하고 시간을 비교한다. [DagsHub 실험·데이터 변경 검토](https://dagshub.com/docs/feature_guide/data_science_pull_requests/)

수익모델 가설은 개인용 무료 프로젝트와 팀 단위 유료 구독이다. 유료 가치는 공유 비교 설정, 팀 검토 기록, 권한과 감사 이력으로 검증한다. 저장·수집 한도는 화면에서 명시한다. 가격 결정 전에 현재 소프트웨어 지출, 리드의 승인 권한과 실제 유료 파일럿 참여 의사를 확인한다.

## 6. 특징, 신기술과 시장 흐름

| 확인된 흐름 | 기술과 제품 특징 | 적용 시점 |
| --- | --- | --- |
| **학습 추적에서 LLM·에이전트 평가까지 확장** | 전통 ML의 매개변수·지표·모델 파일과 생성형 AI의 프롬프트 버전·트레이스·평가 결과가 한 플랫폼 안에 공존한다. [MLflow 학습 추적](https://mlflow.org/docs/latest/ml/tracking/) · [MLflow 평가](https://www.mlflow.org/llm-evaluation/) | MVP 공통 실행 모델에 학습과 LLM 평가 유형을 둔다. |
| **평가 기준과 입력의 버전 관리** | 프롬프트, 평가 데이터셋, 평가자 버전을 함께 기록해야 결과 변화를 해석할 수 있다. 결과 재현에는 환경과 외부 모델의 상태도 영향을 준다. [MLflow 버전 관리 가이드](https://www.mlflow.org/articles/prompt-dataset-versioning/) | MVP에 버전·원본 링크와 누락 여부를 남긴다. 실험 재실행은 확인 절차와 함께 후속 도입한다. |
| **에이전트 실행 경로와 최종 결과를 함께 평가** | 도구를 사용하는 에이전트는 동일 입력에서도 여러 경로를 따를 수 있다. 결과 검증, 반복 시행, 코드 기반 채점, 모델 채점과 사람 검토를 조합한다. 범용 벤치마크 성적은 팀의 실제 작업 성공률과 별도로 봐야 한다. [Anthropic 에이전트 평가](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) · [Stanford AI Index 2026](https://hai.stanford.edu/ai-index/2026-ai-index-report) | MVP는 결과, 표본 수, 가능하면 실패 사례와 원본을 연결한다. 자동 채점과 CI 평가 기준은 후속이다. |
| **OpenTelemetry 기반 관측성 상호운용** | GenAI 규약은 모델 호출, 에이전트 실행과 도구 호출을 공통 span 속성으로 표현한다. 수집 라이브러리별 지원 차이가 있어 어댑터에서 규약 버전을 기록하고 실제 샘플로 호환성을 확인해야 한다. [OpenTelemetry 에이전트 span 규약](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md) · [라이브러리 적합성 자료](https://github.com/open-telemetry/semantic-conventions-genai/tree/main/reference) | 우선 원본 트레이스 링크를 받는다. 수요 확인 후 OTLP 요약 수집을 추가한다. |
| **AI 개발 도구의 성과를 팀 흐름으로 측정** | DORA는 도구의 효과가 조직의 기존 작업 방식에 따라 증폭된다고 설명한다. 기능 도입 효과는 첫 팀 검토까지 걸린 시간과 근거를 다시 찾는 시간으로 측정한다. [DORA AI 지원 소프트웨어 개발 조사](https://dora.dev/research/2025/dora-report/) | 초기 파일럿부터 기존 흐름 시간과 시제품 흐름 시간을 비교한다. |

MVP 범위, 구현 순서, 데이터 모델과 출시 조건은 [개발 기획서](development-plan.md)에 정리했다.

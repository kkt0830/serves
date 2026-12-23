# Serves 설계도 초안

기존 [개발 기획서](development-plan.md)를 기준으로 한 Windows MVP 설계다. 현재 프로토타입은 브라우저에서 동작하며 아래 설치형 구조는 향후 구현 계획이다.

```mermaid
flowchart LR
  User[사용자] --> UI[React 화면]
  UI --> Commands[Tauri 명령]
  Commands --> Import[파일 검증과 가져오기]
  Commands --> Compare[실행 비교와 조건 검사]
  Commands --> Decision[결정 이력과 반출]
  Import --> DB[(SQLite)]
  Compare --> DB
  Decision --> DB
  Import --> Files[CSV / JSON]
  Decision --> Export[Markdown / CSV / JSON]
```

## 화면과 데이터

프로젝트 개요에서 가설과 최근 결정을 확인한다. 가설에는 성공 기준과 담당자를 두고, 실행 목록에서 CSV·JSON을 가져온다. 비교 화면에서 기준선 하나와 후보 최대 셋을 선택하고, 결정 화면에서 근거와 후속 작업을 남긴다.

```mermaid
erDiagram
  PROJECT ||--o{ HYPOTHESIS : contains
  HYPOTHESIS ||--o{ RUN : contains
  RUN ||--o{ RUN_METRIC : measures
  HYPOTHESIS ||--o{ DECISION : records
  DECISION ||--o{ DECISION_RUN : snapshots
  RUN ||--o{ DECISION_RUN : referenced
```

실행은 출처와 외부 ID를 프로젝트 안에서 고유하게 관리한다. 지표는 단위, 집계 방식, 방향, 표본 수를 가진다. 결정에는 당시 실행과 지표의 스냅샷, 사유, 결정자, 후속 작업을 저장한다.

## 처리 규칙

- 가져오기는 전체 파일을 먼저 검사하고 충돌이 없을 때 트랜잭션으로 저장한다.
- 데이터셋 버전, 분할, 평가 프로토콜과 지표 정의를 확인한다. 누락이나 불일치가 있으면 값을 표시하고 차이 판정을 보류한다.
- 결정 수정은 새 버전으로 기록하고 이전 버전은 유지한다. 최신 버전이 달라졌으면 충돌을 알린다.
- Markdown에는 공유 가능한 근거만 넣고 파일 경로와 자격증명을 제외한다.

## 구현 단계

1. Tauri 프로젝트와 SQLite 마이그레이션, 프로젝트별 데이터 범위를 구축한다.
2. 가져오기 검증과 중복 처리를 구현한다.
3. 비교 규칙과 결정 스냅샷을 구현한다.
4. 반출과 설치, 오프라인 사용을 검증한다.

브라우저 시제품은 localStorage에 저장하므로 SQLite의 트랜잭션과 동시 수정 제어를 검증하지 않는다. 설치형 제품에서는 별도로 구현해야 한다.

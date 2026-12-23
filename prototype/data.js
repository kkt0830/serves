const metricDefinitions = {
  accuracy: ['정답률', '%', 'ratio', 'higher'],
  latency_p95: ['응답 지연 p95', 'ms', 'p95', 'lower'],
  cost: ['요청당 추정 비용', 'USD', 'mean', 'lower'],
  macro_f1: ['Macro F1', '%', 'macro', 'higher'],
  recall_b: ['클래스 B Recall', '%', 'ratio', 'higher'],
  training_time: ['학습 시간', 'min', 'total', 'lower']
};

function demoRun(id, name, type, dataset, version, values, sampleCount, options = {}) {
  return {
    id, name, type, dataset, version, status: options.status || 'completed',
    split: options.split || (type === 'training' ? 'validation' : 'test'),
    protocol: type === 'training' ? 'classifier-eval/v1' : 'human-rubric/v1',
    source: 'demo', externalId: id, commit: options.commit || 'f1c8a52', url: '',
    metrics: Object.entries(values).map(([key, value]) => {
      const [label, unit, aggregation, direction] = metricDefinitions[key];
      return { key, label, value, unit, aggregation, direction, samples: typeof sampleCount === 'object' ? sampleCount[key] : sampleCount };
    })
  };
}

const demos = [
  {
    id: 'rag', name: 'RAG 응답 품질 개선', type: 'llm_eval', sample: true,
    description: '고객 지원 문서를 참고하는 답변의 정확도와 응답 비용을 검토합니다.',
    hypotheses: [{ id: 'rag-review', title: '프롬프트에 근거 인용을 추가하면 정답률이 좋아질까?', owner: '김서현', criteria: '정답률 82% 이상, 응답 지연 p95 850 ms 이하, 요청당 비용 $0.0030 이하', due: '', status: 'review', baselineId: 'rag-1', candidateIds: ['rag-2'], decisions: [], runs: [
      demoRun('rag-1', '기존 프롬프트', 'llm_eval', 'support-qa/v2', 'prompt-v1', { accuracy: 76.5, latency_p95: 720, cost: 0.0021 }, 200),
      demoRun('rag-2', '근거 인용 프롬프트', 'llm_eval', 'support-qa/v2', 'prompt-v2', { accuracy: 84, latency_p95: 805, cost: 0.0026 }, 200, { commit: 'b34e891' }),
      demoRun('rag-3', '검색 범위 확장', 'llm_eval', 'support-qa/v3', 'prompt-v2-wide', { accuracy: 86, latency_p95: 940, cost: 0.0034 }, 200),
      demoRun('rag-4', '긴 문맥 프롬프트', 'llm_eval', 'support-qa/v2', 'prompt-v3', {}, 200, { status: 'failed' })
    ] }]
  },
  {
    id: 'training', name: '분류 모델 학습', type: 'training', sample: true,
    description: '클래스 가중치를 적용한 분류 모델의 성능과 학습 시간을 비교합니다.',
    hypotheses: [{ id: 'class-review', title: '클래스 가중치가 소수 클래스 성능을 개선할까?', owner: '이준호', criteria: 'Macro F1 82% 이상, 클래스 B Recall 72% 이상', due: '', status: 'review', baselineId: 'train-1', candidateIds: ['train-2'], decisions: [], runs: [
      demoRun('train-1', '기존 분류 모델', 'training', 'classify/v4', 'model-v1', { macro_f1: 79, recall_b: 73, training_time: 34 }, { macro_f1: 5000, recall_b: 430, training_time: null }),
      demoRun('train-2', '클래스 가중치 모델', 'training', 'classify/v4', 'model-v2', { macro_f1: 83.5, recall_b: 69, training_time: 42 }, { macro_f1: 5000, recall_b: 430, training_time: null }, { commit: 'c813a53' })
    ] }]
  }
];

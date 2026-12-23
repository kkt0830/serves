const runTypes = { llm_eval: 'LLM 평가', training: '모델 학습' };
const runStatuses = { completed: '완료', failed: '실패' };
const hypothesisStatuses = { draft: '초안', running: '실험 중', review: '검토 요청', decided: '결정 완료' };
const verdicts = { adopt: '채택', hold: '보류', reject: '기각' };

function comparisonIssues(baseline, candidate) {
  const conditions = { type: '실행 유형', dataset: '데이터셋 버전', split: '평가 분할', protocol: '평가 프로토콜' };
  const issues = Object.entries(conditions).flatMap(([key, label]) => {
    if (!baseline[key] || !candidate[key]) return [`${label} 누락`];
    return baseline[key] === candidate[key] ? [] : [`${label} 다름`];
  });
  if (baseline.status !== 'completed' || candidate.status !== 'completed') issues.push('실패 실행 포함');
  return issues;
}

function compareMetrics(baseline, candidate) {
  const conditions = comparisonIssues(baseline, candidate);
  const metricKeys = new Set([...baseline.metrics, ...candidate.metrics].map(metric => metric.key));
  return Array.from(metricKeys, key => {
    const base = baseline.metrics.find(metric => metric.key === key);
    const next = candidate.metrics.find(metric => metric.key === key);
    let issue = '';
    if (base?.value == null || next?.value == null) issue = '미수집 지표';
    else if (conditions.length) issue = '공통 조건 확인 필요';
    else if (['label', 'unit', 'aggregation', 'direction'].some(field => base[field] !== next[field])) issue = '지표 정의 불일치';
    const difference = issue ? null : next.value - base.value;
    return {
      key, label: (base || next).label, base, next, issue, difference,
      favorable: difference && (base.direction === 'higher' ? difference > 0 : difference < 0),
      relative: difference === null || base.value === 0 ? null : difference / Math.abs(base.value) * 100
    };
  });
}

function parseCsv(input) {
  const rows = [];
  let row = [], value = '', quoted = false, closed = false;
  const pushValue = () => { row.push(value); value = ''; closed = false; };
  const pushRow = () => { pushValue(); rows.push(row); row = []; };
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted) {
      if (character === '"' && input[index + 1] === '"') { value += '"'; index += 1; }
      else if (character === '"') { quoted = false; closed = true; }
      else value += character;
    } else if (character === ',') pushValue();
    else if (character === '\r' || character === '\n') {
      pushRow();
      if (character === '\r' && input[index + 1] === '\n') index += 1;
    } else if (character === '"' && !value && !closed) quoted = true;
    else if (closed || character === '"') throw new Error(`CSV 레코드 ${rows.length + 1}행의 따옴표를 확인하세요.`);
    else value += character;
  }
  if (quoted) throw new Error('CSV에서 닫히지 않은 따옴표가 있습니다.');
  if (row.length || value || closed) pushRow();
  return rows;
}

const csvFields = ['externalId', 'name', 'type', 'status', 'dataset', 'split', 'protocol', 'version', 'source', 'commit', 'url', 'metricKey', 'metricLabel', 'value', 'unit', 'aggregation', 'direction', 'samples'];
const runFields = csvFields.slice(0, 11);
const detailFields = ['dataset', 'split', 'protocol', 'version', 'commit', 'url'];
const property = (object, key) => Object.hasOwn(object, key) ? object[key] : undefined;

function runsFromCsv(input) {
  const [header, ...rows] = parseCsv(input);
  if (!header || new Set(header).size !== header.length || !['externalId', 'name', 'type', 'source'].every(key => header.includes(key))) {
    throw new Error('CSV 첫 행에 externalId, name, type, source 열을 한 번씩 넣으세요.');
  }
  const runs = new Map();
  rows.forEach((row, index) => {
    if (row.every(value => !value.trim())) return;
    if (row.length !== header.length) throw new Error(`CSV 레코드 ${index + 2}행의 열 개수가 헤더와 다릅니다.`);
    const data = Object.fromEntries(header.map((key, col) => [key, row[col].trim()]));
    const fields = Object.fromEntries(runFields.map(key => [key, property(data, key) ?? '']));
    const key = JSON.stringify([fields.source, fields.externalId]);
    const run = runs.get(key) || { ...fields, metrics: [], row: index + 2 };
    if (runFields.some(field => run[field] !== fields[field])) throw new Error(`CSV 레코드 ${index + 2}행의 실행 정보가 같은 ID의 이전 행과 다릅니다.`);
    const metric = { key: data.metricKey, label: data.metricLabel, value: data.value, unit: data.unit, aggregation: data.aggregation, direction: data.direction, samples: data.samples };
    if (Object.values(metric).some(Boolean)) run.metrics.push(metric);
    runs.set(key, run);
  });
  return Array.from(runs.values());
}

function cleanText(value, name, maxLength, required = false) {
  if (value == null) value = '';
  if (typeof value !== 'string' || value.length > maxLength || (required && !value.trim())) throw new Error(`${name} 필드를 확인하세요. 최대 ${maxLength}자입니다.`);
  return value.trim();
}

function cleanNumber(input, name, integer = false) {
  if (input == null || input === '') return null;
  const number = typeof input === 'number' || (typeof input === 'string' && /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(input.trim())) ? Number(input) : NaN;
  if (!Number.isFinite(number) || Math.abs(number) > 1e15 || (integer && (!Number.isSafeInteger(number) || number < 0))) throw new Error(`${name}에 유효한 숫자를 입력하세요.`);
  return number;
}

function httpsUrl(value) {
  if (!value) return '';
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('원본 링크는 인증 정보가 없는 HTTPS 주소여야 합니다.');
  return url.href;
}

function normalizeRun(run, type) {
  if (!run || typeof run !== 'object' || run.type !== type) throw new Error(`실행 유형은 프로젝트 유형(${type})과 같아야 합니다.`);
  const cleaned = { type };
  for (const key of ['externalId', 'name', 'source']) cleaned[key] = cleanText(run[key], key, 120, true);
  for (const key of detailFields) cleaned[key] = cleanText(run[key], key, key === 'url' ? 1000 : 120);
  try { cleaned.url = httpsUrl(cleaned.url); }
  catch { throw new Error('원본 링크는 인증 정보가 없는 HTTPS 주소여야 합니다.'); }
  cleaned.status = run.status || 'completed';
  if (!Object.hasOwn(runStatuses, cleaned.status)) throw new Error('status는 completed 또는 failed여야 합니다.');
  if (!Array.isArray(run.metrics) || run.metrics.length > 40) throw new Error('metrics는 최대 40개의 지표 배열이어야 합니다.');
  const keys = new Set();
  cleaned.metrics = run.metrics.map(metric => {
    if (!metric || typeof metric !== 'object') throw new Error('지표를 객체로 입력하세요.');
    const key = cleanText(metric.key, 'metricKey', 80, true);
    if (keys.has(key)) throw new Error(`중복된 지표 키 ${key}`);
    keys.add(key);
    if (!['higher','lower'].includes(metric.direction)) throw new Error(`${key}의 개선 방향은 higher 또는 lower여야 합니다.`);
    return { key, label: cleanText(metric.label, 'metricLabel', 100, true), value: cleanNumber(metric.value, `${key}의 값`), unit: cleanText(metric.unit, 'unit', 24, true), aggregation: cleanText(metric.aggregation, 'aggregation', 40, true), direction: metric.direction, samples: cleanNumber(metric.samples, `${key}의 표본 수`, true) };
  }).sort((first, second) => first.key.localeCompare(second.key));
  return cleaned;
}

function validateImport(input, fileName, type, projectRuns, targetId) {
  const content = input.replace(/^\uFEFF/, '');
  let incoming;
  if (/\.csv$/i.test(fileName)) incoming = runsFromCsv(content);
  else if (/\.json$/i.test(fileName)) {
    try { incoming = JSON.parse(content); }
    catch { throw new Error('JSON 문법을 확인하세요.'); }
    if (incoming?.schemaVersion !== 1) throw new Error('JSON의 schemaVersion은 1이어야 합니다.');
    incoming = incoming.runs;
  } else throw new Error('CSV 또는 JSON 파일을 선택하세요.');
  if (!Array.isArray(incoming) || !incoming.length || incoming.length > 1000) throw new Error('파일에 실행을 1건에서 1,000건까지 넣으세요.');
  const identity = run => JSON.stringify([run.source, run.externalId]);
  const byId = new Map(projectRuns.map(({ run, hypothesisId }) => [identity(run), { run, hypothesisId }]));
  const additions = [], errors = [];
  let duplicates = 0;
  incoming.forEach((entry, index) => {
    try {
      const run = normalizeRun(entry, type);
      const key = identity(run);
      const prior = byId.get(key);
      if (!prior) {
        additions.push(run);
        byId.set(key, { run, hypothesisId: targetId });
      } else if (prior.hypothesisId !== targetId) throw new Error('이 실행 ID는 프로젝트 안의 다른 가설에 연결되어 있습니다.');
      else if (JSON.stringify(normalizeRun(prior.run, type)) !== JSON.stringify(run)) throw new Error('같은 출처와 실행 ID에 다른 내용이 있습니다.');
      else duplicates += 1;
    } catch (error) { errors.push(`${/\.csv$/i.test(fileName) ? `CSV 레코드 ${entry.row}행` : `JSON 실행 ${index + 1}번째`} — ${error.message}`); }
  });
  return { additions, duplicates, errors };
}

function csvExport(runs) {
  const quote = value => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^\s*[=+\-@]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  return [csvFields.join(','), ...runs.flatMap(run => (run.metrics.length ? run.metrics : [{}]).map(metric => {
    return [...runFields.map(key => run[key]), metric.key, metric.label, ...csvFields.slice(13).map(key => metric[key])].map(quote).join(',');
  }))].join('\r\n');
}

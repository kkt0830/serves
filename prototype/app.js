'use strict';

const storageKey = 'serves.demo.v1';
const viewNames = { overview: '프로젝트 개요', hypotheses: '가설', runs: '실행 기록', compare: '기준선 비교', history: '결정 이력' };
const content = document.getElementById('content');
const dialog = document.getElementById('dialog');
const notice = document.getElementById('notification');
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const identifier = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
let notificationTimer;
let state;
let view = 'compare';
let importPreview = null;

try {
  state = JSON.parse(localStorage.getItem(storageKey));
} catch { state = null; }
state ??= { projectId: demos[0].id, hypothesisId: demos[0].hypotheses[0].id, projects: structuredClone(demos) };

const project = () => state.projects.find(item => item.id === state.projectId) || state.projects[0];
const hypothesis = () => project().hypotheses.find(item => item.id === state.hypothesisId) || project().hypotheses[0];
const projectRuns = () => project().hypotheses.flatMap(item => item.runs.map(run => ({ run, hypothesisId: item.id })));

function notify(message) {
  notice.textContent = message;
  clearTimeout(notificationTimer);
  notificationTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
}

function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    if (message) notify(message);
  } catch { notify('브라우저 저장 공간을 사용할 수 없습니다. 현재 탭에서 편집을 계속할 수 있습니다.'); }
}

function chip(key, labels) {
  return `<span class="chip ${escapeHtml(key)}">${escapeHtml(labels[key])}</span>`;
}

function heading(title, description, action = '', subtitle = '') {
  return `<div class="page-heading"><div>${subtitle ? `<div class="eyebrow">${escapeHtml(subtitle)}</div>` : ''}<h1>${escapeHtml(title)}</h1>${description ? `<p>${escapeHtml(description)}</p>` : ''}</div>${action}</div>`;
}

function decimal(value, unit) {
  if (unit === 'USD') return value.toFixed(4);
  return new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 6 }).format(value);
}

function formatValue(metric) {
  if (metric?.value == null) return '미수집';
  if (metric.unit === 'USD') return `$${decimal(metric.value, 'USD')}`;
  const unit = metric.unit === '%' ? '%' : ` ${metric.unit}`;
  return `${decimal(metric.value, metric.unit)}${unit}`;
}

function formatDelta(row) {
  if (row.difference === null) return '—';
  const unit = row.base.unit === '%' ? '%p' : row.base.unit;
  const sign = row.difference > 0 ? '+' : row.difference < 0 ? '−' : '';
  const amount = decimal(Math.abs(row.difference), unit);
  return unit === 'USD' ? `${sign}$${amount}` : `${sign}${amount}${unit === '%p' ? '' : ' '}${unit}`;
}

const deltaClass = row => row.difference ? (row.favorable ? 'good' : 'bad') : '';

function reference(run) {
  return [run.version, run.commit ? `Git ${run.commit}` : '', run.url].filter(Boolean).join(' / ') || '버전 정보 없음';
}

function selection(item) {
  const baseline = item.runs.find(run => run.id === item.baselineId);
  const candidates = item.candidateIds.map(id => item.runs.find(run => run.id === id)).filter(run => run && run !== baseline);
  return { baseline, candidates };
}

function comparePanel(item, baseline, candidates) {
  const option = run => `<option value="${escapeHtml(run.id)}" ${run === baseline ? 'selected' : ''}>${escapeHtml(run.name)}</option>`;
  const options = item.runs.filter(run => run !== baseline).map(run => `<label><input type="checkbox" data-candidate="${escapeHtml(run.id)}" ${candidates.includes(run) ? 'checked' : ''}> ${escapeHtml(run.name)}</label>`).join('');
  const conditionLines = baseline && candidates.length ? candidates.map(run => {
    const issues = comparisonIssues(baseline, run);
    return `<div class="condition ${issues.length ? 'warn' : ''}"><span aria-hidden="true">${issues.length ? '⚠' : '✓'}</span><span>${candidates.length > 1 ? `<strong>${escapeHtml(run.name)} </strong>` : ''}${issues.length ? escapeHtml(issues.join(', ')) : `공통 조건 일치 · ${escapeHtml([run.dataset, run.split, run.protocol].join(' / '))}`}</span></div>`;
  }).join('') : '';

  return `<section class="panel" aria-labelledby="comparison-selector"><div class="panel-header"><h2 id="comparison-selector">비교 대상</h2><span class="muted small">후보 최대 3개</span></div>
    <div class="fields"><label class="field"><span>기준선 실행</span><select id="baseline"><option value="">기준선 선택</option>${item.runs.map(option).join('')}</select></label>
    <label class="field"><span>검토할 가설</span><select id="hypothesis-select">${project().hypotheses.map(entry => `<option value="${escapeHtml(entry.id)}" ${entry === item ? 'selected' : ''}>${escapeHtml(entry.title)}</option>`).join('')}</select></label></div>
    <div class="run-options" role="group" aria-label="후보 실행">${options || '<span class="muted small">실행을 가져와 후보를 추가하세요.</span>'}</div>${conditionLines}</section>`;
}

function metricPanel(baseline, candidate, single) {
  const rows = compareMetrics(baseline, candidate);
  const highlights = rows.filter(row => row.difference !== null).slice(0, 3);
  return `<section class="panel"><div class="panel-header"><h2>${single ? '지표 비교' : escapeHtml(candidate.name)}</h2><span class="muted small">${escapeHtml(candidate.version || '후보 버전 미입력')}</span></div>
    <div class="note">${escapeHtml(baseline.name)} (${escapeHtml(reference({ ...baseline, url: '' }))}) → ${escapeHtml(candidate.name)} (${escapeHtml(reference({ ...candidate, url: '' }))})</div>
    ${highlights.length ? `<div class="metrics-row">${highlights.map(row => `<div class="metric-summary"><span class="metric-label">${escapeHtml(row.label)}</span><strong class="delta ${deltaClass(row)}">${escapeHtml(formatDelta(row))}</strong><small>${escapeHtml(formatValue(row.base))} → ${escapeHtml(formatValue(row.next))}</small></div>`).join('')}</div>` : ''}
    ${rows.length ? `<div class="table-wrap"><table class="comparison-table"><thead><tr><th scope="col">지표</th><th scope="col" class="num">기준선</th><th scope="col" class="num">후보</th><th scope="col" class="num">차이</th></tr></thead><tbody>${rows.map(row => `<tr><td><strong>${escapeHtml(row.label)}</strong><small>${escapeHtml([(row.base || row.next).aggregation, (row.base || row.next).direction === 'higher' ? '높을수록 좋음' : '낮을수록 좋음'].join(' / '))}</small></td><td class="num">${escapeHtml(formatValue(row.base))}${row.base?.samples != null ? `<small>n=${escapeHtml(decimal(row.base.samples))}</small>` : ''}</td><td class="num">${escapeHtml(formatValue(row.next))}${row.next?.samples != null ? `<small>n=${escapeHtml(decimal(row.next.samples))}</small>` : ''}</td><td class="num"><span class="delta ${deltaClass(row)}">${escapeHtml(formatDelta(row))}</span>${row.issue ? `<small>${escapeHtml(row.issue)}</small>` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">두 실행에 수집한 지표가 없습니다.</p>'}</section>`;
}

function decisionPanel(item, baseline, candidates) {
  const last = item.decisions.at(-1);
  return `<section class="panel decision-panel"><div class="panel-header"><h2>검토 결정</h2>${last ? chip(last.verdict, verdicts) : chip(item.status, hypothesisStatuses)}</div>
    <form id="decision-form" class="decision-form"><fieldset><legend class="field-label">결정 상태</legend><div class="status-options">${Object.entries(verdicts).map(([key, label]) => `<label><input required type="radio" name="verdict" value="${key}">${label}</label>`).join('')}</div></fieldset>
    <label class="field"><span>판단 근거</span><textarea name="reason" rows="3" required maxlength="600" placeholder="어떤 기준을 충족했는지 기록하세요."></textarea></label>
    <div class="fields"><label class="field"><span>결정자</span><input name="reviewer" required maxlength="60" value="${escapeHtml(item.owner)}"></label><label class="field"><span>후속 담당자</span><input name="assignee" maxlength="60" placeholder="선택"></label></div>
    <label class="field"><span>다음 작업</span><input name="next" maxlength="180" placeholder="예: 실패 사례 20건 재검토"></label>
    <button class="button full" ${baseline && candidates.length ? '' : 'disabled'}>결정 ${last ? '새 버전' : ''} 저장</button></form>
    <button class="button secondary full" data-action="markdown" ${last ? '' : 'disabled'}>↓ Markdown 내보내기</button></section>`;
}

function compareView() {
  const item = hypothesis();
  const title = heading(project().name, project().description, '', `${runTypes[project().type]}${project().sample ? ' 샘플' : ''}`);
  if (!item) return `${title}<section class="panel"><p class="empty">비교할 가설을 먼저 추가하세요.</p><button class="button" data-action="new-hypothesis">가설 추가</button></section>`;
  const { baseline, candidates } = selection(item);
  return `${title}<div class="question"><span class="question-symbol" aria-hidden="true">◇</span><div><strong>${escapeHtml(item.title)}</strong><p>성공 기준 · ${escapeHtml(item.criteria)}</p></div></div>
    <div class="comparison-grid"><div class="stack">${comparePanel(item, baseline, candidates)}${baseline && candidates.length ? candidates.map(run => metricPanel(baseline, run, candidates.length === 1)).join('') : '<section class="panel"><p class="empty">기준선과 후보를 선택하면 지표를 비교할 수 있습니다.</p></section>'}</div>${decisionPanel(item, baseline, candidates)}</div>`;
}

function overviewView() {
  const entries = project().hypotheses;
  const decisions = entries.flatMap(item => item.decisions).sort((first, second) => second.time.localeCompare(first.time));
  return `${heading(project().name, project().description, '<button class="button" data-action="new-hypothesis">＋ 가설 추가</button>', runTypes[project().type])}
    <div class="stack"><div class="cards">${[[entries.length, '가설'], [projectRuns().length, '실행 기록'], [decisions.length, '결정 버전']].map(([value, label]) => `<div class="panel"><span>${label}</span><strong class="number">${value}</strong></div>`).join('')}</div>
    <section class="panel"><div class="panel-header"><h2>최근 결정</h2><button class="button text compact" data-view="history">결정 이력</button></div>${decisions.length ? decisions.slice(0, 3).map(decision => `<div class="list-item"><div><h3>${escapeHtml(decision.hypothesisTitle)}</h3><p>${escapeHtml(decision.reason)}</p>${decision.next ? `<p class="muted">다음 작업 · ${escapeHtml(decision.next)} ${decision.assignee ? `(${escapeHtml(decision.assignee)})` : ''}</p>` : ''}</div>${chip(decision.verdict, verdicts)}</div>`).join('') : '<p class="empty">아직 저장된 결정이 없습니다.</p>'}</section></div>`;
}

function hypothesesView() {
  return `${heading('가설', project().name, '<button class="button" data-action="new-hypothesis">＋ 가설 추가</button>')}
    <section class="panel"><div class="panel-header"><h2>프로젝트 가설</h2><input class="search" type="search" id="hypothesis-search" aria-label="가설 검색" placeholder="가설 제목, 담당자, 상태 검색"></div>
    ${project().hypotheses.map(item => `<div class="list-item filterable"><div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.criteria)}</p><p class="muted small">${escapeHtml([item.owner, item.due, `실행 ${item.runs.length}건`, hypothesisStatuses[item.status]].filter(Boolean).join(' / '))}</p></div><div class="actions"><button class="button secondary compact" data-action="edit-hypothesis" data-id="${escapeHtml(item.id)}">편집</button><button class="button secondary compact" data-action="open-hypothesis" data-id="${escapeHtml(item.id)}">비교 열기</button></div></div>`).join('') || '<p class="empty">아직 등록된 가설이 없습니다.</p>'}</section>`;
}

function runsView() {
  const entries = projectRuns();
  return `${heading('실행 기록', project().name, '<div class="actions"><button class="button secondary" data-action="export-csv">CSV 반출</button><button class="button secondary" data-action="export-json">JSON 반출</button><button class="button" data-action="manual-run">＋ 수동 등록</button></div>')}
    <section class="panel"><div class="panel-header"><h2>실행 ${entries.length}건</h2><input class="search" type="search" id="run-search" aria-label="실행 검색" placeholder="이름, 상태, 데이터셋 검색"></div>
    ${entries.length ? `<div class="table-wrap"><table class="list-table"><thead><tr><th>실행</th><th>데이터셋과 분할</th><th>평가 프로토콜</th><th>상태</th><th>원본</th></tr></thead><tbody>${entries.map(({ run }) => `<tr class="filterable"><td><strong>${escapeHtml(run.name)}</strong><small>${escapeHtml([run.version, run.commit, run.source].filter(Boolean).join(' / '))}</small></td><td>${escapeHtml(run.dataset || '미입력')}<small>${escapeHtml(run.split || '미입력')}</small></td><td>${escapeHtml(run.protocol || '미입력')}</td><td>${chip(run.status, runStatuses)}</td><td>${run.url ? `<a href="${escapeHtml(run.url)}" target="_blank" rel="noopener noreferrer">열기 ↗</a>` : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">CSV·JSON 파일을 가져오거나 실행을 수동 등록하세요.</p>'}</section>`;
}

function historyView() {
  const all = project().hypotheses.flatMap(item => item.decisions.map(decision => ({ item, decision }))).sort((first, second) => second.decision.time.localeCompare(first.decision.time));
  return `${heading('결정 이력', project().name)}<section class="panel"><div class="panel-header"><h2>결정 ${all.length}건</h2><input class="search" type="search" id="history-search" aria-label="결정 검색" placeholder="가설, 사유, 결정 상태 검색"></div>${all.map(({ item, decision }) => `<div class="list-item filterable"><div><h3>${escapeHtml(decision.hypothesisTitle)} ${chip(decision.verdict, verdicts)}</h3><p>${escapeHtml(decision.reason)}</p><details class="history-details"><summary>비교 스냅샷 · v${decision.version}</summary><p>${escapeHtml(decision.baseline.name)} → ${escapeHtml(decision.candidates.map(run => run.name).join(', '))}</p>${decision.comparisons.map(comparison => `<p>${escapeHtml(comparison.candidate.name)} · ${escapeHtml(comparison.rows.map(row => `${row.label} ${formatValue(row.base)} → ${formatValue(row.next)} (${row.issue || formatDelta(row)})`).join(' / '))}</p>`).join('')}</details><p class="muted small">${escapeHtml(decision.reviewer)} / ${escapeHtml(new Date(decision.time).toLocaleString('ko-KR'))}${decision.next ? ` / 다음 작업 ${escapeHtml(decision.next)}${decision.assignee ? ` (${escapeHtml(decision.assignee)})` : ''}` : ''}</p></div><button class="button secondary compact" data-action="markdown" data-id="${escapeHtml(item.id)}" data-version="${decision.version}">↓ Markdown</button></div>`).join('') || '<p class="empty">기준선 비교 화면에서 결정을 저장하세요.</p>'}</section>`;
}

function render() {
  document.getElementById('projects').innerHTML = state.projects.map(item => `<button class="side-button" data-project="${escapeHtml(item.id)}" aria-current="${item === project()}"><span class="project-dot ${escapeHtml(item.type)}" aria-hidden="true"></span>${escapeHtml(item.name)}</button>`).join('');
  for (const button of document.querySelectorAll('nav [data-view]')) button.setAttribute('aria-current', String(button.dataset.view === view));
  document.getElementById('breadcrumb').innerHTML = `<span>${escapeHtml(project().name)}</span><span class="slash" aria-hidden="true">/</span><strong>${viewNames[view]}</strong>`;
  content.innerHTML = { overview: overviewView, hypotheses: hypothesesView, runs: runsView, compare: compareView, history: historyView }[view]();
}

function textField(label, name, attributes = '', value = '') {
  return `<label class="field"><span>${label}</span><input name="${name}" ${attributes} value="${escapeHtml(value)}"></label>`;
}

function selectField(label, name, options, value = '') {
  return `<label class="field"><span>${label}</span><select name="${name}" required>${Object.entries(options).map(([key, text]) => `<option value="${escapeHtml(key)}" ${key === value ? 'selected' : ''}>${escapeHtml(text)}</option>`).join('')}</select></label>`;
}

function openDialog(title, kind, body, submitLabel) {
  importPreview = null;
  dialog.innerHTML = `<div class="panel-header"><h2 id="dialog-title">${title}</h2><button class="button secondary compact" type="button" data-action="close">닫기</button></div><form data-form="${kind}">${body}<div id="form-error" role="alert"></div><div class="actions"><button class="button">${submitLabel}</button>${kind === 'import' ? '<button class="button secondary" type="button" data-action="commit-import" disabled>검증한 실행 저장</button>' : ''}</div></form>`;
  dialog.showModal();
}

function openHypothesis(item) {
  openDialog(item ? '가설 편집' : '가설 추가', 'hypothesis', `
    <input type="hidden" name="id" value="${escapeHtml(item?.id)}">
    ${textField('검증 질문', 'title', 'required maxlength="150"', item?.title)}
    ${textField('성공 기준', 'criteria', 'required maxlength="240"', item?.criteria)}
    <div class="fields">${textField('담당자', 'owner', 'required maxlength="60"', item?.owner)}${textField('기한', 'due', 'type="date"', item?.due)}</div>
    ${selectField('상태', 'status', hypothesisStatuses, item?.status || 'draft')}`, '가설 저장');
}

function openRunForm(kind) {
  const item = hypothesis();
  if (!item) { openHypothesis(); return; }
  const targets = Object.fromEntries(project().hypotheses.map(entry => [entry.id, entry.title]));
  const target = selectField('연결할 가설', 'hypothesisId', targets, item.id);
  if (kind === 'import') {
    openDialog('실행 가져오기', kind, `${target}<p class="small muted">CSV 또는 JSON, 최대 2 MB. 비교 조건이 비어 있으면 결과를 나란히 표시하고 차이 계산을 보류합니다.</p><label class="field"><span>실행 파일</span><input name="file" type="file" accept=".csv,.json" required></label><div id="import-results" class="small" aria-live="polite"></div>`, '검증');
    return;
  }
  const metricOptions = { '': '지표 없이 저장', ...Object.fromEntries(Object.entries(metricDefinitions).map(([key, definition]) => [key, `${definition[0]} (${definition[1]})`])) };
  openDialog('실행 수동 등록', kind, `${target}${textField('실행 이름', 'name', 'required maxlength="120"')}
    <div class="fields">${textField('데이터셋 버전', 'dataset', 'maxlength="120"')}${textField('평가 분할', 'split', 'maxlength="120"')}${textField('평가 프로토콜', 'protocol', 'maxlength="120"')}${textField('모델 또는 프롬프트 버전', 'version', 'maxlength="120"')}${textField('Git 커밋', 'commit', 'maxlength="120"')}${selectField('실행 상태', 'status', runStatuses)}</div>
    ${textField('원본 HTTPS 링크', 'url', 'type="url" maxlength="1000"')}
    <div class="fields"><label class="field"><span>지표</span><select name="metric">${Object.entries(metricOptions).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>${textField('측정값', 'value', 'type="number" step="any"')}${textField('표본 수', 'samples', 'type="number" min="0" step="1"')}</div>`, '실행 저장');
}

function changeProject(id) {
  state.projectId = id;
  state.hypothesisId = project().hypotheses[0]?.id;
  view = project().hypotheses.length ? 'compare' : 'overview';
  save();
  render();
}

function changeHypothesis(id) {
  state.hypothesisId = id;
  view = 'compare';
  save();
  render();
}

function storeRuns(item, incoming) {
  const runs = incoming.map(run => ({ ...run, id: identifier() }));
  item.runs.push(...runs);
  if (!item.baselineId && runs.length) item.baselineId = runs[0].id;
  if (!item.candidateIds.length) item.candidateIds = runs.filter(run => run.id !== item.baselineId).slice(0, 1).map(run => run.id);
  save(`실행 ${runs.length}건을 저장했습니다.`);
  dialog.close();
  state.hypothesisId = item.id;
  view = 'runs';
  render();
}

function download(name, mime, data) {
  const url = URL.createObjectURL(new Blob([data], { type: `${mime};charset=utf-8` }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeMarkdown(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/[&<>]/g, value => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[value]).replace(/[\\`*_{}\[\]()#!|~]/g, '\\$&');
}

function markdownReport(decision) {
  const line = (title, value) => `- ${title} ${safeMarkdown(value)}`;
  const sections = [`# ${safeMarkdown(decision.hypothesisTitle)}`, '',
    line('프로젝트', decision.projectName), line('결정', `${verdicts[decision.verdict]} (v${decision.version})`), line('결정자', decision.reviewer), line('기록 시각 (UTC)', decision.time), line('성공 기준', decision.criteria), line('판단 근거', decision.reason)];
  if (decision.next) sections.push(line('다음 작업', decision.next));
  if (decision.assignee) sections.push(line('후속 담당자', decision.assignee));
  sections.push('', '## 비교 조건', '');
  for (const run of [decision.baseline, ...decision.candidates]) {
    sections.push(line('실행', [run.name, runStatuses[run.status], run.dataset, run.split, run.protocol, run.version, run.commit].filter(Boolean).join(' / ')));
    if (run.url) {
      const url = new URL(run.url);
      url.search = '';
      url.hash = '';
      sections.push(`  - [원본 열기](<${url.href}>)`);
    }
  }
  for (const comparison of decision.comparisons) {
    sections.push('', `### ${safeMarkdown(comparison.candidate.name)}`, '');
    if (comparison.issues.length) sections.push(line('비교 경고', comparison.issues.join(', ')), '');
    sections.push('| 지표 | 기준선 | 후보 | 차이 |', '| --- | ---: | ---: | --- |');
    for (const row of comparison.rows) {
      const value = metric => `${formatValue(metric)}${metric?.samples != null ? ` (n=${metric.samples})` : ''}`;
      const cells = [row.label, value(row.base), value(row.next), row.issue || formatDelta(row)];
      sections.push(`| ${cells.map(safeMarkdown).join(' | ')} |`);
    }
  }
  return `${sections.join('\n')}\n`;
}

function exportMarkdown(id, version) {
  const item = id ? project().hypotheses.find(entry => entry.id === id) : hypothesis();
  const decision = version ? item?.decisions.find(entry => entry.version === Number(version)) : item?.decisions.at(-1);
  if (decision) download(`serves-decision-v${decision.version}.md`, 'text/markdown', markdownReport(decision));
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { view: targetView, project: projectId, action, id, version } = button.dataset;
  if (targetView) { view = targetView; render(); }
  if (projectId) changeProject(projectId);
  if (action === 'new-project') openDialog('새 프로젝트', 'project', `${textField('프로젝트 이름', 'name', 'required maxlength="80"')}${selectField('실행 유형', 'type', runTypes)}${textField('설명', 'description', 'maxlength="180"')}`, '프로젝트 만들기');
  if (action === 'new-hypothesis') openHypothesis();
  if (action === 'edit-hypothesis') openHypothesis(project().hypotheses.find(entry => entry.id === id));
  if (action === 'open-hypothesis') changeHypothesis(id);
  if (action === 'import' || action === 'manual-run') openRunForm(action);
  if (action === 'close') dialog.close();
  if (action === 'markdown') exportMarkdown(id, version);
  if (action === 'export-json' || action === 'export-csv') {
    const runs = projectRuns().map(({ run }) => normalizeRun(run, project().type));
    if (action === 'export-json') download('serves-runs.json', 'application/json', JSON.stringify({ schemaVersion: 1, runs }, null, 2));
    else download('serves-runs.csv', 'text/csv', `\uFEFF${csvExport(runs)}`);
  }
  if (action === 'commit-import' && importPreview?.additions.length && !importPreview.errors.length) {
    const item = project().hypotheses.find(entry => entry.id === importPreview.targetId);
    if (item) storeRuns(item, importPreview.additions);
  }
});

document.addEventListener('input', event => {
  if (event.target.type !== 'search') return;
  const query = event.target.value.trim().toLocaleLowerCase();
  for (const item of content.querySelectorAll('.filterable')) item.hidden = !item.textContent.toLocaleLowerCase().includes(query);
});

document.addEventListener('change', event => {
  const control = event.target;
  if (dialog.contains(control) && dialog.querySelector('[data-form="import"]')) {
    importPreview = null;
    dialog.querySelector('#import-results').textContent = '';
    dialog.querySelector('#form-error').textContent = '';
    dialog.querySelector('[data-action="commit-import"]').disabled = true;
  }
  if (control.id === 'hypothesis-select') { changeHypothesis(control.value); return; }
  if (control.id !== 'baseline' && !control.dataset.candidate) return;
  const item = hypothesis();
  const form = document.getElementById('decision-form');
  const draft = new FormData(form);
  if (control.id === 'baseline') {
    item.baselineId = control.value;
    item.candidateIds = item.candidateIds.filter(id => id !== control.value);
  } else if (control.checked && item.candidateIds.length === 3) {
    control.checked = false;
    notify('후보는 최대 3개까지 선택할 수 있습니다.');
    return;
  } else if (control.checked) item.candidateIds.push(control.dataset.candidate);
  else item.candidateIds = item.candidateIds.filter(id => id !== control.dataset.candidate);
  save();
  render();
  const updatedForm = document.getElementById('decision-form');
  for (const [name, value] of draft) {
    const field = updatedForm.elements.namedItem(name);
    if (field) field.value = value;
  }
  if (control.id) document.getElementById(control.id)?.focus();
  else [...content.querySelectorAll('[data-candidate]')].find(input => input.dataset.candidate === control.dataset.candidate)?.focus();
});

document.addEventListener('submit', async event => {
  const form = event.target;
  if (form.id !== 'decision-form' && !form.dataset.form) return;
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  for (const key of Object.keys(fields)) if (typeof fields[key] === 'string') fields[key] = fields[key].trim();

  if (form.id === 'decision-form') {
    const item = hypothesis();
    const { baseline, candidates } = selection(item);
    if (!baseline || !candidates.length || !Object.hasOwn(verdicts, fields.verdict) || !fields.reason || !fields.reviewer) { notify('비교 대상과 결정 상태, 사유, 결정자를 입력하세요.'); return; }
    item.decisions.push(structuredClone({ ...fields, version: (item.decisions.at(-1)?.version || 0) + 1, time: new Date().toISOString(), projectName: project().name, hypothesisTitle: item.title, criteria: item.criteria, baseline, candidates, comparisons: candidates.map(run => ({ candidate: run, issues: comparisonIssues(baseline, run), rows: compareMetrics(baseline, run) })) }));
    item.status = 'decided';
    save('결정과 비교 근거를 저장했습니다.');
    render();
    return;
  }

  const error = dialog.querySelector('#form-error');
  error.textContent = '';
  try {
    if (form.dataset.form === 'project') {
      if (!fields.name) throw new Error('프로젝트 이름을 입력하세요.');
      const id = identifier();
      state.projects.push({ id, ...fields, hypotheses: [] });
      dialog.close();
      changeProject(id);
    } else if (form.dataset.form === 'hypothesis') {
      if (!fields.title || !fields.criteria || !fields.owner) throw new Error('검증 질문과 성공 기준, 담당자를 입력하세요.');
      const item = project().hypotheses.find(entry => entry.id === fields.id);
      if (item) Object.assign(item, fields);
      else project().hypotheses.push({ ...fields, id: identifier(), runs: [], decisions: [], baselineId: '', candidateIds: [] });
      save('가설을 저장했습니다.');
      dialog.close();
      view = 'hypotheses';
      render();
    } else {
      const item = project().hypotheses.find(entry => entry.id === fields.hypothesisId);
      if (form.dataset.form === 'manual-run') {
        const definition = metricDefinitions[fields.metric];
        const metrics = definition ? [{ key: fields.metric, label: definition[0], unit: definition[1], aggregation: definition[2], direction: definition[3], value: fields.value, samples: fields.samples }] : [];
        storeRuns(item, [normalizeRun({ ...fields, source: 'manual', externalId: identifier(), type: project().type, metrics }, project().type)]);
      } else {
        const file = fields.file;
        const type = project().type;
        if (!file?.size || file.size > 2_000_000) throw new Error('비어 있지 않은 2 MB 이하의 파일을 선택하세요.');
        const check = await file.text();
        if (!dialog.open || !dialog.contains(form) || form.elements.file.files[0] !== file && form.elements.file.files[0]?.name !== file.name || form.elements.hypothesisId.value !== item.id) return;
        importPreview = { ...validateImport(check, file.name, type, projectRuns(), item.id), targetId: item.id };
        const { additions, duplicates, errors } = importPreview;
        const summary = `신규 ${additions.length}건, 중복 ${duplicates}건, 오류 ${errors.length}건`;
        dialog.querySelector('#import-results').innerHTML = `<strong>${summary}</strong>${additions.length ? `<p>${escapeHtml(additions.slice(0, 6).map(run => run.name).join(', '))}${additions.length > 6 ? ' 외' : ''}</p>` : ''}`;
        if (errors.length) error.innerHTML = `<ul>${errors.slice(0, 12).map(message => `<li>${escapeHtml(message)}</li>`).join('')}</ul>${errors.length > 12 ? '<p>처음 12개 오류를 표시합니다.</p>' : ''}`;
        dialog.querySelector('[data-action="commit-import"]').disabled = !!errors.length || !additions.length;
      }
    }
  } catch (problem) { error.textContent = problem.message; }
});

render();

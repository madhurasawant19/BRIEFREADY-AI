(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const projectRequest = $('projectRequest');
  const analyzeBtn = $('analyzeBtn');
  const resultsSection = $('resultsSection');
  const errorBox = $('errorBox');
  const STORAGE_KEY = 'briefready_saved_projects_v1';
  let latestBrief = null;
  let toastTimer;

  const sampleRequest = 'I need a modern website for my small clothing business. Customers should be able to browse products, view product images and prices, add items to a cart, and contact us. The website should work well on mobile phones. I want an admin area where I can add or remove products. Please include secure payment options, but I have not decided which payment provider to use yet.';

  function getSaved() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch { return []; }
  }
  function setSaved(items) { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)); }
  function toast(message) {
    const node = $('toast');
    if (!node) return;
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
  }
  function showError(message) {
    errorBox.textContent = message;
    errorBox.classList.add('visible');
  }
  function hideError() {
    errorBox.textContent = '';
    errorBox.classList.remove('visible');
  }
  function setLoading(isLoading) {
    analyzeBtn.disabled = isLoading;
    analyzeBtn.innerHTML = isLoading
      ? '<span class="button-spinner"></span> Analyzing your request…'
      : '<span>✦</span> Analyze project request <span class="button-arrow">→</span>';
  }
  function updateCount() {
    $('charCount').textContent = `${projectRequest.value.length.toLocaleString()} / 12,000`;
  }
  function safeArray(value) { return Array.isArray(value) ? value : []; }

  function addEmptyMessage(container, message) {
    const empty = document.createElement('div');
    empty.className = 'empty-message';
    empty.textContent = message;
    container.replaceChildren(empty);
  }
  function addResultItem(container, title, details = [], evidence = '') {
    const item = document.createElement('article');
    item.className = 'result-item';
    const heading = document.createElement('strong');
    heading.textContent = title || 'Untitled item';
    item.appendChild(heading);
    details.filter(Boolean).forEach((detail) => {
      const paragraph = document.createElement('p');
      paragraph.textContent = detail;
      item.appendChild(paragraph);
    });
    if (evidence) {
      const small = document.createElement('small');
      small.textContent = `Evidence: “${evidence}”`;
      item.appendChild(small);
    }
    container.appendChild(item);
  }
  function renderList(containerId, items, formatter, emptyMessage) {
    const container = $(containerId);
    if (!container) return;
    container.replaceChildren();
    const rows = safeArray(items);
    if (!rows.length) return addEmptyMessage(container, emptyMessage);
    rows.forEach((item) => {
      const formatted = formatter(item || {});
      addResultItem(container, formatted.title, formatted.details, formatted.evidence);
    });
  }
  function completenessFor(brief) {
    const confirmed = safeArray(brief.confirmed_requirements).length;
    const missing = safeArray(brief.missing_information).length;
    const unclear = safeArray(brief.unclear_requirements).length;
    const total = confirmed + missing + unclear;
    return total ? Math.round((confirmed / total) * 100) : 0;
  }
  function renderDeliverables(items) {
    const container = $('deliverablesList');
    container.replaceChildren();
    const rows = safeArray(items);
    if (!rows.length) return addEmptyMessage(container, 'No deliverables suggested.');
    rows.forEach((item) => {
      const label = document.createElement('label');
      label.className = 'checklist-item';
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(item.completed);
      const text = document.createElement('span');
      text.textContent = `${item.task || 'Suggested deliverable'} — ${item.status || 'Needs confirmation'}`;
      label.append(checkbox, text);
      container.appendChild(label);
    });
  }
  function renderBrief(brief) {
    latestBrief = brief;
    $('resultTitle').textContent = brief.project_title || 'Your project brief';
    $('resultSummary').textContent = brief.project_summary || 'No summary was provided.';
    renderList('confirmedList', brief.confirmed_requirements, (item) => ({
      title: item.text, details: [`Confidence: ${item.confidence || 'Not specified'}`], evidence: item.evidence
    }), 'No explicitly confirmed requirements identified.');
    renderList('assumptionList', brief.assumptions, (item) => ({
      title: item.item, details: [item.reason], evidence: item.evidence
    }), 'No assumptions identified.');
    renderList('unclearList', brief.unclear_requirements, (item) => ({
      title: item.item, details: [item.why_unclear], evidence: item.evidence
    }), 'No unclear requirements identified.');
    renderList('missingList', brief.missing_information, (item) => ({
      title: item.item, details: [item.why_it_matters, `Priority: ${item.priority || 'Not specified'}`]
    }), 'No major missing information identified.');
    renderList('questionsList', brief.client_questions, (item) => ({
      title: item.question, details: [item.reason]
    }), 'No additional client questions suggested.');
    renderDeliverables(brief.deliverables);

    const riskValue = String(brief.overall_risk || 'Medium').toLowerCase();
    $('riskLevel').textContent = `${riskValue.charAt(0).toUpperCase()}${riskValue.slice(1)} risk`;
    const riskCard = document.querySelector('.risk-panel');
    riskCard.classList.remove('risk-low', 'risk-medium', 'risk-high');
    riskCard.classList.add(['low', 'medium', 'high'].includes(riskValue) ? `risk-${riskValue}` : 'risk-medium');
    $('riskNote').textContent = brief.risk_note || 'No additional risk explanation provided.';

    const confirmed = safeArray(brief.confirmed_requirements).length;
    const missing = safeArray(brief.missing_information).length;
    const percent = completenessFor(brief);
    $('confirmedCount').textContent = confirmed;
    $('missingCount').textContent = missing;
    $('completeness').textContent = `${percent}%`;
    $('riskMetric').textContent = riskValue.charAt(0).toUpperCase() + riskValue.slice(1);
    $('riskMetricNote').textContent = brief.risk_note || 'AI assessment';
    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function createBriefText(brief = latestBrief) {
    if (!brief) return '';
    const section = (title, items, formatter) => {
      const rows = safeArray(items);
      return `\n${title}\n${'—'.repeat(title.length)}\n${rows.length ? rows.map((item, i) => `${i + 1}. ${formatter(item || {})}`).join('\n') : 'No items identified.'}`;
    };
    return [
      'BRIEFREADY AI — PROJECT BRIEF', '='.repeat(34),
      `\nProject: ${brief.project_title || 'Untitled'}`,
      `\nSummary:\n${brief.project_summary || 'Not provided'}`,
      section('CONFIRMED REQUIREMENTS', brief.confirmed_requirements, x => `${x.text} | Evidence: ${x.evidence || 'Not provided'} | Confidence: ${x.confidence || '—'}`),
      section('ASSUMPTIONS', brief.assumptions, x => `${x.item} | ${x.reason || ''}`),
      section('UNCLEAR REQUIREMENTS', brief.unclear_requirements, x => `${x.item} | ${x.why_unclear || ''}`),
      section('MISSING INFORMATION', brief.missing_information, x => `${x.item} | Priority: ${x.priority || '—'} | ${x.why_it_matters || ''}`),
      section('CLIENT QUESTIONS', brief.client_questions, x => `${x.question} | ${x.reason || ''}`),
      section('DELIVERABLES', brief.deliverables, x => `${x.task} | ${x.status || 'Needs confirmation'}`),
      '\nPROJECT RISK', '------------', `Risk level: ${brief.overall_risk || 'Not specified'}`, brief.risk_note || '',
      '\nGenerated by BRIEFREADY AI'
    ].join('\n');
  }
  function downloadText(text, filename) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = filename;
    document.body.appendChild(link); link.click(); link.remove();
    URL.revokeObjectURL(url);
  }

  async function analyzeRequest() {
    hideError();
    const originalRequest = projectRequest.value.trim();
    if (originalRequest.length < 25) {
      showError('Please enter a project request with at least 25 characters.');
      projectRequest.focus(); return;
    }
    setLoading(true);
    resultsSection.classList.add('hidden');
    const payload = {
      request: originalRequest,
      project_type: $('projectType').value,
      complexity: $('complexity').value,
      budget: $('budget').value.trim(),
      deadline: $('deadline').value.trim(),
      audience: $('audience').value.trim(),
      technology: $('technology').value.trim(),
      language: $('language').value
    };
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`);
      if (!data.success || !data.brief) throw new Error('The AI returned an unexpected response.');
      renderBrief(data.brief);
      toast('Your project brief is ready.');
    } catch (error) {
      showError(error.message || 'Something went wrong. Please try again.');
    } finally { setLoading(false); }
  }

  function switchPage(pageName) {
    document.querySelectorAll('.page').forEach((page) => page.classList.toggle('active', page.id === `page-${pageName}`));
    document.querySelectorAll('.nav-item[data-page]').forEach((button) => button.classList.toggle('active', button.dataset.page === pageName));
    const labels = { create: 'Create brief', dashboard: 'Dashboard', saved: 'Saved projects', insights: 'Project insights' };
    $('breadcrumbTitle').textContent = labels[pageName] || 'Workspace';
    $('sidebar').classList.remove('open');
    if (pageName === 'dashboard' || pageName === 'saved' || pageName === 'insights') refreshWorkspace();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function projectCard(project, index, compact = false) {
    const card = document.createElement('article');
    card.className = 'saved-project';
    const info = document.createElement('div');
    info.className = 'saved-project-info';
    const title = document.createElement('h3'); title.textContent = project.title || 'Untitled project';
    const date = document.createElement('p'); date.textContent = `${project.date || 'Saved project'} · ${project.risk || 'Risk not rated'} risk`;
    const summary = document.createElement('p'); summary.className = 'saved-summary'; summary.textContent = project.summary || '';
    info.append(title, date); if (!compact) info.append(summary);
    const actions = document.createElement('div'); actions.className = 'saved-actions';
    const open = document.createElement('button'); open.className = 'secondary-button small-button'; open.textContent = 'Open';
    open.addEventListener('click', () => { renderBrief(project.brief); switchPage('create'); });
    const remove = document.createElement('button'); remove.className = 'secondary-button small-button danger-button'; remove.textContent = 'Delete';
    remove.addEventListener('click', () => { const all = getSaved(); all.splice(index, 1); setSaved(all); refreshWorkspace(); toast('Saved brief deleted.'); });
    actions.append(open, remove); card.append(info, actions); return card;
  }
  function refreshWorkspace() {
    const saved = getSaved();
    const highRisk = saved.filter(x => String(x.risk).toLowerCase() === 'high').length;
    const average = saved.length ? Math.round(saved.reduce((sum, x) => sum + (Number(x.completeness) || 0), 0) / saved.length) : null;
    ['dashTotal', 'insightTotal'].forEach(id => { if ($(id)) $(id).textContent = saved.length; });
    ['dashRisk', 'insightRisk'].forEach(id => { if ($(id)) $(id).textContent = highRisk; });
    $('dashCompleteness').textContent = average === null ? '—' : `${average}%`;
    $('insightComplete').textContent = average === null ? '—' : `${average}%`;
    $('savedCount').textContent = `${saved.length} ${saved.length === 1 ? 'project' : 'projects'}`;
    const recent = $('recentProjects'); recent.replaceChildren();
    if (!saved.length) addEmptyMessage(recent, 'No saved projects yet. Analyze a request and select “Save” to build your project library.');
    else saved.slice(0, 4).forEach((item, i) => recent.appendChild(projectCard(item, i, true)));
    renderSavedList();
  }
  function renderSavedList() {
    const container = $('savedProjects');
    if (!container) return;
    const query = ($('searchSaved').value || '').toLowerCase();
    const saved = getSaved().filter(item => `${item.title} ${item.summary}`.toLowerCase().includes(query));
    container.replaceChildren();
    if (!saved.length) return addEmptyMessage(container, 'No matching saved projects. Save a generated brief to see it here.');
    saved.forEach((item) => {
      const originalIndex = getSaved().findIndex(x => x.id === item.id);
      container.appendChild(projectCard(item, originalIndex));
    });
  }

  projectRequest.addEventListener('input', updateCount);
  analyzeBtn.addEventListener('click', analyzeRequest);
  $('sampleBtn').addEventListener('click', () => { projectRequest.value = sampleRequest; updateCount(); projectRequest.focus(); hideError(); });
  document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => switchPage(button.dataset.page)));
  $('sidebarCreate').addEventListener('click', () => switchPage('create'));
  $('mobileMenu').addEventListener('click', () => $('sidebar').classList.toggle('open'));
  $('searchSaved').addEventListener('input', renderSavedList);
  $('themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');
    const dark = document.body.classList.contains('dark-theme');
    localStorage.setItem('briefready_theme', dark ? 'dark' : 'light');
    $('themeToggle').textContent = dark ? '☀' : '☾';
  });
  if (localStorage.getItem('briefready_theme') === 'dark') { document.body.classList.add('dark-theme'); $('themeToggle').textContent = '☀'; }

  $('saveBtn').addEventListener('click', () => {
    if (!latestBrief) return;
    const saved = getSaved();
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const entry = {
      id, title: latestBrief.project_title || 'Untitled project', summary: latestBrief.project_summary || '',
      risk: latestBrief.overall_risk || 'Medium', completeness: completenessFor(latestBrief),
      date: new Date().toLocaleDateString(), brief: latestBrief
    };
    saved.unshift(entry); setSaved(saved.slice(0, 100)); refreshWorkspace(); toast('Brief saved to your project library.');
  });
  $('copyBtn').addEventListener('click', async () => {
    if (!latestBrief) return;
    try { await navigator.clipboard.writeText(createBriefText()); toast('Brief copied to clipboard.'); }
    catch { showError('Clipboard access was blocked. Use Download instead.'); }
  });
  $('downloadBtn').addEventListener('click', () => { if (latestBrief) downloadText(createBriefText(), 'BRIEFREADY-Project-Brief.txt'); });
  $('printBtn').addEventListener('click', () => { if (latestBrief) window.print(); });
  $('newAnalysisBtn').addEventListener('click', () => {
    latestBrief = null; resultsSection.classList.add('hidden'); projectRequest.value = ''; updateCount(); hideError(); switchPage('create'); projectRequest.focus();
  });
  updateCount(); refreshWorkspace();
})();

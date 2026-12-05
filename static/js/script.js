
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const projectRequest = $('projectRequest');
  const analyzeBtn = $('analyzeBtn');
  const resultsSection = $('resultsSection');
  const errorBox = $('errorBox');

  const STORAGE_KEY = 'briefready_saved_projects_v1';

  let latestBrief = null;
  let latestOriginalRequest = '';
  let activeSavedId = null;
  let toastTimer;

  const sampleRequest =
    'I need a modern website for my small clothing business. Customers should be able to browse products, view product images and prices, add items to a cart, and contact us. The website should work well on mobile phones. I want an admin area where I can add or remove products. Please include secure payment options, but I have not decided which payment provider to use yet.';

  // --------------------------------------------------
  // ADD THE NEW REPORT ELEMENTS AND STYLING AUTOMATICALLY
  // --------------------------------------------------

  function addEnhancementStyles() {
    if ($('briefreadyEnhancementStyles')) return;

    const style = document.createElement('style');
    style.id = 'briefreadyEnhancementStyles';

    style.textContent = `
      .original-request-card {
        padding: 22px;
        margin-bottom: 16px;
      }

      .original-request-text {
        margin-top: 14px;
        padding: 15px;
        border-left: 3px solid var(--primary);
        background: var(--surface-2);
        border-radius: 8px;
        font-size: 12px;
        line-height: 1.8;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        color: var(--text);
      }

      .metric-explanation {
        display: block;
        margin-top: 7px;
        font-size: 9px;
        line-height: 1.6;
        color: var(--muted);
      }

      .checklist-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 12px;
        border: 1px solid var(--line);
        border-radius: 10px;
        background: var(--surface-2);
        cursor: pointer;
        font-size: 10px;
        color: var(--text);
        line-height: 1.6;
      }

      .checklist-item input {
        accent-color: var(--primary);
        margin-top: 3px;
        flex-shrink: 0;
      }

      .checklist-item span {
        overflow-wrap: anywhere;
      }

      .checklist-progress {
        margin-bottom: 12px;
        padding: 12px;
        background: var(--surface-2);
        border: 1px solid var(--line);
        border-radius: 10px;
      }

      .checklist-progress-header {
        display: flex;
        justify-content: space-between;
        gap: 10px;
        font-size: 10px;
        margin-bottom: 8px;
      }

      .checklist-progress-track {
        height: 7px;
        background: var(--line);
        border-radius: 20px;
        overflow: hidden;
      }

      .checklist-progress-fill {
        height: 100%;
        width: 0%;
        background: var(--green);
        border-radius: 20px;
        transition: width .2s;
      }

      .edit-help {
        margin-top: 10px;
        color: var(--muted);
        font-size: 10px;
      }
    `;

    document.head.appendChild(style);
  }

  function prepareReportLayout() {
    const resultsHeading = document.querySelector('.results-heading');
    const metricGrid = document.querySelector('#resultsSection .metric-grid');

    if (!resultsHeading || !metricGrid) return;

    // Add original request card
    if (!$('originalRequestCard')) {
      const card = document.createElement('div');
      card.id = 'originalRequestCard';
      card.className = 'panel original-request-card';

      card.innerHTML = `
        <div class="analysis-card-heading">
          <div class="section-symbol blue">“</div>
          <div>
            <h3>Original client request</h3>
            <p>The exact text submitted for analysis</p>
          </div>
        </div>
        <blockquote id="originalRequestText"
          class="original-request-text"></blockquote>
      `;

      metricGrid.parentNode.insertBefore(card, metricGrid);
    }

    // Explain completeness score
    const completenessCard = $('completeness')?.closest('.metric-card');

    if (completenessCard && !$('.metric-explanation', completenessCard)) {
      const explanation = document.createElement('small');
      explanation.className = 'metric-explanation';
      explanation.textContent =
        'Confirmed requirements ÷ (confirmed + missing + unclear items) × 100. This is an indicator, not a guarantee of project readiness.';

      completenessCard.appendChild(explanation);
    }

    // Add edit button
    const actions = document.querySelector('.result-actions');

    if (actions && !$('editBtn')) {
      const button = document.createElement('button');
      button.className = 'secondary-button small-button';
      button.id = 'editBtn';
      button.textContent = '✎ Edit Brief';

      actions.insertBefore(button, actions.firstChild);

      button.addEventListener('click', editBrief);
    }
  }

  // --------------------------------------------------
  // STORAGE
  // --------------------------------------------------

  function getSaved() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function setSaved(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function persistActiveSaved() {
    if (!activeSavedId || !latestBrief) return;

    const saved = getSaved();
    const index = saved.findIndex(item => item.id === activeSavedId);

    if (index === -1) return;

    saved[index].title = latestBrief.project_title || 'Untitled project';
    saved[index].summary = latestBrief.project_summary || '';
    saved[index].risk = latestBrief.overall_risk || 'Medium';
    saved[index].completeness = completenessFor(latestBrief);
    saved[index].brief = latestBrief;
    saved[index].date = new Date().toLocaleDateString();

    setSaved(saved);
  }

  // --------------------------------------------------
  // NOTIFICATIONS AND ERRORS
  // --------------------------------------------------

  function toast(message) {
    const node = $('toast');
    if (!node) return;

    node.textContent = message;
    node.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      node.classList.remove('show');
    }, 2600);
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
    $('charCount').textContent =
      `${projectRequest.value.length.toLocaleString()} / 12,000`;
  }

  // --------------------------------------------------
  // GENERAL HELPERS
  // --------------------------------------------------

  function safeArray(value) {
    return Array.isArray(value) ? value : [];
  }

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

    details.filter(Boolean).forEach(detail => {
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

    if (!rows.length) {
      return addEmptyMessage(container, emptyMessage);
    }

    rows.forEach(item => {
      const formatted = formatter(item || {});

      addResultItem(
        container,
        formatted.title,
        formatted.details,
        formatted.evidence
      );
    });
  }

  function completenessFor(brief) {
    const confirmed = safeArray(brief.confirmed_requirements).length;
    const missing = safeArray(brief.missing_information).length;
    const unclear = safeArray(brief.unclear_requirements).length;

    const total = confirmed + missing + unclear;

    return total ? Math.round((confirmed / total) * 100) : 0;
  }

  // --------------------------------------------------
  // DELIVERABLE CHECKLIST
  // --------------------------------------------------

  function renderDeliverables(items) {
    const container = $('deliverablesList');

    container.replaceChildren();

    const rows = safeArray(items);

    if (!rows.length) {
      return addEmptyMessage(container, 'No deliverables suggested.');
    }

    const progress = document.createElement('div');
    progress.className = 'checklist-progress';

    const header = document.createElement('div');
    header.className = 'checklist-progress-header';

    const progressText = document.createElement('strong');
    const progressCount = document.createElement('span');

    header.append(progressText, progressCount);

    const track = document.createElement('div');
    track.className = 'checklist-progress-track';

    const fill = document.createElement('div');
    fill.className = 'checklist-progress-fill';

    track.appendChild(fill);
    progress.append(header, track);
    container.appendChild(progress);

    const checklistItems = [];

    function updateProgress() {
      const completed = checklistItems.filter(
        item => item.completed
      ).length;

      progressText.textContent = 'Deliverable progress';
      progressCount.textContent = `${completed}/${rows.length} completed`;

      fill.style.width = `${(completed / rows.length) * 100}%`;
    }

    rows.forEach(item => {
      const label = document.createElement('label');
      label.className = 'checklist-item';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = Boolean(item.completed);

      const text = document.createElement('span');

      function updateLabel() {
        const status = item.completed
          ? 'Completed'
          : (item.status || 'Needs confirmation');

        text.textContent =
          `${item.task || 'Suggested deliverable'} — ${status}`;
      }

      updateLabel();

      checkbox.addEventListener('change', () => {
        item.completed = checkbox.checked;

        item.status = checkbox.checked
          ? 'Completed'
          : 'Needs confirmation';

        updateLabel();
        updateProgress();
        persistActiveSaved();

        toast(
          checkbox.checked
            ? 'Deliverable marked as completed.'
            : 'Deliverable marked as pending.'
        );
      });

      checklistItems.push(item);

      label.append(checkbox, text);
      container.appendChild(label);
    });

    updateProgress();
  }

  // --------------------------------------------------
  // EDIT BRIEF
  // --------------------------------------------------

  function editBrief() {
    if (!latestBrief) return;

    const newTitle = prompt(
      'Edit your project title:',
      latestBrief.project_title || ''
    );

    if (newTitle === null) return;

    const newSummary = prompt(
      'Edit your project summary:',
      latestBrief.project_summary || ''
    );

    if (newSummary === null) return;

    if (!newTitle.trim() || !newSummary.trim()) {
      toast('Title and summary cannot be empty.');
      return;
    }

    latestBrief.project_title = newTitle.trim();
    latestBrief.project_summary = newSummary.trim();

    $('resultTitle').textContent = latestBrief.project_title;
    $('resultSummary').textContent = latestBrief.project_summary;

    persistActiveSaved();

    refreshWorkspace();

    toast('Your project brief has been updated.');
  }

  // --------------------------------------------------
  // RENDER GENERATED BRIEF
  // --------------------------------------------------

  function renderBrief(brief) {
    latestBrief = brief;

    latestOriginalRequest =
      brief.original_request || latestOriginalRequest;

    latestBrief.original_request = latestOriginalRequest;

    $('originalRequestText').textContent =
      latestOriginalRequest || 'Original request not available.';

    $('resultTitle').textContent =
      brief.project_title || 'Your project brief';

    $('resultSummary').textContent =
      brief.project_summary || 'No summary was provided.';

    renderList(
      'confirmedList',
      brief.confirmed_requirements,
      item => ({
        title: item.text,
        details: [`Confidence: ${item.confidence || 'Not specified'}`],
        evidence: item.evidence
      }),
      'No explicitly confirmed requirements identified.'
    );

    renderList(
      'assumptionList',
      brief.assumptions,
      item => ({
        title: item.item,
        details: [item.reason],
        evidence: item.evidence
      }),
      'No assumptions identified.'
    );

    renderList(
      'unclearList',
      brief.unclear_requirements,
      item => ({
        title: item.item,
        details: [item.why_unclear],
        evidence: item.evidence
      }),
      'No unclear requirements identified.'
    );

    renderList(
      'missingList',
      brief.missing_information,
      item => ({
        title: item.item,
        details: [
          item.why_it_matters,
          `Priority: ${item.priority || 'Not specified'}`
        ]
      }),
      'No major missing information identified.'
    );

    renderList(
      'questionsList',
      brief.client_questions,
      item => ({
        title: item.question,
        details: [item.reason]
      }),
      'No additional client questions suggested.'
    );

    renderDeliverables(brief.deliverables);

    const riskValue = String(
      brief.overall_risk || 'Medium'
    ).toLowerCase();

    const riskTitle =
      riskValue.charAt(0).toUpperCase() + riskValue.slice(1);

    $('riskLevel').textContent = `${riskTitle} risk`;

    const riskCard = document.querySelector('.risk-panel');

    riskCard.classList.remove(
      'risk-low',
      'risk-medium',
      'risk-high'
    );

    riskCard.classList.add(
      ['low', 'medium', 'high'].includes(riskValue)
        ? `risk-${riskValue}`
        : 'risk-medium'
    );

    $('riskNote').textContent =
      brief.risk_note || 'No additional risk explanation provided.';

    const confirmed =
      safeArray(brief.confirmed_requirements).length;

    const missing =
      safeArray(brief.missing_information).length;

    const percent = completenessFor(brief);

    $('confirmedCount').textContent = confirmed;
    $('missingCount').textContent = missing;
    $('completeness').textContent = `${percent}%`;

    $('riskMetric').textContent = riskTitle;
    $('riskMetricNote').textContent =
      brief.risk_note || 'AI assessment';

    prepareReportLayout();

    resultsSection.classList.remove('hidden');

    resultsSection.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }

  // --------------------------------------------------
  // REPORT EXPORT
  // --------------------------------------------------

  function createBriefText(brief = latestBrief) {
    if (!brief) return '';

    const section = (title, items, formatter) => {
      const rows = safeArray(items);

      return `\n${title}\n${'—'.repeat(title.length)}\n${
        rows.length
          ? rows.map((item, index) =>
              `${index + 1}. ${formatter(item || {})}`
            ).join('\n')
          : 'No items identified.'
      }`;
    };

    const deliverables = safeArray(brief.deliverables);

    const completedCount = deliverables.filter(
      item => item.completed
    ).length;

    return [
      'BRIEFREADY AI — PROJECT BRIEF',
      '='.repeat(34),

      `\nProject: ${brief.project_title || 'Untitled'}`,

      `\nSummary:\n${brief.project_summary || 'Not provided'}`,

      `\nORIGINAL CLIENT REQUEST\n${brief.original_request || 'Not available'}`,

      section(
        'CONFIRMED REQUIREMENTS',
        brief.confirmed_requirements,
        item =>
          `${item.text} | Evidence: ${item.evidence || 'Not provided'} | Confidence: ${item.confidence || '—'}`
      ),

      section(
        'ASSUMPTIONS',
        brief.assumptions,
        item => `${item.item} | ${item.reason || ''}`
      ),

      section(
        'UNCLEAR REQUIREMENTS',
        brief.unclear_requirements,
        item => `${item.item} | ${item.why_unclear || ''}`
      ),

      section(
        'MISSING INFORMATION',
        brief.missing_information,
        item =>
          `${item.item} | Priority: ${item.priority || '—'} | ${item.why_it_matters || ''}`
      ),

      section(
        'CLIENT QUESTIONS',
        brief.client_questions,
        item => `${item.question} | ${item.reason || ''}`
      ),

      section(
        'DELIVERABLES',
        deliverables,
        item =>
          `${item.task || 'Deliverable'} | ${item.completed ? 'Completed' : (item.status || 'Needs confirmation')}`
      ),

      `\nDELIVERABLE PROGRESS\n${completedCount}/${deliverables.length} completed`,

      `\nBRIEF COMPLETENESS\n${completenessFor(brief)}%`,

      '\nPROJECT RISK',
      '------------',
      `Risk level: ${brief.overall_risk || 'Not specified'}`,
      brief.risk_note || '',

      '\nGenerated by BRIEFREADY AI'
    ].join('\n');
  }

  function downloadText(text, filename) {
    const blob = new Blob(
      [text],
      { type: 'text/plain;charset=utf-8' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  // --------------------------------------------------
  // ANALYZE PROJECT REQUEST
  // --------------------------------------------------

  async function analyzeRequest() {
    hideError();

    const originalRequest = projectRequest.value.trim();

    if (originalRequest.length < 25) {
      showError(
        'Please enter a project request with at least 25 characters.'
      );

      projectRequest.focus();
      return;
    }

    latestOriginalRequest = originalRequest;
    activeSavedId = null;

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
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error || `Request failed (${response.status}).`
        );
      }

      if (!data.success || !data.brief) {
        throw new Error(
          'The AI returned an unexpected response.'
        );
      }

      data.brief.original_request = originalRequest;

      renderBrief(data.brief);

      toast('Your project brief is ready.');

    } catch (error) {
      showError(
        error.message || 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  // --------------------------------------------------
  // PAGE NAVIGATION
  // --------------------------------------------------

  function switchPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
      page.classList.toggle(
        'active',
        page.id === `page-${pageName}`
      );
    });

    document.querySelectorAll('.nav-item[data-page]').forEach(button => {
      button.classList.toggle(
        'active',
        button.dataset.page === pageName
      );
    });

    const labels = {
      create: 'Create brief',
      dashboard: 'Dashboard',
      saved: 'Saved projects',
      insights: 'Project insights'
    };

    $('breadcrumbTitle').textContent =
      labels[pageName] || 'Workspace';

    $('sidebar').classList.remove('open');

    if (
      pageName === 'dashboard' ||
      pageName === 'saved' ||
      pageName === 'insights'
    ) {
      refreshWorkspace();
    }

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // --------------------------------------------------
  // SAVED PROJECT CARDS
  // --------------------------------------------------

  function projectCard(project, compact = false) {
    const card = document.createElement('article');
    card.className = 'saved-project';

    const info = document.createElement('div');
    info.className = 'saved-project-info';

    const title = document.createElement('h3');
    title.textContent = project.title || 'Untitled project';

    const date = document.createElement('p');

    date.textContent =
      `${project.date || 'Saved project'} · ${project.risk || 'Risk not rated'} risk`;

    const summary = document.createElement('p');
    summary.className = 'saved-summary';
    summary.textContent = project.summary || '';

    info.append(title, date);

    if (!compact) {
      info.append(summary);
    }

    const actions = document.createElement('div');
    actions.className = 'saved-actions';

    const open = document.createElement('button');
    open.className = 'secondary-button small-button';
    open.textContent = 'Open';

    open.addEventListener('click', () => {
      activeSavedId = project.id;
      latestOriginalRequest =
        project.brief?.original_request || '';

      renderBrief(project.brief);
      switchPage('create');
    });

    const remove = document.createElement('button');
    remove.className =
      'secondary-button small-button danger-button';

    remove.textContent = 'Delete';

    remove.addEventListener('click', () => {
      const all = getSaved().filter(
        item => item.id !== project.id
      );

      if (activeSavedId === project.id) {
        activeSavedId = null;
      }

      setSaved(all);
      refreshWorkspace();

      toast('Saved brief deleted.');
    });

    actions.append(open, remove);
    card.append(info, actions);

    return card;
  }

  // --------------------------------------------------
  // DASHBOARD AND INSIGHTS
  // --------------------------------------------------

  function refreshWorkspace() {
    const saved = getSaved();

    const highRisk = saved.filter(
      item => String(item.risk).toLowerCase() === 'high'
    ).length;

    const average = saved.length
      ? Math.round(
          saved.reduce(
            (sum, item) =>
              sum + (Number(item.completeness) || 0),
            0
          ) / saved.length
        )
      : null;

    ['dashTotal', 'insightTotal'].forEach(id => {
      if ($(id)) $(id).textContent = saved.length;
    });

    ['dashRisk', 'insightRisk'].forEach(id => {
      if ($(id)) $(id).textContent = highRisk;
    });

    $('dashCompleteness').textContent =
      average === null ? '—' : `${average}%`;

    $('insightComplete').textContent =
      average === null ? '—' : `${average}%`;

    $('savedCount').textContent =
      `${saved.length} ${saved.length === 1 ? 'project' : 'projects'}`;

    const recent = $('recentProjects');
    recent.replaceChildren();

    if (!saved.length) {
      addEmptyMessage(
        recent,
        'No saved projects yet. Analyze a request and select Save to build your project library.'
      );
    } else {
      saved.slice(0, 4).forEach(item => {
        recent.appendChild(projectCard(item, true));
      });
    }

    renderSavedList();
  }

  function renderSavedList() {
    const container = $('savedProjects');

    if (!container) return;

    const query = ($('searchSaved').value || '').toLowerCase();

    const saved = getSaved().filter(item =>
      `${item.title} ${item.summary}`.toLowerCase().includes(query)
    );

    container.replaceChildren();

    if (!saved.length) {
      return addEmptyMessage(
        container,
        'No matching saved projects. Save a generated brief to see it here.'
      );
    }

    saved.forEach(item => {
      container.appendChild(projectCard(item));
    });
  }

  // --------------------------------------------------
  // EVENT LISTENERS
  // --------------------------------------------------

  projectRequest.addEventListener('input', updateCount);

  analyzeBtn.addEventListener('click', analyzeRequest);

  $('sampleBtn').addEventListener('click', () => {
    projectRequest.value = sampleRequest;
    updateCount();
    projectRequest.focus();
    hideError();
  });

  document.querySelectorAll('[data-page]').forEach(button => {
    button.addEventListener('click', () => {
      switchPage(button.dataset.page);
    });
  });

  $('sidebarCreate').addEventListener('click', () => {
    switchPage('create');
  });

  $('mobileMenu').addEventListener('click', () => {
    $('sidebar').classList.toggle('open');
  });

  $('searchSaved').addEventListener('input', renderSavedList);

  $('themeToggle').addEventListener('click', () => {
    document.body.classList.toggle('dark-theme');

    const dark = document.body.classList.contains('dark-theme');

    localStorage.setItem(
      'briefready_theme',
      dark ? 'dark' : 'light'
    );

    $('themeToggle').textContent = dark ? '☀' : '☾';
  });

  if (localStorage.getItem('briefready_theme') === 'dark') {
    document.body.classList.add('dark-theme');
    $('themeToggle').textContent = '☀';
  }

  // --------------------------------------------------
  // SAVE BUTTON
  // --------------------------------------------------

  $('saveBtn').addEventListener('click', () => {
    if (!latestBrief) return;

    const saved = getSaved();

    const entry = {
      id: activeSavedId || (
        `${Date.now()}-${Math.random().toString(16).slice(2)}`
      ),

      title: latestBrief.project_title || 'Untitled project',
      summary: latestBrief.project_summary || '',
      risk: latestBrief.overall_risk || 'Medium',
      completeness: completenessFor(latestBrief),
      date: new Date().toLocaleDateString(),
      brief: latestBrief
    };

    const existingIndex = saved.findIndex(
      item => item.id === entry.id
    );

    if (existingIndex >= 0) {
      saved[existingIndex] = entry;
    } else {
      saved.unshift(entry);
    }

    activeSavedId = entry.id;

    setSaved(saved.slice(0, 100));

    refreshWorkspace();

    toast(
      existingIndex >= 0
        ? 'Saved brief updated.'
        : 'Brief saved to your project library.'
    );
  });

  // --------------------------------------------------
  // COPY BUTTON
  // --------------------------------------------------

  $('copyBtn').addEventListener('click', async () => {
    if (!latestBrief) return;

    try {
      await navigator.clipboard.writeText(createBriefText());

      toast('Updated project brief copied to clipboard.');
    } catch {
      showError(
        'Clipboard access was blocked. Use Download instead.'
      );
    }
  });

  // --------------------------------------------------
  // DOWNLOAD BUTTON
  // --------------------------------------------------

  $('downloadBtn').addEventListener('click', () => {
    if (!latestBrief) return;

    downloadText(
      createBriefText(),
      'BRIEFREADY-Project-Brief.txt'
    );
  });

  // --------------------------------------------------
  // PRINT / PDF
  // --------------------------------------------------

  $('printBtn').addEventListener('click', () => {
    if (!latestBrief) return;

    window.print();
  });

  // --------------------------------------------------
  // NEW ANALYSIS
  // --------------------------------------------------

  $('newAnalysisBtn').addEventListener('click', () => {
    latestBrief = null;
    latestOriginalRequest = '';
    activeSavedId = null;

    resultsSection.classList.add('hidden');

    projectRequest.value = '';

    updateCount();
    hideError();

    switchPage('create');

    projectRequest.focus();
  });

  // --------------------------------------------------
  // INITIALIZATION
  // --------------------------------------------------

  addEnhancementStyles();
  prepareReportLayout();

  updateCount();
  refreshWorkspace();

})();

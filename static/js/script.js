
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
  let isAnalyzing = false;
  let hasSuccessfulAnalysis = false;

  const sampleRequest =
    'I need a modern website for my small clothing business. Customers should be able to browse products, view product images and prices, add items to a cart, and contact us. The website should work well on mobile phones. I want an admin area where I can add or remove products. Please include secure payment options, but I have not decided which payment provider to use yet.';

  // --------------------------------------------------
  // STYLES AND REPORT LAYOUT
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

      /* Full report editor */

      .brief-editor-overlay {
        position: fixed;
        inset: 0;
        z-index: 99999;
        background: rgba(0,0,0,.65);
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 18px;
        overflow-y: auto;
      }

      .brief-editor-modal {
        width: 100%;
        max-width: 850px;
        max-height: 92vh;
        overflow-y: auto;
        background: var(--surface);
        color: var(--text);
        border: 1px solid var(--line);
        border-radius: 16px;
        padding: 24px;
        box-shadow: 0 20px 70px rgba(0,0,0,.25);
      }

      .brief-editor-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        margin-bottom: 15px;
      }

      .brief-editor-header h2 {
        font-size: 20px;
        margin: 0;
      }

      .brief-editor-section {
        border: 1px solid var(--line);
        border-radius: 12px;
        padding: 16px;
        margin-bottom: 16px;
      }

      .brief-editor-section h3 {
        font-size: 14px;
        margin: 0 0 14px;
      }

      .brief-editor-field {
        display: block;
        margin-bottom: 12px;
      }

      .brief-editor-field > span {
        display: block;
        font-size: 11px;
        font-weight: 600;
        margin-bottom: 6px;
      }

      .brief-editor-field input,
      .brief-editor-field textarea,
      .brief-editor-field select {
        width: 100%;
        padding: 11px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        color: var(--text);
        font: inherit;
        font-size: 12px;
        box-sizing: border-box;
      }

      .brief-editor-field textarea {
        min-height: 65px;
        resize: vertical;
      }

      .brief-editor-item {
        padding: 13px;
        margin-bottom: 12px;
        border: 1px solid var(--line);
        border-radius: 10px;
      }

      .brief-editor-item-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 8px;
      }

      .brief-editor-add {
        margin-top: 5px;
      }

      .brief-editor-footer {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        flex-wrap: wrap;
        position: sticky;
        bottom: -24px;
        background: var(--surface);
        padding: 15px 0 5px;
      }

      .brief-editor-note {
        color: var(--muted);
        font-size: 11px;
        line-height: 1.6;
        margin-bottom: 16px;
      }

      .brief-editor-empty {
        font-size: 11px;
        color: var(--muted);
        margin: 10px 0;
      }

      .brief-editor-delete {
        color: #dc3545;
      }

      .brief-editor-readonly {
        opacity: .85;
      }

      @media (max-width: 600px) {
        .brief-editor-overlay {
          padding: 7px;
        }

        .brief-editor-modal {
          padding: 15px;
          max-height: 96vh;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function prepareReportLayout() {
    const metricGrid =
      document.querySelector('#resultsSection .metric-grid');

    if (!metricGrid) return;

    if (!$('originalRequestCard')) {
      const card = document.createElement('div');
      card.id = 'originalRequestCard';
      card.className = 'panel original-request-card';

      const heading = document.createElement('div');
      heading.className = 'analysis-card-heading';

      const symbol = document.createElement('div');
      symbol.className = 'section-symbol blue';
      symbol.textContent = '“';

      const headingText = document.createElement('div');

      const title = document.createElement('h3');
      title.textContent = 'Original client request';

      const subtitle = document.createElement('p');
      subtitle.textContent = 'The exact text submitted for analysis';

      headingText.append(title, subtitle);
      heading.append(symbol, headingText);

      const requestText = document.createElement('blockquote');
      requestText.id = 'originalRequestText';
      requestText.className = 'original-request-text';

      card.append(heading, requestText);
      metricGrid.parentNode.insertBefore(card, metricGrid);
    }

    const completenessCard =
      $('completeness')?.closest('.metric-card');

    if (
      completenessCard &&
      !completenessCard.querySelector('.metric-explanation')
    ) {
      const explanation = document.createElement('small');
      explanation.className = 'metric-explanation';
      explanation.textContent =
        'Confirmed requirements ÷ (confirmed + missing + unclear items) × 100. This is an indicator, not a guarantee of project readiness.';

      completenessCard.appendChild(explanation);
    }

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
      const data = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '[]'
      );

      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  function setSaved(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      toast('Unable to save. Browser storage may be full.');
    }
  }

  function persistActiveSaved() {
    if (!activeSavedId || !latestBrief) return;

    const saved = getSaved();

    const index = saved.findIndex(
      item => item.id === activeSavedId
    );

    if (index === -1) return;

    saved[index].title =
      latestBrief.project_title || 'Untitled project';

    saved[index].summary =
      latestBrief.project_summary || '';

    saved[index].risk =
      latestBrief.overall_risk || 'Medium';

    saved[index].completeness =
      completenessFor(latestBrief);

    saved[index].brief = latestBrief;
    saved[index].date = new Date().toLocaleDateString();

    setSaved(saved);
  }

  // --------------------------------------------------
  // NOTIFICATIONS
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
    if (!errorBox) return;

    errorBox.textContent = message;
    errorBox.classList.add('visible');
  }

  function hideError() {
    if (!errorBox) return;

    errorBox.textContent = '';
    errorBox.classList.remove('visible');
  }

  function setLoading(isLoading) {
    analyzeBtn.disabled = isLoading || hasSuccessfulAnalysis;

    if (isLoading) {
        analyzeBtn.innerHTML =
            '<span class="button-spinner"></span> Analyzing your request…';
    } else if (hasSuccessfulAnalysis) {
        analyzeBtn.innerHTML =
            '<span>✓</span> Analysis completed';
    } else {
        analyzeBtn.innerHTML =
            '<span>✦</span> Analyze project request <span class="button-arrow">→</span>';
    }
}

  function updateCount() {
    if (!$('charCount')) return;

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
    const confirmed =
      safeArray(brief.confirmed_requirements).length;

    const missing =
      safeArray(brief.missing_information).length;

    const unclear =
      safeArray(brief.unclear_requirements).length;

    const total = confirmed + missing + unclear;

    return total
      ? Math.round((confirmed / total) * 100)
      : 0;
  }

  // --------------------------------------------------
  // DELIVERABLE CHECKLIST
  // --------------------------------------------------

  function renderDeliverables(items) {
    const container = $('deliverablesList');
    if (!container) return;

    container.replaceChildren();

    const rows = safeArray(items);

    if (!rows.length) {
      return addEmptyMessage(
        container,
        'No deliverables suggested.'
      );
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

    function updateProgress() {
      const completed = rows.filter(
        item => item.completed
      ).length;

      progressText.textContent = 'Deliverable progress';
      progressCount.textContent =
        `${completed}/${rows.length} completed`;

      fill.style.width =
        `${(completed / rows.length) * 100}%`;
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

      label.append(checkbox, text);
      container.appendChild(label);
    });

    updateProgress();
  }

  // --------------------------------------------------
  // FULL REPORT EDITOR
  // --------------------------------------------------

  function editBrief() {
    if (!latestBrief) return;

    const draft = JSON.parse(JSON.stringify(latestBrief));
if (!Array.isArray(draft.conflicts)) {
  draft.conflicts = [];
}
    const sections = [
      {
        key: 'confirmed_requirements',
        title: 'Confirmed requirements',
        fields: [
          ['text', 'Requirement'],
          ['confidence', 'Confidence'],
          ['evidence', 'Evidence']
        ],
        empty: {
          text: '',
          confidence: 'Not specified',
          evidence: ''
        }
      },
      {
        key: 'assumptions',
        title: 'Assumptions',
        fields: [
          ['item', 'Assumption'],
          ['reason', 'Reason'],
          ['evidence', 'Evidence']
        ],
        empty: {
          item: '',
          reason: '',
          evidence: ''
        }
      },
      {
        key: 'unclear_requirements',
        title: 'Unclear requirements',
        fields: [
          ['item', 'Unclear requirement'],
          ['why_unclear', 'Why it is unclear'],
          ['evidence', 'Evidence']
        ],
        empty: {
          item: '',
          why_unclear: '',
          evidence: ''
        }
      },
      {
        key: 'missing_information',
        title: 'Missing information',
        fields: [
          ['item', 'Missing information'],
          ['why_it_matters', 'Why it matters'],
          ['priority', 'Priority']
        ],
        empty: {
          item: '',
          why_it_matters: '',
          priority: 'Medium'
        }
      },
      {
        key: 'client_questions',
        title: 'Questions for the client',
        fields: [
          ['question', 'Question'],
          ['reason', 'Reason']
        ],
        empty: {
          question: '',
          reason: ''
        }
      },
      {
        key: 'deliverables',
        title: 'Suggested deliverables',
        fields: [
          ['task', 'Deliverable'],
          ['status', 'Status']
        ],
        empty: {
          task: '',
          status: 'Needs confirmation',
          completed: false
        }
      }
    ];

    sections.forEach(section => {
      if (!Array.isArray(draft[section.key])) {
        draft[section.key] = [];
      }
    });

    if (!draft.original_request) {
      draft.original_request = latestOriginalRequest;
    }

    const overlay = document.createElement('div');
    overlay.className = 'brief-editor-overlay';
    overlay.id = 'briefEditorOverlay';

    const modal = document.createElement('div');
    modal.className = 'brief-editor-modal';

    const heading = document.createElement('div');
    heading.className = 'brief-editor-header';

    const headingTitle = document.createElement('h2');
    headingTitle.textContent = 'Edit Project Brief';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'secondary-button small-button';
    closeButton.textContent = '✕ Close';

    heading.append(headingTitle, closeButton);

    const note = document.createElement('p');
    note.className = 'brief-editor-note';
    note.textContent =
      'Edit the AI-generated report, correct mistakes, add new information or remove incorrect items. The original client request is preserved separately.';

    function makeField(labelText, value, onInput, readOnly = false) {
      const label = document.createElement('label');
      label.className = 'brief-editor-field';

      const caption = document.createElement('span');
      caption.textContent = labelText;

      const textarea = document.createElement('textarea');
      textarea.value = value == null ? '' : String(value);
      textarea.readOnly = readOnly;

      if (readOnly) {
        textarea.classList.add('brief-editor-readonly');
      }

      if (onInput) {
        textarea.addEventListener('input', () => {
          onInput(textarea.value);
        });
      }

      label.append(caption, textarea);
      return label;
    }

    function makeSection(title) {
      const section = document.createElement('section');
      section.className = 'brief-editor-section';

      const headingElement = document.createElement('h3');
      headingElement.textContent = title;

      section.appendChild(headingElement);
      return section;
    }

    function makeActionButton(text, className, callback) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className =
        className || 'secondary-button small-button';

      button.textContent = text;
      button.addEventListener('click', callback);

      return button;
    }

    // Project information
    const basicSection = makeSection('Project information');

    basicSection.append(
      makeField('Project title', draft.project_title, value => {
        draft.project_title = value;
      }),
      makeField('Project summary', draft.project_summary, value => {
        draft.project_summary = value;
      })
    );

    basicSection.append(
      makeField(
        'Original client request (read-only)',
        draft.original_request,
        null,
        true
      )
    );

    modal.append(heading, note, basicSection);

    // Build editable list sections.
    sections.forEach(sectionConfig => {
      const section = makeSection(sectionConfig.title);
      const listContainer = document.createElement('div');

      function renderItems() {
        listContainer.replaceChildren();

        const items = draft[sectionConfig.key];

        if (!items.length) {
          const empty = document.createElement('p');
          empty.className = 'brief-editor-empty';
          empty.textContent = 'No items added yet.';
          listContainer.appendChild(empty);
        }

        items.forEach((item, index) => {
          const itemCard = document.createElement('div');
          itemCard.className = 'brief-editor-item';

          sectionConfig.fields.forEach(([fieldKey, label]) => {
            itemCard.appendChild(
              makeField(
                label,
                item[fieldKey],
                value => {
                  item[fieldKey] = value;
                }
              )
            );
          });

          if (sectionConfig.key === 'deliverables') {
            const completedLabel = document.createElement('label');
            completedLabel.className = 'brief-editor-field';

            const completedText = document.createElement('span');
            completedText.textContent = 'Completed';

            const completedCheckbox =
              document.createElement('input');

            completedCheckbox.type = 'checkbox';
            completedCheckbox.checked = Boolean(item.completed);

            completedCheckbox.addEventListener('change', () => {
              item.completed = completedCheckbox.checked;
            });

            completedLabel.append(
              completedText,
              completedCheckbox
            );

            itemCard.appendChild(completedLabel);
          }

          const itemActions = document.createElement('div');
          itemActions.className = 'brief-editor-item-actions';

          const deleteButton = makeActionButton(
            'Delete item',
            'secondary-button small-button brief-editor-delete',
            () => {
              draft[sectionConfig.key].splice(index, 1);
              renderItems();
            }
          );

          itemActions.appendChild(deleteButton);
          itemCard.appendChild(itemActions);
          listContainer.appendChild(itemCard);
        });
      }

      const addButton = makeActionButton(
        '+ Add item',
        'secondary-button small-button brief-editor-add',
        () => {
          draft[sectionConfig.key].push(
            JSON.parse(JSON.stringify(sectionConfig.empty))
          );

          renderItems();
        }
      );

      section.append(listContainer, addButton);
      modal.appendChild(section);

      renderItems();
    });

    // Risk assessment
    const riskSection = makeSection('Project risk assessment');

    const riskLabel = document.createElement('label');
    riskLabel.className = 'brief-editor-field';

    const riskCaption = document.createElement('span');
    riskCaption.textContent = 'Risk level';

    const riskSelect = document.createElement('select');

    ['Low', 'Medium', 'High', 'Not assessed'].forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;

      if (
        String(draft.overall_risk || 'Medium').toLowerCase() ===
        value.toLowerCase()
      ) {
        option.selected = true;
      }

      riskSelect.appendChild(option);
    });

    riskSelect.addEventListener('change', () => {
      draft.overall_risk = riskSelect.value;
    });

    riskLabel.append(riskCaption, riskSelect);

    riskSection.append(
      riskLabel,
      makeField(
        'Risk explanation',
        draft.risk_note,
        value => {
          draft.risk_note = value;
        }
      )
    );

    modal.appendChild(riskSection);

    // Footer
    const footer = document.createElement('div');
    footer.className = 'brief-editor-footer';

    const cancelButton = makeActionButton(
      'Cancel',
      'secondary-button',
      closeEditor
    );

    const saveButton = makeActionButton(
      'Save changes',
      'primary-button',
      saveEditor
    );

    footer.append(cancelButton, saveButton);
    modal.appendChild(footer);

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    function closeEditor() {
      overlay.remove();
    }

    function saveEditor() {
      if (!String(draft.project_title || '').trim()) {
        toast('Please enter a project title.');
        return;
      }

      if (!String(draft.project_summary || '').trim()) {
        toast('Please enter a project summary.');
        return;
      }

      draft.original_request = latestOriginalRequest;

      sections.forEach(sectionConfig => {
        draft[sectionConfig.key] =
          draft[sectionConfig.key].filter(item => {
            return sectionConfig.fields.some(([key]) =>
              String(item[key] || '').trim()
            );
          });
      });

      latestBrief = draft;

      renderBrief(latestBrief);
      persistActiveSaved();
      refreshWorkspace();

      document.dispatchEvent(
        new Event('briefready:brief-updated')
      );

      closeEditor();

      toast('Your complete project brief has been updated.');
    }

    closeButton.addEventListener('click', closeEditor);

    overlay.addEventListener('click', event => {
      if (event.target === overlay) {
        closeEditor();
      }
    });

    function handleEscape(event) {
      if (event.key === 'Escape') {
        closeEditor();
        document.removeEventListener('keydown', handleEscape);
      }
    }

    document.addEventListener('keydown', handleEscape);
  }

  // --------------------------------------------------
  // RENDER GENERATED BRIEF
  // --------------------------------------------------

  function renderBrief(brief) {
    latestBrief = brief;

    latestOriginalRequest =
      brief.original_request || latestOriginalRequest;

    latestBrief.original_request = latestOriginalRequest;

    prepareReportLayout();

    if ($('originalRequestText')) {
      $('originalRequestText').textContent =
        latestOriginalRequest || 'Original request not available.';
    }

    $('resultTitle').textContent =
      brief.project_title || 'Your project brief';

    $('resultSummary').textContent =
      brief.project_summary || 'No summary was provided.';

    renderList(
      'confirmedList',
      brief.confirmed_requirements,
      item => ({
        title: item.text,
        details: [
          `Confidence: ${item.confidence || 'Not specified'}`
        ],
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

    if (riskCard) {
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
    }

    $('riskNote').textContent =
      brief.risk_note || 'No additional risk explanation provided.';
      renderConflicts(brief.conflicts);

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

    resultsSection.classList.remove('hidden');

    resultsSection.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  }
// --------------------------------------------------
// REQUIREMENT CONFLICTS
// --------------------------------------------------

function renderConflicts(conflicts) {
  let container = $('conflictsList');

  if (!container) {
    container = document.createElement('div');
    container.id = 'conflictsList';
    container.className = 'panel';
    container.style.marginTop = '16px';

    const riskCard = document.querySelector('.risk-panel');

    if (riskCard) {
      riskCard.insertAdjacentElement('afterend', container);
    } else {
      resultsSection.appendChild(container);
    }
  }

  container.replaceChildren();

  const heading = document.createElement('h3');
  heading.textContent = 'Requirement Conflicts';
  container.appendChild(heading);

  const items = Array.isArray(conflicts) ? conflicts : [];

  if (!items.length) {
    const message = document.createElement('p');
    message.textContent = 'No requirement conflicts detected.';
    container.appendChild(message);
    return;
  }

  items.forEach(conflict => {
    const card = document.createElement('article');
    card.className = 'result-item';

    const title = document.createElement('strong');
    title.textContent =
      `${conflict.severity || 'Notice'} — ${conflict.type || 'Conflict'}`;

    const description = document.createElement('p');
    description.textContent = conflict.message || '';

    card.append(title, description);
    container.appendChild(card);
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
section(
  'REQUIREMENT CONFLICTS',
  brief.conflicts,
  item =>
    `${item.severity || 'Notice'} | ${item.type || 'Conflict'} | ${item.message || ''}`
),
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

    // Prevent duplicate analysis requests
    if (isAnalyzing) {
        return;
    }

    hideError();

    const originalRequest = projectRequest.value.trim();

    // 1. Empty input or spaces only
    if (!originalRequest) {
        showError("Please enter a project request.");
        projectRequest.focus();
        return;
    }

    // 2. Less than 25 characters
    if (originalRequest.length < 25) {
        showError(
            "Please enter a project request with at least 25 characters."
        );
        projectRequest.focus();
        return;
    }

    // 3. Only special characters
    if (!/[\p{L}\p{N}]/u.test(originalRequest)) {
        showError(
            "Please enter a meaningful project description using letters or numbers."
        );
        projectRequest.focus();
        return;
    }

    // 4. Maximum 12,000 characters
    if (originalRequest.length > 12000) {
        showError(
            "Project request must be 12,000 characters or fewer."
        );
        projectRequest.focus();
        return;
    }

    // Lock analysis before starting the request
    isAnalyzing = true;

    latestOriginalRequest = originalRequest;
    activeSavedId = null;

    try {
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
        hasSuccessfulAnalysis = true;
        toast('Your project brief is ready.');

    } catch (error) {
        showError(
            error.message || 'Something went wrong. Please try again.'
        );

    } finally {
        // Unlock analysis after success or failure
        isAnalyzing = false;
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

    if ($('breadcrumbTitle')) {
      $('breadcrumbTitle').textContent =
        labels[pageName] || 'Workspace';
    }

    if ($('sidebar')) {
      $('sidebar').classList.remove('open');
    }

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
      if (!project.brief) {
        toast('This saved project has no report data.');
        return;
      }

      activeSavedId = project.id;

      latestOriginalRequest =
        project.brief.original_request || '';

      renderBrief(
        JSON.parse(JSON.stringify(project.brief))
      );

      switchPage('create');

      // VERSION HISTORY FIX:
      // Notify round3.js after rendering the selected brief.
      // This lets it load the existing database version history.

      document.dispatchEvent(
        new CustomEvent('briefready:project-selected', {
          detail: {
            projectId: project.serverProjectId || null,
            brief: project.brief,
            originalRequest: project.brief.original_request || '',
            title: project.title || ''
          }
        })
      );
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

    if ($('dashCompleteness')) {
      $('dashCompleteness').textContent =
        average === null ? '—' : `${average}%`;
    }

    if ($('insightComplete')) {
      $('insightComplete').textContent =
        average === null ? '—' : `${average}%`;
    }

    if ($('savedCount')) {
      $('savedCount').textContent =
        `${saved.length} ${saved.length === 1 ? 'project' : 'projects'}`;
    }

    const recent = $('recentProjects');

    if (recent) {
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
    }

    renderSavedList();
  }

  function renderSavedList() {
    const container = $('savedProjects');

    if (!container) return;

    const query = (
      $('searchSaved')?.value || ''
    ).toLowerCase();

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

  if ($('sidebarCreate')) {
    $('sidebarCreate').addEventListener('click', () => {
      switchPage('create');
    });
  }

  if ($('mobileMenu')) {
    $('mobileMenu').addEventListener('click', () => {
      $('sidebar').classList.toggle('open');
    });
  }

  if ($('searchSaved')) {
    $('searchSaved').addEventListener('input', renderSavedList);
  }

  if ($('themeToggle')) {
    $('themeToggle').addEventListener('click', () => {
      document.body.classList.toggle('dark-theme');

      const dark =
        document.body.classList.contains('dark-theme');

      localStorage.setItem(
        'briefready_theme',
        dark ? 'dark' : 'light'
      );

      $('themeToggle').textContent = dark ? '☀' : '☾';
    });
  }

  if (localStorage.getItem('briefready_theme') === 'dark') {
    document.body.classList.add('dark-theme');

    if ($('themeToggle')) {
      $('themeToggle').textContent = '☀';
    }
  }

  // --------------------------------------------------
  // SAVE BUTTON
  // --------------------------------------------------

  $('saveBtn').addEventListener('click', () => {
    if (!latestBrief) return;

    const saved = getSaved();

    // Preserve the database project ID when updating a saved project.
    const existingEntry = saved.find(
      item => item.id === activeSavedId
    );

    const entry = {
      id: activeSavedId || (
        `${Date.now()}-${Math.random().toString(16).slice(2)}`
      ),

      serverProjectId: existingEntry?.serverProjectId || null,

      title: latestBrief.project_title || 'Untitled project',
      summary: latestBrief.project_summary || '',
      risk: latestBrief.overall_risk || 'Medium',
      completeness: completenessFor(latestBrief),
      date: new Date().toLocaleDateString(),

      brief: JSON.parse(JSON.stringify(latestBrief))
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
    hasSuccessfulAnalysis = false;
    isAnalyzing = false;
    setLoading(false);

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

  window.briefreadyGetCurrentBrief = () =>
    latestBrief ? JSON.parse(JSON.stringify(latestBrief)) : null;

  window.briefreadySetCurrentBrief = (brief) => {
    if (!brief || typeof brief !== 'object') return;

    latestBrief = JSON.parse(JSON.stringify(brief));
    latestOriginalRequest =
      brief.original_request || latestOriginalRequest;

    renderBrief(latestBrief);
    persistActiveSaved();

    document.dispatchEvent(
      new Event('briefready:brief-updated')
    );
  };

  // --------------------------------------------------
  // VERSION HISTORY FIX:
  // Store the database project ID against the selected
  // browser-saved project.
  // --------------------------------------------------

  window.briefreadySetServerProjectId = (serverProjectId) => {
    if (!activeSavedId || !serverProjectId) return;

    const saved = getSaved();

    const index = saved.findIndex(
      item => item.id === activeSavedId
    );

    if (index === -1) return;

    saved[index].serverProjectId = String(serverProjectId);

    setSaved(saved);
  };

})();


(() => {
  'use strict';

  const PROJECT_KEY = 'briefready_round3_project_id';
  const $ = (id) => document.getElementById(id);

  let projectId = localStorage.getItem(PROJECT_KEY);
  let busy = false;
  let selectionRequest = 0;

  const originalFetch = window.fetch.bind(window);

  // -----------------------------
  // Notifications
  // -----------------------------

  function toast(message) {
    const node = $('toast');

    if (node) {
      node.textContent = message;
      node.classList.add('show');

      setTimeout(() => node.classList.remove('show'), 2600);
    } else {
      window.alert(message);
    }
  }

  // -----------------------------
  // Current brief
  // -----------------------------

  function currentBrief() {
    return typeof window.briefreadyGetCurrentBrief === 'function'
      ? window.briefreadyGetCurrentBrief()
      : null;
  }

  function currentRequest(brief) {
    return (brief && brief.original_request) ||
      (window.briefreadyGetOriginalRequest &&
        window.briefreadyGetOriginalRequest()) || '';
  }

  function hasGeneratedBrief() {
    const brief = currentBrief();
    const results = $('resultsSection');

    return Boolean(
      brief &&
      results &&
      !results.classList.contains('hidden')
    );
  }

  function normalizeRequest(value) {
    return String(value || '')
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();
  }

  function setActiveProjectId(id) {
    projectId = id ? String(id) : null;

    if (projectId) {
      localStorage.setItem(PROJECT_KEY, projectId);

      if (typeof window.briefreadySetServerProjectId === 'function') {
        window.briefreadySetServerProjectId(projectId);
      }
    } else {
      localStorage.removeItem(PROJECT_KEY);
    }
  }

  // -----------------------------
  // API helper
  // -----------------------------

  async function api(url, options = {}) {
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );

    const response = await originalFetch(
      url,
      Object.assign({}, options, { headers })
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      const error = new Error(
        data.error || `Request failed (${response.status}).`
      );

      error.status = response.status;
      throw error;
    }

    return data;
  }

  function isNotFound(error) {
    return error.status === 404 ||
      /project not found/i.test(error.message || '');
  }

  // -----------------------------
  // HTML helpers
  // -----------------------------

  function make(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;

    return node;
  }

  function addButton(
    parent,
    label,
    action,
    secondary = true,
    initiallyDisabled = false
  ) {
    const button = make(
      'button',
      secondary
        ? 'secondary-button small-button'
        : 'primary-button',
      label
    );

    button.type = 'button';
    button.disabled = initiallyDisabled;

    button.addEventListener('click', async () => {
      if (busy || button.disabled) return;

      busy = true;
      button.disabled = true;

      try {
        await action();
      } catch (error) {
        toast(error.message || 'Something went wrong.');
      } finally {
        busy = false;
        button.disabled = false;
      }
    });

    parent.appendChild(button);
    return button;
  }

  // -----------------------------
  // Workspace panel
  // -----------------------------

  function panel() {
    let node = $('briefreadyRound3Panel');
    const page = $('page-create');

    const workspace = page
      ? page.querySelector('.workspace-grid')
      : null;

    const results = $('resultsSection');

    if (!workspace) return node || null;

    if (!node) {
      node = make('section', 'panel round3-panel');
      node.id = 'briefreadyRound3Panel';
    }

    const briefReady = hasGeneratedBrief();

    const anchor = briefReady && results
      ? results
      : workspace;

    if (anchor.nextElementSibling !== node) {
      anchor.insertAdjacentElement('afterend', node);
    }

    return node;
  }

  // -----------------------------
  // Save project
  // -----------------------------

  async function saveCurrentProject(saveVersion = true) {
    const brief = currentBrief();

    if (!brief || !hasGeneratedBrief()) {
      throw new Error('Analyze a request before saving a project.');
    }

    async function createOrUpdate(id) {
      return api('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          project_id: id,
          brief: brief,
          original_request: currentRequest(brief),
          save_version: saveVersion,
          change_note: saveVersion
            ? 'Updated from the brief editor'
            : 'Initial project save'
        })
      });
    }

    let data;

    try {
      data = await createOrUpdate(
        projectId ? String(projectId) : null
      );
    } catch (error) {
      if (projectId && isNotFound(error)) {
        setActiveProjectId(null);
        data = await createOrUpdate(null);
      } else {
        throw error;
      }
    }

    if (!data.project_id) {
      throw new Error('The server did not return a project ID.');
    }

    setActiveProjectId(data.project_id);

    return data;
  }

  // -----------------------------
  // Ensure project exists
  // -----------------------------

  async function ensureProject() {
    if (!currentBrief() || !hasGeneratedBrief()) {
      throw new Error('Analyze a request first.');
    }

    if (!projectId) {
      await saveCurrentProject(false);
    }

    return String(projectId);
  }

  // -----------------------------
  // Find an existing database project
  // -----------------------------

  async function resolveSavedProjectId(brief, title) {
    const request = normalizeRequest(
      brief && brief.original_request
    );

    if (!request) return null;

    const result = await api('/api/projects');
    const projects = Array.isArray(result.projects)
      ? result.projects
      : [];

    const matches = projects.filter(project =>
      normalizeRequest(project.original_request) === request
    );

    if (matches.length === 1) {
      return matches[0].id || matches[0].project_id || null;
    }

    if (matches.length > 1 && title) {
      const normalizedTitle = normalizeRequest(title);

      const titleMatches = matches.filter(project =>
        normalizeRequest(project.title) === normalizedTitle
      );

      if (titleMatches.length === 1) {
        return titleMatches[0].id ||
          titleMatches[0].project_id ||
          null;
      }
    }

    // Do not guess if more than one database project matches.
    return null;
  }

  // -----------------------------
  // Create client link
  // -----------------------------

  async function createClientLink(host) {
    const id = await ensureProject();
    let result;

    try {
      result = await api(`/api/projects/${id}/share`, {
        method: 'POST',
        body: '{}'
      });
    } catch (error) {
      if (!isNotFound(error)) throw error;

      setActiveProjectId(null);
      await saveCurrentProject(false);

      result = await api(
        `/api/projects/${projectId}/share`,
        {
          method: 'POST',
          body: '{}'
        }
      );
    }

    if (!result.url) {
      throw new Error(
        'The server did not return a client link. Check the share route in app.py.'
      );
    }

    const oldShare = host.querySelector('.round3-share');
    if (oldShare) oldShare.remove();

    const share = make('div', 'round3-share');

    share.append(
      make('strong', '', 'Client clarification link'),
      make('p', '', result.url)
    );

    const copy = make(
      'button',
      'secondary-button small-button',
      'Copy link'
    );

    copy.type = 'button';

    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(result.url);
        toast('Client link copied.');
      } catch (_) {
        window.prompt('Copy your client link:', result.url);
      }
    });

    share.append(
      copy,
      make(
        'small',
        '',
        'This link expires in 30 days. Anyone holding it can submit answers for this project.'
      )
    );

    host.appendChild(share);
    toast('Client link created successfully.');
  }

  // -----------------------------
  // Render workspace
  // -----------------------------

  async function renderPanel() {
    const host = panel();
    if (!host) return;

    host.replaceChildren();

    const briefReady = hasGeneratedBrief();
    const projectSaved = Boolean(projectId && briefReady);

    const heading = make('div', 'round3-heading');
    const intro = make('div');

    intro.append(
      make('span', 'eyebrow', 'COLLABORATION'),
      make('h2', '', 'Client Collaboration'),
      make(
        'p',
        '',
        'Save your project, share clarification links, review client answers and maintain an auditable brief history.'
      )
    );

    heading.appendChild(intro);
    host.appendChild(heading);

    const actions = make('div', 'round3-actions');

    addButton(
      actions,
      'Save / Sync project',
      async () => {
        await saveCurrentProject(true);
        toast('Latest brief and version saved.');
        await renderPanel();
      },
      false,
      !briefReady
    );

    addButton(
      actions,
      'Create client link',
      async () => createClientLink(host),
      true,
      !projectSaved
    );

    addButton(
      actions,
      'Revoke client link',
      async () => {
        const id = await ensureProject();

        await api(`/api/projects/${id}/share`, {
          method: 'DELETE'
        });

        const share = host.querySelector('.round3-share');
        if (share) share.remove();

        toast('Client link revoked.');
      },
      true,
      !projectSaved
    );

    addButton(
      actions,
      'Review client responses',
      async () => showResponses(host),
      true,
      !projectSaved
    );

    addButton(
      actions,
      'Validate brief',
      async () => showValidation(host),
      true,
      !projectSaved
    );

    addButton(
      actions,
      'Version history',
      async () => showVersions(host),
      true,
      !projectSaved
    );

    host.appendChild(actions);

    let helpText;

    if (!briefReady) {
      helpText =
        'This collaboration panel is ready. First generate your AI project brief.';
    } else if (!projectId) {
      helpText =
        'Your AI brief is ready. Select Save / Sync project to create and save your project before using collaboration features.';
    } else {
      helpText =
        `Active project ID: ${projectId}. Your project is saved. Use Save / Sync after editing the brief.`;
    }

    host.appendChild(make('p', 'round3-help', helpText));
  }

  // -----------------------------
  // Client responses
  // -----------------------------

  async function showResponses(host) {
    const id = await ensureProject();

    const result = await api(`/api/projects/${id}/responses`);
    const box = make('div', 'round3-output');

    box.appendChild(make('h3', '', 'Client responses'));

    if (!result.questions || !result.questions.length) {
      box.appendChild(
        make('p', '', 'No client clarification questions have been created yet.')
      );
    }

    (result.questions || []).forEach(q => {
      const card = make('article', 'round3-response-card');

      card.append(
        make('strong', '', q.question),
        make('p', '', `Reason: ${q.reason || 'Not specified'}`),
        make('p', '', `Status: ${q.status}`),
        make('p', '', `Client answer: ${q.response || 'No answer submitted yet.'}`)
      );

      if (q.review_note) {
        card.appendChild(make('small', '', `Review note: ${q.review_note}`));
      }

      if (q.response && q.status !== 'Accepted') {
        const controls = make('div', 'round3-actions');

        addButton(controls, 'Accept answer', async () => {
          await api(`/api/projects/${id}/questions/${q.id}/review`, {
            method: 'POST',
            body: JSON.stringify({ decision: 'accept', note: '' })
          });

          toast('Client answer accepted and added to the brief.');
          await showResponses(host);
        });

        addButton(controls, 'Reject answer', async () => {
          const note = window.prompt(
            'Reason for rejecting this answer (shown to the client):'
          );

          if (note === null) return;

          await api(`/api/projects/${id}/questions/${q.id}/review`, {
            method: 'POST',
            body: JSON.stringify({ decision: 'reject', note })
          });

          toast('Answer rejected with feedback.');
          await showResponses(host);
        });

        card.appendChild(controls);
      }

      box.appendChild(card);
    });

    replaceOutput(host, box);
  }

  // -----------------------------
  // Brief validation
  // -----------------------------

  async function showValidation(host) {
    const id = await ensureProject();

    const result = await api(`/api/projects/${id}/validate`, {
      method: 'POST',
      body: '{}'
    });

    const box = make('div', 'round3-output');

    box.append(
      make('h3', '', 'Project readiness assessment'),
      make('p', 'round3-readiness', result.readiness),
      make(
        'p',
        '',
        `Brief completeness: ${result.completeness}% · Confirmed: ${result.confirmed_count} · Missing: ${result.missing_count} · Unclear: ${result.unclear_count} · Open responses: ${result.open_client_responses}`
      )
    );

    if (!result.flags || !result.flags.length) {
      box.appendChild(
        make('p', '', 'No validation flags were detected by the current checks.')
      );
    }

    (result.flags || []).forEach(flag => {
      const row = make('article', 'round3-response-card');

      row.append(
        make('strong', '', `${flag.severity} · ${flag.type}`),
        make('p', '', flag.message)
      );

      box.appendChild(row);
    });

    box.appendChild(make('small', '', result.disclaimer || ''));
    replaceOutput(host, box);
  }

  // -----------------------------
  // Version history
  // -----------------------------

  async function showVersions(host) {
    // Important: viewing history must NOT create a project or version.
    if (!projectId) {
      const box = make('div', 'round3-output');

      box.append(
        make('h3', '', 'Version history'),
        make(
          'p',
          '',
          'No database project is linked to this saved project yet. Save / Sync the project once to connect it to version history.'
        )
      );

      replaceOutput(host, box);
      return;
    }

    const id = String(projectId);
    const result = await api(`/api/projects/${id}/versions`);

    const box = make('div', 'round3-output');
    box.appendChild(make('h3', '', 'Version history'));

    const versions = Array.isArray(result.versions)
      ? result.versions
      : [];

    if (!versions.length) {
      box.appendChild(make('p', '', 'No saved versions yet.'));
    }

    versions.slice().reverse().forEach(version => {
      const card = make('article', 'round3-response-card');

      card.append(
        make('strong', '', `Version ${version.version_number}`),
        make('p', '', version.change_note || 'Saved brief'),
        make('small', '', version.created_at || '')
      );

      // Show a snapshot when the API includes its brief data.
      if (version.brief) {
        const view = make(
          'button',
          'secondary-button small-button',
          'View this version'
        );

        view.type = 'button';

        view.addEventListener('click', () => {
          const preview = make('pre', 'round3-version-preview');

          preview.style.whiteSpace = 'pre-wrap';
          preview.style.overflowWrap = 'anywhere';
          preview.textContent = JSON.stringify(version.brief, null, 2);

          const oldPreview = card.querySelector('.round3-version-preview');
          if (oldPreview) oldPreview.remove();

          card.appendChild(preview);
        });

        card.appendChild(view);
      }

      const restore = make(
        'button',
        'secondary-button small-button',
        'Restore this version'
      );

      restore.type = 'button';

      restore.addEventListener('click', async () => {
        if (!window.confirm(
          `Restore version ${version.version_number}? A new backup version will be created.`
        )) {
          return;
        }

        try {
          const restored = await api(
            `/api/projects/${id}/versions/${version.id}/restore`,
            {
              method: 'POST',
              body: '{}'
            }
          );

          if (
            typeof window.briefreadySetCurrentBrief === 'function'
          ) {
            window.briefreadySetCurrentBrief(restored.brief);
          }

          toast('Version restored to the report editor.');
          await showVersions(host);
        } catch (error) {
          toast(error.message || 'Unable to restore this version.');
        }
      });

      card.appendChild(restore);
      box.appendChild(card);
    });

    replaceOutput(host, box);
  }

  // -----------------------------
  // Replace output section
  // -----------------------------

  function replaceOutput(host, box) {
    const old = host.querySelector('.round3-output');
    if (old) old.remove();

    host.appendChild(box);
  }

  // -----------------------------
  // Saved project selection
  // -----------------------------

  async function handleProjectSelected(event) {
    const requestNumber = ++selectionRequest;
    const detail = event.detail || {};

    // Use the stored database ID when available.
    let selectedId = detail.projectId
      ? String(detail.projectId)
      : null;

    // For older saved entries, try to find the existing database project.
    if (!selectedId) {
      try {
        selectedId = await resolveSavedProjectId(
          detail.brief,
          detail.title
        );
      } catch (error) {
        console.error('Could not look up saved project:', error);
      }
    }

    // Ignore an older lookup if the user opened another project meanwhile.
    if (requestNumber !== selectionRequest) return;

    setActiveProjectId(selectedId);

    // Wait until the saved brief has been rendered by script.js.
    await Promise.resolve();

    if (requestNumber !== selectionRequest) return;

    await renderPanel();

    if (requestNumber !== selectionRequest) return;

    const host = $('briefreadyRound3Panel');
    if (host) {
      await showVersions(host);
    }
  }

  document.addEventListener(
    'briefready:project-selected',
    handleProjectSelected
  );

  // -----------------------------
  // Initialize
  // -----------------------------

  function initializePanel() {
    renderPanel();
  }

  // Detect successful AI analysis.
  window.fetch = async (...args) => {
    const response = await originalFetch(...args);

    try {
      const url = typeof args[0] === 'string'
        ? args[0]
        : args[0].url;

      if (url && url.includes('/api/analyze') && response.ok) {
        const copy = response.clone();
        const data = await copy.json();

        if (data.success && data.brief) {
          setActiveProjectId(null);

          setTimeout(() => renderPanel(), 100);
        }
      }
    } catch (_) {}

    return response;
  };

  // Detect brief edits.
  document.addEventListener(
    'briefready:brief-updated',
    () => renderPanel()
  );

  // Detect new analysis button.
  const newAnalysisButton = $('newAnalysisBtn');

  if (newAnalysisButton) {
    newAnalysisButton.addEventListener('click', () => {
      setActiveProjectId(null);
      setTimeout(() => renderPanel(), 50);
    });
  }

  document.addEventListener('DOMContentLoaded', initializePanel);

  if (document.readyState !== 'loading') {
    initializePanel();
  }
})();

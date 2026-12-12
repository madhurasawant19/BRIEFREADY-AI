
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const API = '/api/projects';
  const STORAGE_KEY = 'briefready_saved_projects_v1';

  let activeProjectId = null;
  let busy = false;

  // --------------------------------------------------
  // HELPERS
  // --------------------------------------------------

  function getSavedProjects() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '[]'
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function saveLocalProjects(projects) {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(projects)
    );
  }

  function getCurrentBrief() {
    return window.briefreadyGetCurrentBrief?.() || null;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);
  }

  function notify(message) {
    const toast = $('toast');

    if (toast) {
      toast.textContent = message;
      toast.classList.add('show');

      setTimeout(() => toast.classList.remove('show'), 2800);
    } else {
      alert(message);
    }
  }

  async function api(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('The server returned an invalid response.');
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        data.error || `Request failed (${response.status}).`
      );
    }

    return data;
  }

  function setBusy(button, value, originalText) {
    if (!button) return;

    button.disabled = value;
    button.textContent = value ? 'Please wait...' : originalText;
  }

  // --------------------------------------------------
  // ROUND 3 USER INTERFACE
  // --------------------------------------------------

  function addStyles() {
    if ($('round3Styles')) return;

    const style = document.createElement('style');
    style.id = 'round3Styles';

    style.textContent = `
      .round3-panel {
        margin-top: 20px;
        overflow-anchor: none;
        scroll-behavior: auto;
        padding: 20px;
        border: 1px solid var(--line);
        border-radius: 14px;
        background: var(--surface);
        color: var(--text);
      }

      .round3-panel h3 {
        margin: 0 0 8px;
        font-size: 16px;
      }

      .round3-panel p {
        font-size: 12px;
        line-height: 1.6;
        color: var(--muted);
      }

      .round3-actions {
        display: flex;
        gap: 9px;
        flex-wrap: wrap;
        margin: 13px 0;
      }

      .round3-panel button,
      .round3-panel select {
        padding: 9px 13px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        color: var(--text);
        cursor: pointer;
        font-size: 12px;
      }

      .round3-panel button:disabled {
        opacity: .5;
        cursor: not-allowed;
      }

      .round3-panel button.primary {
        background: var(--primary);
        color: white;
        border-color: var(--primary);
      }

      .round3-item {
        border: 1px solid var(--line);
        border-radius: 10px;
        padding: 13px;
        margin: 10px 0;
        overflow-wrap: anywhere;
      }

      .round3-item strong {
        display: block;
        font-size: 12px;
        margin-bottom: 6px;
      }

      .round3-item p {
        margin: 5px 0;
      }

      .round3-status {
        display: inline-block;
        font-size: 10px;
        padding: 4px 8px;
        border-radius: 20px;
        background: var(--surface-2);
        margin-top: 5px;
      }

      .round3-link {
        display: block;
        width: 100%;
        box-sizing: border-box;
        padding: 11px;
        border: 1px solid var(--line);
        border-radius: 8px;
        background: var(--surface-2);
        color: var(--text);
        font-size: 11px;
        overflow-wrap: anywhere;
        margin: 10px 0;
      }

      .round3-empty {
        padding: 14px;
        border-radius: 9px;
        background: var(--surface-2);
        color: var(--muted);
        font-size: 12px;
      }

      .round3-warning {
        border-left: 3px solid #d97706;
      }

      .round3-success {
        border-left: 3px solid #16a34a;
      }

      .round3-danger {
        border-left: 3px solid #dc2626;
      }

      .round3-section-title {
        margin-top: 20px !important;
      }
    `;

    document.head.appendChild(style);
  }
  function positionPanel() {
    const panel = $('round3Workspace');
    const page = $('page-create');

    const workspace = page
        ? page.querySelector('.workspace-grid')
        : null;

    const results = $('resultsSection');

    if (!panel || !workspace) return;

    const reportVisible = results &&
        !results.classList.contains('hidden');

    const anchor = reportVisible ? results : workspace;

    if (anchor.nextElementSibling !== panel) {
        anchor.insertAdjacentElement('afterend', panel);
    }
}

  function createPanel() {
    const page = $('page-create');

    const workspace = page
        ? page.querySelector('.workspace-grid')
        : null;

    const results = $('resultsSection');

    if (!workspace) {
        console.error('workspace-grid not found.');
        return;
    }

    let panel = $('round3Workspace');

if (panel) {
    positionPanel();
    return;
}

panel = document.createElement('section');
    panel.id = 'round3Workspace';
    panel.className = 'round3-panel';

    panel.innerHTML = `
      <h3>Project Workspace</h3>
      <p>
        Manage client clarifications, review responses,
        validate requirements and track brief versions.
      </p>

      <div class="round3-actions">
        <button id="r3SaveProject" class="primary">
          Save to Database
        </button>

        <button id="r3LoadProjects">
          Refresh Projects
        </button>

        <button id="r3Validate">
          Validate Requirements
        </button>
      </div>

      <div id="r3ProjectStatus" class="round3-empty">
        Save this brief to begin using workspace.
      </div>

      <h3 class="round3-section-title">Client Clarification</h3>

      <div class="round3-actions">
        <button id="r3CreateLink" class="primary">
          Create Client Link
        </button>

        <button id="r3RevokeLink">
          Revoke Client Link
        </button>

        <button id="r3RefreshResponses">
          Refresh Responses
        </button>
      </div>

      <div id="r3ShareLink"></div>
      <div id="r3Responses"></div>

      <h3 class="round3-section-title">Requirement Validation</h3>
      <div id="r3Validation" class="round3-empty">
        Select Validate Requirements to check this brief.
      </div>

      <h3 class="round3-section-title">Version History</h3>
      <div class="round3-actions">
        <button id="r3RefreshVersions">
          Refresh History
        </button>
      </div>

      <div id="r3Versions"></div>
    `;

const reportVisible = results &&
    !results.classList.contains('hidden');

const anchor = reportVisible ? results : workspace;

anchor.insertAdjacentElement('afterend', panel);

$('r3SaveProject').addEventListener(
    'click',
    saveProject
);

    $('r3LoadProjects').addEventListener(
      'click',
      loadProjects
    );

    $('r3Validate').addEventListener(
      'click',
      validateProject
    );

    $('r3CreateLink').addEventListener(
      'click',
      createShareLink
    );

    $('r3RevokeLink').addEventListener(
      'click',
      revokeShareLink
    );

    $('r3RefreshResponses').addEventListener(
      'click',
      loadResponses
    );

    $('r3RefreshVersions').addEventListener(
      'click',
      loadVersions
    );
  }
  
  // --------------------------------------------------
  // PROJECT SAVING
  // --------------------------------------------------

  async function saveProject() {
    if (busy) return;

    const brief = getCurrentBrief();

    if (!brief) {
      notify('Generate a project brief first.');
      return;
    }

    const original = String(
      brief.original_request || ''
    ).trim();

    if (!original) {
      notify('The original client request is missing.');
      return;
    }

    busy = true;

    const button = $('r3SaveProject');
    setBusy(button, true, 'Save to Database');

    try {
      const data = await api(API, {
        method: 'POST',
        body: JSON.stringify({
          project_id: activeProjectId,
          original_request: original,
          brief: brief,
          save_version: true,
          change_note: 'Saved from workspace'
        })
      });

      activeProjectId = data.project_id;

      // Store the database ID alongside the browser entry.
      const projects = getSavedProjects();

      if (projects.length) {
        const entry = projects.find(
          item => item.serverProjectId === activeProjectId
        ) || projects[0];

        if (entry) {
          entry.serverProjectId = activeProjectId;
          saveLocalProjects(projects);
        }
      }

      window.briefreadySetServerProjectId?.(
        activeProjectId
      );

      renderProjectStatus(
        data.title,
        activeProjectId
      );

      notify('Project saved to the database.');

      await loadVersions();
      await loadResponses();

    } catch (error) {
      notify(error.message);
    } finally {
      busy = false;
      setBusy(button, false, 'Save to Database');
    }
  }

  function renderProjectStatus(title, id) {
    const box = $('r3ProjectStatus');
    if (!box) return;

    box.className = 'round3-item round3-success';

    box.innerHTML = `
      <strong>Database project saved</strong>
      <p>${escapeHTML(title || 'Untitled project')}</p>
      <p>Project ID: ${escapeHTML(id)}</p>
      <span class="round3-status">Saved</span>
    `;
  }
  // --------------------------------------------------
  // LOAD PROJECTS
  // --------------------------------------------------

  async function loadProjects() {
    try {
      const data = await api(API);

      const projects = data.projects || [];

      const box = $('r3ProjectStatus');

      if (!projects.length) {
        box.className = 'round3-empty';
        box.textContent = 'No database projects found.';
        return;
      }

      box.innerHTML = `
        <strong>Database Projects (${projects.length})</strong>
        <p>Select a project to reopen it.</p>
        <select id="r3ProjectPicker">
          <option value="">Choose a project...</option>
          ${projects.map(project => `
            <option value="${escapeHTML(project.id)}">
              ${escapeHTML(project.title)}
            </option>
          `).join('')}
        </select>
      `;

      $('r3ProjectPicker').addEventListener(
        'change',
        async event => {
          const id = event.target.value;
          if (!id) return;

          await openProject(id);
        }
      );

    } catch (error) {
      notify(error.message);
    }
  }

  async function openProject(projectId) {
    try {
      const data = await api(
        `${API}/${encodeURIComponent(projectId)}`
      );

      const project = data.project;

      activeProjectId = project.id;

      window.briefreadySetCurrentBrief?.(
        project.brief
      );

      renderProjectStatus(
        project.title,
        project.id
      );

      await loadResponses();
      await loadVersions();

      notify('Project opened successfully.');

    } catch (error) {
      notify(error.message);
    }
  }

  // --------------------------------------------------
  // CLIENT SHARE LINK
  // --------------------------------------------------

  async function createShareLink() {
    if (!activeProjectId) {
      notify('Save the project to the database first.');
      return;
    }

    const button = $('r3CreateLink');
    setBusy(button, true, 'Create Client Link');

    try {
      const data = await api(
        `${API}/${encodeURIComponent(activeProjectId)}/share`,
        { method: 'POST', body: '{}' }
      );

      const container = $('r3ShareLink');

      container.innerHTML = `
        <div class="round3-item round3-success">
          <strong>Client link created</strong>
          <p>This link expires after 30 days.</p>
          <input
            class="round3-link"
            id="r3ClientUrl"
            readonly
            value="${escapeHTML(data.url)}"
          >
          <div class="round3-actions">
            <button id="r3CopyLink">Copy Client Link</button>
          </div>
        </div>
      `;

      $('r3CopyLink').addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(data.url);
          notify('Client link copied.');
        } catch {
          $('r3ClientUrl').select();
          notify('Select and copy the link manually.');
        }
      });

      notify('Client link created successfully.');

    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(button, false, 'Create Client Link');
    }
  }

  async function revokeShareLink() {
    if (!activeProjectId) {
      notify('Open or save a project first.');
      return;
    }

    if (!confirm('Revoke this client link?')) return;

    try {
      await api(
        `${API}/${encodeURIComponent(activeProjectId)}/share`,
        { method: 'DELETE' }
      );

      $('r3ShareLink').innerHTML = `
        <div class="round3-item round3-warning">
          <strong>Client link revoked</strong>
          <p>The previous link can no longer be used.</p>
        </div>
      `;

      notify('Client link revoked.');

    } catch (error) {
      notify(error.message);
    }
  }

  // --------------------------------------------------
  // CLIENT RESPONSES
  // --------------------------------------------------

  async function loadResponses() {
    if (!activeProjectId) return;

    const container = $('r3Responses');

    try {
      const data = await api(
        `${API}/${encodeURIComponent(activeProjectId)}/responses`
      );

      const questions = data.questions || [];

      container.replaceChildren();

      if (!questions.length) {
        container.innerHTML = `
          <div class="round3-empty">
            No client clarification questions found.
          </div>
        `;
        return;
      }

      questions.forEach(question => {
        const card = document.createElement('div');
        card.className = 'round3-item';

        const heading = document.createElement('strong');
        heading.textContent = question.question;

        const status = document.createElement('span');
        status.className = 'round3-status';
        status.textContent = question.status;

        card.append(heading, status);

        if (question.reason) {
          const reason = document.createElement('p');
          reason.textContent = `Reason: ${question.reason}`;
          card.appendChild(reason);
        }

        const response = document.createElement('p');
        response.textContent = question.response
          ? `Client response: ${question.response}`
          : 'Waiting for the client response.';

        card.appendChild(response);

        if (question.review_note) {
          const note = document.createElement('p');
          note.textContent = `Review note: ${question.review_note}`;
          card.appendChild(note);
        }

        if (
          question.response &&
          question.status === 'Awaiting review'
        ) {
          const actions = document.createElement('div');
          actions.className = 'round3-actions';

          const accept = document.createElement('button');
          accept.textContent = 'Accept Response';
          accept.className = 'primary';

          const reject = document.createElement('button');
          reject.textContent = 'Reject Response';

          accept.addEventListener('click', (event) => {
    event.preventDefault();
    event.currentTarget.blur();
    reviewResponse(question.id, 'accept');
});

          reject.addEventListener('click', () => {
            reviewResponse(question.id, 'reject');
          });

          actions.append(accept, reject);
          card.appendChild(actions);
        }

        container.appendChild(card);
      });

    } catch (error) {
      container.textContent = error.message;
    }
  }

  
async function reviewResponse(questionId, decision) {
    if (!activeProjectId) return;

    const note = prompt('Optional review note:', '');
    if (note === null) return;

    try {
        const data = await api(
            `${API}/${encodeURIComponent(activeProjectId)}/questions/${questionId}/review`,
            {
                method: 'POST',
                body: JSON.stringify({
                    decision,
                    note
                })
            }
        );

        if (data.brief) {
            window.briefreadySetCurrentBrief?.(data.brief);
        }

        // Remember the current page position.
        const scrollPosition = window.scrollY;

        // Remove focus from the button before its card is recreated.
        if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
        }

        notify(
            decision === 'accept'
                ? 'Client response accepted.'
                : 'Client response rejected.'
        );

        await loadResponses();

        // Restore the original position after rendering finishes.
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                window.scrollTo({
                    top: scrollPosition,
                    left: 0,
                    behavior: 'instant'
                });
            });
        });

    } catch (error) {
        notify(error.message);
    }
}


  // --------------------------------------------------
  // REQUIREMENT VALIDATION
  // --------------------------------------------------

  async function validateProject() {
    if (!activeProjectId) {
      notify('Save the project to the database first.');
      return;
    }

    const button = $('r3Validate');
    setBusy(button, true, 'Validate Requirements');

    try {
      const data = await api(
        `${API}/${encodeURIComponent(activeProjectId)}/validate`,
        {
          method: 'POST',
          body: '{}'
        }
      );

      const container = $('r3Validation');

      container.replaceChildren();

      const summary = document.createElement('div');
      summary.className = 'round3-item round3-success';

      summary.innerHTML = `
        <strong>Readiness: ${escapeHTML(data.readiness)}</strong>
        <p>Completeness: ${Number(data.completeness) || 0}%</p>
        <p>Confirmed requirements: ${data.confirmed_count}</p>
        <p>Missing information: ${data.missing_count}</p>
        <p>Unclear requirements: ${data.unclear_count}</p>
        <p>Open client responses: ${data.open_client_responses}</p>
      `;

      container.appendChild(summary);

      const flags = data.flags || [];

      if (!flags.length) {
        const empty = document.createElement('div');
        empty.className = 'round3-empty';
        empty.textContent = 'No validation issues detected.';
        container.appendChild(empty);
      }

      flags.forEach(flag => {
        const item = document.createElement('div');
        item.className = 'round3-item round3-warning';

        const heading = document.createElement('strong');
        heading.textContent =
          `${flag.severity || 'Notice'} — ${flag.type || 'Validation'}`;

        const message = document.createElement('p');
        message.textContent = flag.message || '';

        item.append(heading, message);
        container.appendChild(item);
      });

      const disclaimer = document.createElement('p');
      disclaimer.textContent = data.disclaimer || '';
      container.appendChild(disclaimer);

      // Also show detected AI conflict information.
      const brief = getCurrentBrief();
      const conflicts = brief?.conflicts || [];

      conflicts.forEach(conflict => {
        const item = document.createElement('div');
        item.className = 'round3-item round3-danger';

        item.innerHTML = `
          <strong>${escapeHTML(conflict.severity)} — ${escapeHTML(conflict.type)}</strong>
          <p>${escapeHTML(conflict.message)}</p>
        `;

        container.appendChild(item);
      });

      notify('Requirement validation completed.');

    } catch (error) {
      $('r3Validation').textContent = error.message;
    } finally {
      setBusy(button, false, 'Validate Requirements');
    }
  }

  // --------------------------------------------------
  // VERSION HISTORY
  // --------------------------------------------------

  async function loadVersions() {
    if (!activeProjectId) return;

    const container = $('r3Versions');

    try {
      const data = await api(
        `${API}/${encodeURIComponent(activeProjectId)}/versions`
      );

      const versions = data.versions || [];

      container.replaceChildren();

      if (!versions.length) {
        container.innerHTML = `
          <div class="round3-empty">
            No previous versions are available.
          </div>
        `;
        return;
      }

      versions.slice().reverse().forEach(version => {
        const card = document.createElement('div');
        card.className = 'round3-item';

        const title = document.createElement('strong');
        title.textContent = `Version ${version.version_number}`;

        const note = document.createElement('p');
        note.textContent = version.change_note || 'Saved brief';

        const date = document.createElement('p');
        date.textContent = version.created_at
          ? new Date(version.created_at).toLocaleString()
          : 'Date unavailable';

        const restore = document.createElement('button');
        restore.textContent = 'Restore this version';

        restore.addEventListener('click', async () => {
          await restoreVersion(version.id);
        });

        card.append(title, note, date, restore);
        container.appendChild(card);
      });

    } catch (error) {
      container.textContent = error.message;
    }
  }

  async function restoreVersion(versionId) {
    if (!confirm('Restore this version of the project brief?')) {
      return;
    }

    try {
      const data = await api(
        `${API}/${encodeURIComponent(activeProjectId)}/versions/${versionId}/restore`,
        {
          method: 'POST',
          body: '{}'
        }
      );

      if (data.brief) {
        window.briefreadySetCurrentBrief?.(data.brief);
      }

      notify('Previous version restored.');

      await loadVersions();

    } catch (error) {
      notify(error.message);
    }
  }

  // --------------------------------------------------
  // AUTOMATIC SYNCHRONIZATION
  // --------------------------------------------------

  async function synchronizeBrief() {
    if (!activeProjectId || busy) return;

    const brief = getCurrentBrief();
    if (!brief) return;

    try {
      await api(
        `${API}/${encodeURIComponent(activeProjectId)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            brief,
            change_note: 'Brief edited',
            save_version: true
          })
        });

      notify('Database brief updated.');

    } catch (error) {
      notify(
        `Database synchronization failed: ${error.message}`
      );
    }
  }

  document.addEventListener(
    'briefready:brief-updated',
    synchronizeBrief
  );

  // --------------------------------------------------
  // CONNECT TO EXISTING SAVE BUTTON
  // --------------------------------------------------

  // script.js registers its save handler first.
  // This handler runs after that handler has updated localStorage.
  $('saveBtn')?.addEventListener('click', () => {
    setTimeout(async () => {
      const saved = getSavedProjects();

      if (!saved.length) return;

      const latest = saved[0];

      if (latest.serverProjectId) {
        activeProjectId = latest.serverProjectId;
      }

      await saveProject();
    }, 100);
  });

  // --------------------------------------------------
  // INITIALIZATION
  // --------------------------------------------------

  function initialize() {
    addStyles();
    createPanel();

    const results = $('resultsSection');

    if (results) {
        const observer = new MutationObserver(() => {
            positionPanel();
        });

        observer.observe(results, {
            attributes: true,
            attributeFilter: ['class', 'hidden']
        });
    }

    // Restore the database ID for the most recent local project.
    const saved = getSavedProjects();

    const current = saved.find(
      item => item.serverProjectId
    );

    if (current) {
      activeProjectId = current.serverProjectId;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      initialize
    );
  } else {
    initialize();
  }

})();


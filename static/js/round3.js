
(() => {
  'use strict';

  const STORAGE_KEY = 'briefready_round3_project_id';
  const BRIEF_KEY = 'briefready_round3_current_brief';
  const REQUEST_KEY = 'briefready_round3_original_request';

  let currentProjectId = localStorage.getItem(STORAGE_KEY);
  let currentBrief = null;
  let currentRequest = localStorage.getItem(REQUEST_KEY) || '';
  let shareUrl = '';

  try {
    currentBrief = JSON.parse(localStorage.getItem(BRIEF_KEY));
  } catch {
    currentBrief = null;
  }

  const $ = (id) => document.getElementById(id);

  async function api(url, options = {}) {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }

    return data;
  }

  function showStatus(message, isError = false) {
    const status = $('round3Status');
    if (!status) return;

    status.textContent = message;
    status.classList.toggle('round3-error', isError);
  }

  function showOutput(message) {
    const output = $('round3Output');
    if (!output) return;

    output.replaceChildren();
    addText(output, 'p', message);
  }

  function addText(parent, tag, value, className = '') {
    const node = document.createElement(tag);
    node.textContent = value || '';

    if (className) node.className = className;

    parent.appendChild(node);
    return node;
  }

  function addButton(parent, label, callback) {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'secondary-button small-button';
    button.textContent = label;

    button.addEventListener('click', callback);
    parent.appendChild(button);

    return button;
  }

  function enableActions() {
    const ids = [
      'createShareBtn',
      'responsesBtn',
      'validateBtn',
      'saveVersionBtn',
      'versionsBtn',
      'revokeShareBtn'
    ];

    ids.forEach(id => {
      const button = $(id);
      if (button) button.disabled = !currentProjectId;
    });
  }

  function addPanel() {
    if ($('round3Panel')) return;

    const panel = document.createElement('section');

    panel.id = 'round3Panel';
    panel.className = 'panel round3-panel';

    panel.innerHTML = `
      <div class="round3-heading">
        <div>
          <div class="eyebrow">CLIENT COLLABORATION</div>
          <h2>Client clarification & project validation</h2>
          <p>Share questions, review client answers, validate requirements and track brief versions.</p>
        </div>

        <span class="round3-status" id="round3Status">
          ${currentProjectId ? 'Project connected' : 'Waiting for project analysis'}
        </span>
      </div>

      <div class="round3-actions">
        <button class="secondary-button" id="createShareBtn" disabled>
          ↗ Create client link
        </button>

        <button class="secondary-button" id="revokeShareBtn" disabled>
          Revoke link
        </button>

        <button class="secondary-button" id="responsesBtn" disabled>
          View client responses
        </button>

        <button class="secondary-button" id="validateBtn" disabled>
          ✓ Validate requirements
        </button>

        <button class="secondary-button" id="saveVersionBtn" disabled>
          ＋ Save new version
        </button>

        <button class="secondary-button" id="versionsBtn" disabled>
          View version history
        </button>
      </div>

      <div class="round3-share hidden" id="shareResult">
        <strong>Client sharing link</strong>
        <p id="shareUrlText"></p>
        <button class="secondary-button small-button" id="copyShareBtn">
          Copy link
        </button>
        <small>
          Anyone with this link can submit answers until it expires
          or is revoked. Share it only with the intended client.
        </small>
      </div>

      <div class="round3-output" id="round3Output">
        ${
          currentProjectId
            ? 'Your project is connected. You can manage client responses and versions.'
            : 'Analyze a project request to connect it to the workspace.'
        }
      </div>
    `;

    const results = $('resultsSection');

    if (!results) {
      console.error('BRIEFREADY: resultsSection was not found.');
      return;
    }

    results.insertAdjacentElement('afterend', panel);

    $('createShareBtn').addEventListener('click', createShareLink);
    $('revokeShareBtn').addEventListener('click', revokeShareLink);
    $('responsesBtn').addEventListener('click', loadResponses);
    $('validateBtn').addEventListener('click', validateProject);
    $('saveVersionBtn').addEventListener('click', saveVersion);
    $('versionsBtn').addEventListener('click', loadVersions);

    $('copyShareBtn').addEventListener('click', copyShareLink);

    enableActions();
  }

  async function saveProjectToDatabase(brief, originalRequest) {
    currentBrief = brief;
    currentRequest = originalRequest;

    localStorage.setItem(BRIEF_KEY, JSON.stringify(brief));
    localStorage.setItem(REQUEST_KEY, originalRequest);

    showStatus('Saving project to database...');

    try {
      const result = await api('/api/projects', {
        method: 'POST',
        body: JSON.stringify({
          brief: brief,
          original_request: originalRequest
        })
      });

      currentProjectId = String(result.project_id);

      localStorage.setItem(STORAGE_KEY, currentProjectId);

      enableActions();

      showStatus(`Project saved · Version ${result.version || 1}`);

      showOutput(
        'Project saved successfully. You can now create a client link, review responses, validate requirements and manage versions.'
      );

    } catch (error) {
      console.error('Project save failed:', error);

      currentProjectId = null;
      localStorage.removeItem(STORAGE_KEY);

      enableActions();

      showStatus(error.message, true);
      showOutput('Analysis completed, but saving the project failed. Please check the server.');
    }
  }

  async function createShareLink() {
    if (!currentProjectId) {
      showStatus('Please analyze a project first.', true);
      return;
    }

    try {
      showStatus('Creating client link...');

      const result = await api(
        `/api/projects/${currentProjectId}/share`,
        {
          method: 'POST',
          body: JSON.stringify({
            expires_in_days: 7
          })
        }
      );

      shareUrl = result.share_url;

      $('shareUrlText').textContent = shareUrl;
      $('shareResult').classList.remove('hidden');

      showStatus('Client link created successfully.');

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  async function copyShareLink() {
    if (!shareUrl) return;

    try {
      await navigator.clipboard.writeText(shareUrl);
      showStatus('Client link copied.');
    } catch {
      showStatus('Copy failed. Please copy the link manually.', true);
    }
  }

  async function revokeShareLink() {
    if (!currentProjectId) return;

    if (!confirm('Are you sure you want to revoke this client link?')) {
      return;
    }

    try {
      await api(
        `/api/projects/${currentProjectId}/share`,
        { method: 'DELETE' }
      );

      shareUrl = '';
      $('shareResult').classList.add('hidden');

      showStatus('Client link revoked successfully.');

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  async function loadResponses() {
    if (!currentProjectId) return;

    try {
      showStatus('Loading client responses...');

      const result = await api(
        `/api/projects/${currentProjectId}/responses`
      );

      const output = $('round3Output');
      output.replaceChildren();

      addText(output, 'h3', 'Client responses');

      if (!result.responses || result.responses.length === 0) {
        addText(output, 'p', 'No client responses have been submitted yet.');
        showStatus('No responses available.');
        return;
      }

      result.responses.forEach(item => {
        const card = document.createElement('article');
        card.className = 'round3-response-card';

        addText(card, 'strong', item.question);
        addText(card, 'p', item.response || 'Waiting for client response.');
        addText(card, 'small', `Status: ${item.status}`);

        if (
          item.response &&
          item.status === 'Response received - review required'
        ) {
          const actions = document.createElement('div');
          actions.className = 'round3-actions';

          addButton(actions, 'Accept answer', () => {
            reviewResponse(item.id, 'accept');
          });

          addButton(actions, 'Reject answer', () => {
            reviewResponse(item.id, 'reject');
          });

          card.appendChild(actions);
        }

        output.appendChild(card);
      });

      showStatus('Client responses loaded.');

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  async function reviewResponse(questionId, decision) {
    if (!currentProjectId) return;

    const note = prompt('Optional review note:');

    if (note === null) return;

    try {
      await api(
        `/api/projects/${currentProjectId}/responses/${questionId}/review`,
        {
          method: 'POST',
          body: JSON.stringify({
            decision: decision,
            note: note
          })
        }
      );

      showStatus(
        decision === 'accept'
          ? 'Answer accepted.'
          : 'Answer rejected.'
      );

      await loadResponses();

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  async function validateProject() {
    if (!currentProjectId) return;

    try {
      showStatus('Validating requirements...');

      const result = await api(
        `/api/projects/${currentProjectId}/validate`
      );

      const output = $('round3Output');
      output.replaceChildren();

      addText(output, 'h3', 'Requirement validation');

      addText(
        output,
        'p',
        `Readiness: ${result.readiness}`,
        'round3-readiness'
      );

      addText(
        output,
        'p',
        `Open clarifications: ${result.open_clarifications}`
      );

      addText(output, 'p', result.note);

      if (!result.flags || result.flags.length === 0) {
        addText(output, 'p', 'No automated validation flags were found.');
      } else {
        result.flags.forEach(flag => {
          const card = document.createElement('article');
          card.className = 'round3-response-card';

          addText(card, 'strong', flag.type.replaceAll('_', ' '));

          addText(
            card,
            'p',
            flag.requirement ||
              (flag.requirements || []).join(' / ')
          );

          addText(card, 'small', flag.message);

          output.appendChild(card);
        });
      }

      showStatus('Validation completed. Human review is still required.');

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  // Restore the latest saved brief from the database.
  // This works even when the browser's localStorage has no brief.
  async function restoreBriefFromDatabase() {
    if (!currentProjectId) {
      throw new Error('No project is connected.');
    }

    showStatus('Restoring saved project brief...');

    const result = await api(
      `/api/projects/${currentProjectId}/versions`
    );

    if (!result.versions || result.versions.length === 0) {
      throw new Error('No saved brief version was found.');
    }

    const latestVersion = result.versions.reduce(
      (latest, version) =>
        Number(version.version) > Number(latest.version)
          ? version
          : latest
    );

    if (!latestVersion.brief) {
      throw new Error('The saved brief could not be restored.');
    }

    currentBrief = latestVersion.brief;

    localStorage.setItem(
      BRIEF_KEY,
      JSON.stringify(currentBrief)
    );

    return currentBrief;
  }

  async function saveVersion() {
    if (!currentProjectId) {
      showStatus('No project connected. Analyze a project first.', true);
      return;
    }

    try {
      // Always retrieve the latest saved brief before creating a version.
      await restoreBriefFromDatabase();

      const note = prompt(
        'Describe what changed in this version:',
        'Updated brief after client clarification'
      );

      if (note === null) {
        showStatus('Version saving cancelled.');
        return;
      }

      showStatus('Saving new version...');

      const result = await api(
        `/api/projects/${currentProjectId}/versions`,
        {
          method: 'POST',
          body: JSON.stringify({
            brief: currentBrief,
            change_note: note.trim() || 'Brief updated'
          })
        }
      );

      showStatus(`Version ${result.version} saved successfully.`);

      showOutput(
        `Version ${result.version} has been saved. Click View version history to see all saved versions.`
      );

    } catch (error) {
      console.error('Version save failed:', error);

      showStatus(
        `Could not save version: ${error.message}`,
        true
      );
    }
  }

  async function loadVersions() {
    if (!currentProjectId) return;

    try {
      showStatus('Loading version history...');

      const result = await api(
        `/api/projects/${currentProjectId}/versions`
      );

      const output = $('round3Output');
      output.replaceChildren();

      addText(output, 'h3', 'Brief version history');

      if (!result.versions || result.versions.length === 0) {
        addText(output, 'p', 'No saved versions found.');
        showStatus('No saved versions found.');
        return;
      }

      result.versions.forEach(version => {
        const card = document.createElement('article');
        card.className = 'round3-response-card';

        addText(card, 'strong', `Version ${version.version}`);

        addText(
          card,
          'p',
          version.change_note || 'Brief updated'
        );

        addText(
          card,
          'small',
          version.created_at
            ? new Date(version.created_at).toLocaleString()
            : ''
        );

        output.appendChild(card);
      });

      showStatus('Version history loaded.');

    } catch (error) {
      showStatus(error.message, true);
    }
  }

  // Detect successful AI analysis and save its result to the database.
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (...args) => {
    const requestUrl =
      typeof args[0] === 'string'
        ? args[0]
        : args[0]?.url;

    const requestOptions = args[1] || {};

    let submittedRequest = '';

    if (requestUrl && requestUrl.includes('/api/analyze')) {
      try {
        submittedRequest = JSON.parse(
          requestOptions.body || '{}'
        ).request || '';
      } catch {
        submittedRequest = '';
      }
    }

    const response = await originalFetch(...args);

    if (
      requestUrl &&
      requestUrl.includes('/api/analyze') &&
      response.ok
    ) {
      response.clone().json().then(data => {
        if (data.success && data.brief && submittedRequest) {
          saveProjectToDatabase(data.brief, submittedRequest);
        }
      }).catch(error => {
        console.error('Could not process analysis result:', error);
      });
    }

    return response;
  };

  addPanel();
})();

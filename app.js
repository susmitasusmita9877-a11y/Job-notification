/**
 * Job Notification Tracker — Route shell, nav, jobs dashboard & saved
 */

(function () {
  var STORAGE_KEY = 'job-tracker-saved';
  var PREFERENCES_STORAGE_KEY = 'jobTrackerPreferences';
  var DIGEST_STORAGE_PREFIX = 'jobTrackerDigest_';
  var STATUS_STORAGE_KEY = 'jobTrackerStatus';
  var STATUS_HISTORY_KEY = 'jobTrackerStatusHistory';
  var STATUS_VALUES = ['Not Applied', 'Applied', 'Rejected', 'Selected'];
  var TEST_CHECKLIST_STORAGE_KEY = 'jobTrackerTestChecklist';
  var PROOF_ARTIFACTS_STORAGE_KEY = 'jobTrackerProofArtifacts';
  var routes = ['', 'dashboard', 'saved', 'digest', 'settings', 'proof', 'jt/proof', 'jt/07-test', 'jt/08-ship'];
  var nav = document.querySelector('.app-nav-links');
  var toggle = document.querySelector('.app-nav-toggle');
  var pages = document.querySelectorAll('.app-page');

  function getRoute() {
    var raw = window.location.hash || '#/';
    var hash = raw.slice(1).replace(/^\//, '');
    if (routes.indexOf(hash) >= 0) return hash;
    return '';
  }

  function getTestChecklist() {
    try {
      var raw = localStorage.getItem(TEST_CHECKLIST_STORAGE_KEY);
      if (!raw) return [false, false, false, false, false, false, false, false, false, false];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr) || arr.length !== 10) return [false, false, false, false, false, false, false, false, false, false];
      return arr.map(function (v) { return !!v; });
    } catch (e) {
      return [false, false, false, false, false, false, false, false, false, false];
    }
  }

  function setTestChecklist(arr) {
    try {
      localStorage.setItem(TEST_CHECKLIST_STORAGE_KEY, JSON.stringify(arr));
    } catch (e) {}
  }

  function allTestsPassed() {
    var list = getTestChecklist();
    for (var i = 0; i < 10; i++) if (!list[i]) return false;
    return true;
  }

  function getProofArtifacts() {
    try {
      var raw = localStorage.getItem(PROOF_ARTIFACTS_STORAGE_KEY);
      if (!raw) return { lovableUrl: '', githubUrl: '', deployedUrl: '' };
      var obj = JSON.parse(raw);
      return {
        lovableUrl: (obj && obj.lovableUrl) ? String(obj.lovableUrl).trim() : '',
        githubUrl: (obj && obj.githubUrl) ? String(obj.githubUrl).trim() : '',
        deployedUrl: (obj && obj.deployedUrl) ? String(obj.deployedUrl).trim() : ''
      };
    } catch (e) {
      return { lovableUrl: '', githubUrl: '', deployedUrl: '' };
    }
  }

  function setProofArtifacts(obj) {
    try {
      localStorage.setItem(PROOF_ARTIFACTS_STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function isValidUrl(str) {
    if (!str || typeof str !== 'string') return false;
    var s = str.trim();
    if (!s) return false;
    try {
      var u = new URL(s);
      return u.protocol === 'http:' || u.protocol === 'https:';
    } catch (e) {
      return false;
    }
  }

  function allProofLinksProvided() {
    var a = getProofArtifacts();
    return isValidUrl(a.lovableUrl) && isValidUrl(a.githubUrl) && isValidUrl(a.deployedUrl);
  }

  function getProjectStatus() {
    var linksOk = allProofLinksProvided();
    var testsOk = allTestsPassed();
    if (linksOk && testsOk) return 'Shipped';
    if (linksOk || testsOk || getProofArtifacts().lovableUrl || getProofArtifacts().githubUrl || getProofArtifacts().deployedUrl) {
      var list = getTestChecklist();
      var passed = 0;
      for (var i = 0; i < 10; i++) if (list[i]) passed++;
      if (passed > 0) return 'In Progress';
    }
    return 'Not Started';
  }

  function setActiveRoute(route) {
    if (route === 'jt/08-ship' && !allTestsPassed()) {
      route = 'jt/07-test';
    }
    var path = route === '' ? '/' : '/' + route;
    if (history.replaceState) {
      history.replaceState(null, '', '#' + path);
    }

    var displayRoute = (route === 'jt/proof') ? 'proof' : route;
    pages.forEach(function (el) {
      var id = el.getAttribute('data-route');
      el.classList.toggle('is-active', id === displayRoute);
    });

    if (nav) {
      nav.querySelectorAll('a').forEach(function (a) {
        var href = (a.getAttribute('href') || '').replace(/^#/, '');
        var linkRoute = href === '/' ? '' : href.replace(/^\//, '');
        var isActive = linkRoute === route || (linkRoute === 'jt/proof' && route === 'proof');
        a.classList.toggle('active', isActive);
      });
    }

    if (nav && nav.classList.contains('is-open')) {
      nav.classList.remove('is-open');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }

    if (route === 'dashboard') renderDashboard();
    if (route === 'saved') renderSaved();
    if (route === 'digest') renderDigest();
    if (route === 'settings') prefillSettingsForm();
    if (route === 'proof' || route === 'jt/proof') renderProofPage();
    if (route === 'jt/07-test') renderTestChecklist();
    if (route === 'jt/08-ship') updateShipMessage();
    updateShipLinkAndTestSummary();
  }

  var PROOF_STEP_LABELS = [
    'Set preferences (Settings)',
    'Browse Dashboard',
    'Save at least one job',
    'Generate digest',
    'Lovable project link',
    'GitHub repository link',
    'Deployed URL',
    'Pass test checklist (10/10)'
  ];

  function getProofStepCompleted(index) {
    var prefs = getPreferences();
    var savedIds = getSavedIds();
    var today = getTodayDateString();
    var digest = getStoredDigest(today);
    var artifacts = getProofArtifacts();
    var testsOk = allTestsPassed();
    switch (index) {
      case 0: return !!(prefs && (prefs.roleKeywords || (prefs.preferredLocations && prefs.preferredLocations.length) || (prefs.skills && prefs.skills.trim())));
      case 1: return true;
      case 2: return savedIds.length > 0;
      case 3: return !!(digest && Array.isArray(digest) && digest.length >= 0);
      case 4: return isValidUrl(artifacts.lovableUrl);
      case 5: return isValidUrl(artifacts.githubUrl);
      case 6: return isValidUrl(artifacts.deployedUrl);
      case 7: return testsOk;
      default: return false;
    }
  }

  function renderProofPage() {
    var listEl = document.getElementById('proof-step-summary');
    if (listEl) {
      listEl.innerHTML = '';
      for (var i = 0; i < 8; i++) {
        var li = document.createElement('li');
        li.className = 'proof-step-item';
        var completed = getProofStepCompleted(i);
        li.innerHTML =
          '<span class="proof-step-label">' + escapeHtml(PROOF_STEP_LABELS[i]) + '</span>' +
          '<span class="proof-step-status ' + (completed ? 'completed' : 'pending') + '" aria-label="' + (completed ? 'Completed' : 'Pending') + '">' + (completed ? 'Completed' : 'Pending') + '</span>';
        listEl.appendChild(li);
      }
    }

    var artifacts = getProofArtifacts();
    var lovableInput = document.getElementById('proof-lovable-link');
    var githubInput = document.getElementById('proof-github-link');
    var deployedInput = document.getElementById('proof-deployed-link');
    if (lovableInput) { lovableInput.value = artifacts.lovableUrl; }
    if (githubInput) { githubInput.value = artifacts.githubUrl; }
    if (deployedInput) { deployedInput.value = artifacts.deployedUrl; }

    function validateAndSaveInput(inputId, key, hintId) {
      var input = document.getElementById(inputId);
      var hint = document.getElementById(hintId);
      if (!input || !hint) return;
      var val = input.value.trim();
      var a = getProofArtifacts();
      a[key] = val;
      setProofArtifacts(a);
      if (!val) {
        hint.textContent = '';
        hint.className = 'proof-input-hint caption';
        input.classList.remove('input-invalid');
      } else if (isValidUrl(val)) {
        hint.textContent = 'Valid URL.';
        hint.className = 'proof-input-hint caption input-valid';
        input.classList.remove('input-invalid');
      } else {
        hint.textContent = 'Please enter a valid URL (e.g. https://…).';
        hint.className = 'proof-input-hint caption input-error';
        input.classList.add('input-invalid');
      }
      updateProofStatusBadge();
    }

    function attachProofInput(inputId, key, hintId) {
      var input = document.getElementById(inputId);
      if (!input) return;
      input.addEventListener('blur', function () { validateAndSaveInput(inputId, key, hintId); });
      input.addEventListener('input', function () { validateAndSaveInput(inputId, key, hintId); });
      validateAndSaveInput(inputId, key, hintId);
    }
    attachProofInput('proof-lovable-link', 'lovableUrl', 'proof-lovable-hint');
    attachProofInput('proof-github-link', 'githubUrl', 'proof-github-hint');
    attachProofInput('proof-deployed-link', 'deployedUrl', 'proof-deployed-hint');

    var copyBtn = document.getElementById('proof-copy-submission-btn');
    if (copyBtn) {
      copyBtn.onclick = function () {
        var a = getProofArtifacts();
        var lovable = a.lovableUrl || '(not provided)';
        var github = a.githubUrl || '(not provided)';
        var deployed = a.deployedUrl || '(not provided)';
        var text = [
          '------------------------------------------',
          'Job Notification Tracker — Final Submission',
          '------------------------------------------',
          '',
          'Lovable Project:',
          lovable,
          '',
          'GitHub Repository:',
          github,
          '',
          'Live Deployment:',
          deployed,
          '',
          'Core Features:',
          '- Intelligent match scoring',
          '- Daily digest simulation',
          '- Status tracking',
          '- Test checklist enforced',
          '------------------------------------------'
        ].join('\n');
        navigator.clipboard.writeText(text).then(function () {
          showToast('Final submission copied to clipboard.');
          var t = copyBtn.textContent;
          copyBtn.textContent = 'Copied!';
          setTimeout(function () { copyBtn.textContent = t; }, 1500);
        });
      };
    }

    updateProofStatusBadge();
  }

  function updateProofStatusBadge() {
    var statusBadge = document.getElementById('proof-status-badge');
    if (!statusBadge) return;
    var status = getProjectStatus();
    statusBadge.textContent = status === 'Shipped' ? 'Shipped' : status === 'In Progress' ? 'In Progress' : 'Not Started';
    statusBadge.className = 'badge proof-status-badge status-' + (status === 'Shipped' ? 'shipped' : status === 'In Progress' ? 'in-progress' : 'not-started');
  }

  function updateShipMessage() {
    var msgEl = document.getElementById('ship-message');
    if (!msgEl) return;
    if (allProofLinksProvided() && allTestsPassed()) {
      msgEl.textContent = 'Project 1 Shipped Successfully.';
      msgEl.classList.add('ship-message-shipped');
    } else {
      msgEl.textContent = 'All tests passed. Add your artifact links on the Proof page to finalize.';
      msgEl.classList.remove('ship-message-shipped');
    }
  }

  var TEST_CHECKLIST_ITEMS = [
    { label: 'Preferences persist after refresh', tooltip: 'Save in Settings, refresh page, confirm values are still there.' },
    { label: 'Match score calculates correctly', tooltip: 'Compare job skills/location with your preferences; score should reflect fit.' },
    { label: '"Show only matches" toggle works', tooltip: 'Enable on Dashboard; list should filter to jobs above threshold only.' },
    { label: 'Save job persists after refresh', tooltip: 'Save a job, refresh; it should still appear in Saved.' },
    { label: 'Apply opens in new tab', tooltip: 'Click Apply on any job; link should open in a new tab.' },
    { label: 'Status update persists after refresh', tooltip: 'Change a job status on Dashboard, refresh; status should remain.' },
    { label: 'Status filter works correctly', tooltip: 'Use status filter on Dashboard; list should filter by selected status.' },
    { label: 'Digest generates top 10 by score', tooltip: 'Generate digest; list should show exactly 10 jobs, ordered by match score.' },
    { label: 'Digest persists for the day', tooltip: 'Generate digest, navigate away and back; same digest for the day.' },
    { label: 'No console errors on main pages', tooltip: 'Open DevTools Console; visit Dashboard, Saved, Digest, Settings; no errors.' }
  ];

  function renderTestChecklist() {
    var list = getTestChecklist();
    var container = document.getElementById('test-checklist');
    if (!container) return;
    container.innerHTML = '';
    TEST_CHECKLIST_ITEMS.forEach(function (item, i) {
      var li = document.createElement('li');
      li.className = 'test-checklist-item';
      var id = 'test-check-' + i;
      var checked = list[i];
      var tooltip = item.tooltip ? ' <span class="test-checklist-tooltip" title="' + escapeAttr(item.tooltip) + '" aria-label="How to test">ⓘ</span>' : '';
      li.innerHTML =
        '<label class="test-checklist-label">' +
          '<input type="checkbox" class="test-checklist-cb" id="' + id + '" data-test-index="' + i + '" ' + (checked ? 'checked' : '') + ' aria-label="' + escapeAttr(item.label) + '" />' +
          '<span class="test-checklist-text">' + escapeHtml(item.label) + '</span>' +
          tooltip +
        '</label>';
      container.appendChild(li);
      var cb = li.querySelector('.test-checklist-cb');
      if (cb) {
        cb.addEventListener('change', function () {
          var idx = parseInt(cb.getAttribute('data-test-index'), 10);
          var next = getTestChecklist();
          next[idx] = cb.checked;
          setTestChecklist(next);
          updateShipLinkAndTestSummary();
        });
      }
    });
  }

  function updateShipLinkAndTestSummary() {
    var passed = 0;
    var list = getTestChecklist();
    for (var i = 0; i < 10; i++) if (list[i]) passed++;
    var countEl = document.getElementById('test-passed-count');
    if (countEl) countEl.textContent = String(passed);
    var warningEl = document.getElementById('test-summary-warning');
    if (warningEl) warningEl.classList.toggle('hidden', passed >= 10);
    var shipLink = document.getElementById('nav-link-ship');
    if (shipLink) {
      if (passed >= 10) {
        shipLink.classList.remove('nav-link-locked');
        shipLink.removeAttribute('aria-disabled');
        shipLink.setAttribute('href', '#/jt/08-ship');
      } else {
        shipLink.classList.add('nav-link-locked');
        shipLink.setAttribute('aria-disabled', 'true');
        shipLink.setAttribute('href', '#/jt/07-test');
      }
    }
  }

  function getTodayDateString() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function getStoredDigest(dateStr) {
    try {
      var raw = localStorage.getItem(DIGEST_STORAGE_PREFIX + dateStr);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function setStoredDigest(dateStr, data) {
    try {
      localStorage.setItem(DIGEST_STORAGE_PREFIX + dateStr, JSON.stringify(data));
    } catch (e) {}
  }

  function buildDigestData() {
    var prefs = getPreferences();
    if (!prefs) return [];
    var jobs = getJobs();
    var list = jobs.map(function (job) {
      return { job: job, matchScore: computeMatchScore(job, prefs) };
    });
    list.sort(function (a, b) {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      return (a.job.postedDaysAgo || 99) - (b.job.postedDaysAgo || 99);
    });
    return list.slice(0, 10);
  }

  function getOrCreateTodayDigest() {
    var today = getTodayDateString();
    var stored = getStoredDigest(today);
    if (stored && Array.isArray(stored)) return stored;
    var built = buildDigestData();
    setStoredDigest(today, built);
    return built;
  }

  function digestToPlainText(items) {
    if (!items || !items.length) return 'No matching roles today. Check again tomorrow.';
    var lines = ['Top 10 Jobs For You — 9AM Digest', getTodayDateString(), ''];
    items.forEach(function (item, i) {
      var j = item.job;
      lines.push((i + 1) + '. ' + (j.title || ''));
      lines.push('   Company: ' + (j.company || ''));
      lines.push('   Location: ' + (j.location || ''));
      lines.push('   Experience: ' + (j.experience || ''));
      lines.push('   Match: ' + (item.matchScore || 0) + '%');
      lines.push('   Apply: ' + (j.applyUrl || ''));
      lines.push('');
    });
    lines.push('This digest was generated based on your preferences.');
    return lines.join('\n');
  }

  function getSavedIds() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function setSavedIds(ids) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch (e) {}
  }

  function getStatusMap() {
    try {
      var raw = localStorage.getItem(STATUS_STORAGE_KEY);
      if (!raw) return {};
      var obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : {};
    } catch (e) {
      return {};
    }
  }

  function setStatusMap(map) {
    try {
      localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function getJobStatus(jobId) {
    var map = getStatusMap();
    var s = map[String(jobId)];
    return STATUS_VALUES.indexOf(s) >= 0 ? s : 'Not Applied';
  }

  function setJobStatus(jobId, status, job) {
    if (STATUS_VALUES.indexOf(status) < 0) return;
    var map = getStatusMap();
    map[String(jobId)] = status;
    setStatusMap(map);
    var history = getStatusHistory();
    history.unshift({
      jobId: jobId,
      title: (job && job.title) || '',
      company: (job && job.company) || '',
      status: status,
      dateChanged: new Date().toISOString()
    });
    history.splice(30, history.length);
    try {
      localStorage.setItem(STATUS_HISTORY_KEY, JSON.stringify(history));
    } catch (e) {}
  }

  function getStatusHistory() {
    try {
      var raw = localStorage.getItem(STATUS_HISTORY_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function isSaved(jobId) {
    return getSavedIds().indexOf(jobId) >= 0;
  }

  function saveJob(jobId) {
    var ids = getSavedIds();
    if (ids.indexOf(jobId) >= 0) return;
    ids.push(jobId);
    setSavedIds(ids);
  }

  function unsaveJob(jobId) {
    var ids = getSavedIds().filter(function (id) { return id !== jobId; });
    setSavedIds(ids);
  }

  function getPreferences() {
    try {
      var raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function setPreferences(prefs) {
    try {
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function computeMatchScore(job, prefs) {
    if (!prefs) return 0;
    var score = 0;
    var roleKeywords = (prefs.roleKeywords || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    var preferredLocations = prefs.preferredLocations || [];
    var preferredMode = prefs.preferredMode || [];
    var experienceLevel = prefs.experienceLevel || '';
    var userSkills = (prefs.skills || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    var jobTitle = (job.title || '').toLowerCase();
    var jobDesc = (job.description || '').toLowerCase();
    var jobSkills = (job.skills || []).map(function (s) { return (s || '').toLowerCase(); });

    if (roleKeywords.length) {
      for (var i = 0; i < roleKeywords.length; i++) {
        if (jobTitle.indexOf(roleKeywords[i]) >= 0) { score += 25; break; }
      }
    }
    if (roleKeywords.length) {
      for (var j = 0; j < roleKeywords.length; j++) {
        if (jobDesc.indexOf(roleKeywords[j]) >= 0) { score += 15; break; }
      }
    }
    if (preferredLocations.length && job.location && preferredLocations.indexOf(job.location) >= 0) score += 15;
    if (preferredMode.length && job.mode && preferredMode.indexOf(job.mode) >= 0) score += 10;
    if (experienceLevel && job.experience === experienceLevel) score += 10;
    if (userSkills.length && jobSkills.length) {
      var hasSkillOverlap = false;
      for (var k = 0; k < userSkills.length && !hasSkillOverlap; k++) {
        for (var m = 0; m < jobSkills.length; m++) {
          if (jobSkills[m] === userSkills[k] || jobSkills[m].indexOf(userSkills[k]) >= 0 || userSkills[k].indexOf(jobSkills[m]) >= 0) {
            hasSkillOverlap = true;
            break;
          }
        }
      }
      if (hasSkillOverlap) score += 15;
    }
    if ((job.postedDaysAgo || 99) <= 2) score += 5;
    if (job.source === 'LinkedIn') score += 5;

    return Math.min(100, score);
  }

  function getMatchScoreBadgeClass(score) {
    if (score >= 80) return 'badge-match badge-match-green';
    if (score >= 60) return 'badge-match badge-match-amber';
    if (score >= 40) return 'badge-match badge-match-neutral';
    return 'badge-match badge-match-grey';
  }

  function getStatusBadgeClass(status) {
    if (status === 'Applied') return 'badge-status badge-status-applied';
    if (status === 'Rejected') return 'badge-status badge-status-rejected';
    if (status === 'Selected') return 'badge-status badge-status-selected';
    return 'badge-status badge-status-neutral';
  }

  function extractSalaryNumber(str) {
    if (!str) return 0;
    var m = str.match(/\d+/);
    return m ? parseInt(m[0], 10) : 0;
  }

  function postedLabel(days) {
    if (days === 0) return 'Today';
    if (days === 1) return '1 day ago';
    return days + ' days ago';
  }

  function getJobs() {
    return (window.JOBS_DATA || []).slice();
  }

  function getFilterValues() {
    var showEl = document.getElementById('filter-show-matches-only');
    var statusEl = document.getElementById('filter-status');
    return {
      keyword: (document.getElementById('filter-keyword') && document.getElementById('filter-keyword').value) ? document.getElementById('filter-keyword').value.trim().toLowerCase() : '',
      location: document.getElementById('filter-location') ? document.getElementById('filter-location').value : '',
      mode: document.getElementById('filter-mode') ? document.getElementById('filter-mode').value : '',
      experience: document.getElementById('filter-experience') ? document.getElementById('filter-experience').value : '',
      source: document.getElementById('filter-source') ? document.getElementById('filter-source').value : '',
      status: statusEl ? statusEl.value : '',
      sort: document.getElementById('filter-sort') ? document.getElementById('filter-sort').value : 'latest',
      showMatchesOnly: showEl ? showEl.checked : false
    };
  }

  function showToast(message) {
    var container = document.getElementById('toast-container');
    if (!container) return;
    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(function () { toast.classList.add('toast-visible'); });
    setTimeout(function () {
      toast.classList.remove('toast-visible');
      setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 200);
    }, 2500);
  }

  function filterAndSortJobs(jobs, filters) {
    var prefs = getPreferences();
    var minMatchScore = (prefs && typeof prefs.minMatchScore === 'number') ? prefs.minMatchScore : 40;

    var list = jobs.map(function (job) {
      var ms = prefs ? computeMatchScore(job, prefs) : 0;
      return { job: job, matchScore: ms };
    });

    list = list.filter(function (item) {
      var job = item.job;
      if (filters.keyword) {
        var title = (job.title || '').toLowerCase();
        var company = (job.company || '').toLowerCase();
        if (title.indexOf(filters.keyword) < 0 && company.indexOf(filters.keyword) < 0) return false;
      }
      if (filters.location && job.location !== filters.location) return false;
      if (filters.mode && job.mode !== filters.mode) return false;
      if (filters.experience && job.experience !== filters.experience) return false;
      if (filters.source && job.source !== filters.source) return false;
      if (filters.status && getJobStatus(job.id) !== filters.status) return false;
      if (filters.showMatchesOnly && prefs && item.matchScore < minMatchScore) return false;
      return true;
    });

    if (filters.sort === 'matchScore') {
      list.sort(function (a, b) { return b.matchScore - a.matchScore; });
    } else if (filters.sort === 'oldest') {
      list.sort(function (a, b) { return (b.job.postedDaysAgo || 0) - (a.job.postedDaysAgo || 0); });
    } else if (filters.sort === 'company') {
      list.sort(function (a, b) { return (a.job.company || '').localeCompare(b.job.company || ''); });
    } else if (filters.sort === 'salary') {
      list.sort(function (a, b) {
        var na = extractSalaryNumber(a.job.salaryRange);
        var nb = extractSalaryNumber(b.job.salaryRange);
        return nb - na;
      });
    } else {
      list.sort(function (a, b) { return (a.job.postedDaysAgo || 0) - (b.job.postedDaysAgo || 0); });
    }

    return list;
  }

  function openModal(job) {
    var modal = document.getElementById('job-modal');
    if (!modal || !job) return;
    document.getElementById('job-modal-title').textContent = job.title || 'Job';
    document.getElementById('job-modal-meta').textContent = [job.company, job.location, job.mode, job.experience, job.salaryRange].filter(Boolean).join(' · ');
    document.getElementById('job-modal-description').textContent = job.description || '';
    var skillsEl = document.getElementById('job-modal-skills');
    skillsEl.innerHTML = '';
    if (job.skills && job.skills.length) {
      job.skills.forEach(function (s) {
        var span = document.createElement('span');
        span.className = 'badge';
        span.textContent = s;
        skillsEl.appendChild(span);
      });
    }
    var saveBtn = document.getElementById('job-modal-save');
    var applyLink = document.getElementById('job-modal-apply');
    applyLink.href = job.applyUrl || '#';
    var saved = isSaved(job.id);
    saveBtn.textContent = saved ? 'Saved' : 'Save';
    saveBtn.disabled = saved;
    saveBtn.onclick = function () {
      saveJob(job.id);
      saveBtn.textContent = 'Saved';
      saveBtn.disabled = true;
      renderDashboard();
      if (getRoute() === 'saved') renderSaved();
    };
    modal.setAttribute('aria-hidden', 'false');
    modal.classList.add('is-open');
  }

  function closeModal() {
    var modal = document.getElementById('job-modal');
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.classList.remove('is-open');
  }

  function renderJobCard(job, options) {
    options = options || {};
    var saved = isSaved(job.id);
    var matchScore = options.matchScore;
    var status = getJobStatus(job.id);
    var matchBadge = '';
    if (typeof matchScore === 'number' && getPreferences()) {
      var badgeClass = getMatchScoreBadgeClass(matchScore);
      matchBadge = '<span class="badge ' + badgeClass + '">' + matchScore + '%</span>';
    }
    var statusBadgeClass = getStatusBadgeClass(status);
    var card = document.createElement('article');
    card.className = 'job-card card';
    card.setAttribute('role', 'listitem');
    card.dataset.jobId = job.id;
    card.innerHTML =
      '<div class="job-card-header">' +
        '<h3 class="job-card-title">' + escapeHtml(job.title || '') + '</h3>' +
        '<span class="job-card-badges">' + matchBadge + '<span class="badge badge-source">' + escapeHtml(job.source || '') + '</span></span>' +
      '</div>' +
      '<p class="job-card-company">' + escapeHtml(job.company || '') + '</p>' +
      '<p class="job-card-meta">' +
        escapeHtml([job.location, job.mode].filter(Boolean).join(' · ')) +
        ' &nbsp;|&nbsp; ' + escapeHtml(job.experience || '') +
      '</p>' +
      '<p class="job-card-salary">' + escapeHtml(job.salaryRange || '') + '</p>' +
      '<p class="job-card-posted caption">' + postedLabel(job.postedDaysAgo) + '</p>' +
      '<div class="job-card-status-wrap">' +
        '<span class="badge ' + statusBadgeClass + '" data-status-badge aria-live="polite">' + escapeHtml(status) + '</span>' +
        '<div class="job-card-status-group" role="group" aria-label="Job application status">' +
          '<button type="button" class="btn btn-status btn-sm" data-status="Not Applied">Not Applied</button>' +
          '<button type="button" class="btn btn-status btn-sm" data-status="Applied">Applied</button>' +
          '<button type="button" class="btn btn-status btn-sm" data-status="Rejected">Rejected</button>' +
          '<button type="button" class="btn btn-status btn-sm" data-status="Selected">Selected</button>' +
        '</div>' +
      '</div>' +
      '<div class="job-card-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="view">View</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="save" data-saved="' + (saved ? '1' : '0') + '">' + (saved ? 'Saved' : 'Save') + '</button>' +
        '<a class="btn btn-primary btn-sm" href="' + escapeAttr(job.applyUrl || '#') + '" target="_blank" rel="noopener noreferrer" data-action="apply">Apply</a>' +
      '</div>';
    var viewBtn = card.querySelector('[data-action="view"]');
    var saveBtn = card.querySelector('[data-action="save"]');
    var statusBadge = card.querySelector('[data-status-badge]');
    var statusBtns = card.querySelectorAll('.btn-status');
    statusBtns.forEach(function (btn) {
      if (btn.getAttribute('data-status') === status) btn.classList.add('is-active');
      btn.addEventListener('click', function () {
        var newStatus = btn.getAttribute('data-status');
        if (newStatus === getJobStatus(job.id)) return;
        setJobStatus(job.id, newStatus, job);
        showToast('Status updated: ' + newStatus);
        statusBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        if (statusBadge) {
          statusBadge.className = 'badge ' + getStatusBadgeClass(newStatus);
          statusBadge.textContent = newStatus;
        }
        if (options.onStatusChange) options.onStatusChange();
      });
    });
    if (viewBtn) viewBtn.addEventListener('click', function () { openModal(job); });
    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (isSaved(job.id)) return;
        saveJob(job.id);
        saveBtn.textContent = 'Saved';
        saveBtn.disabled = true;
        saveBtn.dataset.saved = '1';
        if (options.onSave) options.onSave();
      });
      if (saved) saveBtn.disabled = true;
    }
    return card;
  }

  function escapeHtml(s) {
    var div = document.createElement('div');
    div.textContent = s;
    return div.innerHTML;
  }

  function escapeAttr(s) {
    return escapeHtml(s).replace(/"/g, '&quot;');
  }

  function renderDashboard() {
    var container = document.getElementById('dashboard-jobs');
    var emptyEl = document.getElementById('dashboard-empty');
    var bannerEl = document.getElementById('preferences-banner');
    if (!container) return;
    var jobs = getJobs();
    var filters = getFilterValues();
    var list = filterAndSortJobs(jobs, filters);
    var prefs = getPreferences();

    if (bannerEl) {
      var showBanner = !prefs;
      bannerEl.classList.toggle('hidden', !showBanner);
      bannerEl.setAttribute('aria-hidden', showBanner ? 'false' : 'true');
    }

    container.innerHTML = '';
    list.forEach(function (item) {
      var job = item.job;
      var ms = item.matchScore;
      container.appendChild(renderJobCard(job, { onSave: renderDashboard, onStatusChange: renderDashboard, matchScore: ms }));
    });
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', list.length > 0);
      emptyEl.setAttribute('aria-hidden', list.length > 0 ? 'true' : 'false');
    }
  }

  function renderSaved() {
    var container = document.getElementById('saved-jobs');
    var emptyEl = document.getElementById('saved-empty');
    if (!container) return;
    var ids = getSavedIds();
    var jobs = getJobs();
    var savedJobs = jobs.filter(function (j) { return ids.indexOf(j.id) >= 0; });
    container.innerHTML = '';
    savedJobs.forEach(function (job) {
      var card = renderJobCard(job, {
        onSave: function () {
          unsaveJob(job.id);
          renderSaved();
        },
        onStatusChange: renderSaved
      });
      var saveBtn = card.querySelector('[data-action="save"]');
      if (saveBtn) {
        saveBtn.textContent = 'Unsave';
        saveBtn.disabled = false;
        saveBtn.dataset.saved = '0';
        saveBtn.onclick = function () {
          unsaveJob(job.id);
          renderSaved();
        };
      }
      container.appendChild(card);
    });
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', savedJobs.length > 0);
      emptyEl.setAttribute('aria-hidden', savedJobs.length > 0 ? 'true' : 'false');
    }
  }

  function renderDigest() {
    var blockNoPrefs = document.getElementById('digest-block-no-prefs');
    var actionsWrap = document.getElementById('digest-actions-wrap');
    var generateBtn = document.getElementById('digest-generate-btn');
    var cardWrap = document.getElementById('digest-card-wrap');
    var digestCard = document.getElementById('digest-card');
    var digestHeader = document.getElementById('digest-header');
    var digestDate = document.getElementById('digest-date');
    var digestList = document.getElementById('digest-list');
    var digestFooter = document.getElementById('digest-footer');
    var emptyNoMatches = document.getElementById('digest-empty-no-matches');
    var simNote = document.getElementById('digest-sim-note');
    var copyBtn = document.getElementById('digest-copy-btn');
    var emailBtn = document.getElementById('digest-email-btn');
    var secondaryActions = document.getElementById('digest-secondary-actions');
    var statusUpdatesList = document.getElementById('digest-status-updates-list');
    var statusUpdatesEmpty = document.getElementById('digest-status-updates-empty');

    var history = getStatusHistory();
    if (statusUpdatesList) statusUpdatesList.innerHTML = '';
    if (statusUpdatesEmpty) statusUpdatesEmpty.classList.toggle('hidden', history.length > 0);
    if (history.length > 0) {
      history.forEach(function (entry) {
        var row = document.createElement('div');
        row.className = 'digest-status-update-item';
        row.setAttribute('role', 'listitem');
        var dateStr = entry.dateChanged ? new Date(entry.dateChanged).toLocaleDateString(undefined, { dateStyle: 'short' }) : '';
        var statusClass = getStatusBadgeClass(entry.status);
        row.innerHTML =
          '<span class="digest-status-update-title">' + escapeHtml(entry.title || '') + '</span>' +
          '<span class="digest-status-update-company">' + escapeHtml(entry.company || '') + '</span>' +
          '<span class="badge ' + statusClass + '">' + escapeHtml(entry.status || '') + '</span>' +
          '<span class="digest-status-update-date caption">' + escapeHtml(dateStr) + '</span>';
        statusUpdatesList.appendChild(row);
      });
    }

    var prefs = getPreferences();

    if (blockNoPrefs) {
      blockNoPrefs.classList.toggle('hidden', !!prefs);
      blockNoPrefs.setAttribute('aria-hidden', prefs ? 'true' : 'false');
    }
    if (actionsWrap) actionsWrap.classList.toggle('hidden', !prefs);
    if (simNote) simNote.classList.toggle('hidden', !prefs);

    if (!prefs) {
      if (cardWrap) cardWrap.classList.add('hidden');
      if (emptyNoMatches) emptyNoMatches.classList.add('hidden');
      return;
    }

    var today = getTodayDateString();
    var existing = getStoredDigest(today);
    var items = existing && Array.isArray(existing) ? existing : null;

    if (generateBtn) {
      generateBtn.onclick = function () {
        items = getOrCreateTodayDigest();
        if (digestHeader) digestHeader.textContent = 'Top 10 Jobs For You — 9AM Digest';
        if (digestDate) digestDate.textContent = today;
        if (digestFooter) digestFooter.textContent = 'This digest was generated based on your preferences.';
        if (digestList) digestList.innerHTML = '';
        if (items.length === 0) {
          if (cardWrap) cardWrap.classList.add('hidden');
          if (emptyNoMatches) {
            emptyNoMatches.classList.remove('hidden');
            emptyNoMatches.setAttribute('aria-hidden', 'false');
          }
        } else {
          if (emptyNoMatches) {
            emptyNoMatches.classList.add('hidden');
            emptyNoMatches.setAttribute('aria-hidden', 'true');
          }
          if (cardWrap) cardWrap.classList.remove('hidden');
          items.forEach(function (item) {
            var j = item.job;
            var badgeClass = getMatchScoreBadgeClass(item.matchScore);
            var li = document.createElement('div');
            li.className = 'digest-item';
            li.innerHTML =
              '<div class="digest-item-main">' +
                '<h3 class="digest-item-title">' + escapeHtml(j.title || '') + '</h3>' +
                '<p class="digest-item-company">' + escapeHtml(j.company || '') + '</p>' +
                '<p class="digest-item-meta">' +
                  escapeHtml([j.location, j.experience].filter(Boolean).join(' · ')) +
                  ' &nbsp;|&nbsp; Match: <span class="badge ' + badgeClass + '">' + item.matchScore + '%</span>' +
                '</p>' +
              '</div>' +
              '<a class="btn btn-primary btn-sm digest-item-apply" href="' + escapeAttr(j.applyUrl || '#') + '" target="_blank" rel="noopener noreferrer">Apply</a>';
            digestList.appendChild(li);
          });
        }
        if (copyBtn) {
          copyBtn.onclick = function () {
            navigator.clipboard.writeText(digestToPlainText(items)).then(function () {
              var t = copyBtn.textContent;
              copyBtn.textContent = 'Copied!';
              setTimeout(function () { copyBtn.textContent = t; }, 1500);
            });
          };
        }
        if (emailBtn) {
          emailBtn.href = 'mailto:?subject=' + encodeURIComponent('My 9AM Job Digest') + '&body=' + encodeURIComponent(digestToPlainText(items));
        }
        if (secondaryActions) secondaryActions.classList.remove('hidden');
      };
    }

    if (secondaryActions) secondaryActions.classList.toggle('hidden', items === null);

    if (items !== null) {
      if (digestHeader) digestHeader.textContent = 'Top 10 Jobs For You — 9AM Digest';
      if (digestDate) digestDate.textContent = today;
      if (digestFooter) digestFooter.textContent = 'This digest was generated based on your preferences.';
      if (digestList) digestList.innerHTML = '';
      if (items.length === 0) {
        if (cardWrap) cardWrap.classList.add('hidden');
        if (emptyNoMatches) {
          emptyNoMatches.classList.remove('hidden');
          emptyNoMatches.setAttribute('aria-hidden', 'false');
        }
      } else {
        if (emptyNoMatches) {
          emptyNoMatches.classList.add('hidden');
          emptyNoMatches.setAttribute('aria-hidden', 'true');
        }
        if (cardWrap) cardWrap.classList.remove('hidden');
        items.forEach(function (item) {
          var j = item.job;
          var badgeClass = getMatchScoreBadgeClass(item.matchScore);
          var li = document.createElement('div');
          li.className = 'digest-item';
          li.innerHTML =
            '<div class="digest-item-main">' +
              '<h3 class="digest-item-title">' + escapeHtml(j.title || '') + '</h3>' +
              '<p class="digest-item-company">' + escapeHtml(j.company || '') + '</p>' +
              '<p class="digest-item-meta">' +
                escapeHtml([j.location, j.experience].filter(Boolean).join(' · ')) +
                ' &nbsp;|&nbsp; Match: <span class="badge ' + badgeClass + '">' + item.matchScore + '%</span>' +
              '</p>' +
            '</div>' +
            '<a class="btn btn-primary btn-sm digest-item-apply" href="' + escapeAttr(j.applyUrl || '#') + '" target="_blank" rel="noopener noreferrer">Apply</a>';
          digestList.appendChild(li);
        });
      }
      if (copyBtn) {
        copyBtn.onclick = function () {
          navigator.clipboard.writeText(digestToPlainText(items)).then(function () {
            var t = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(function () { copyBtn.textContent = t; }, 1500);
          });
        }
      }
      if (emailBtn) {
        emailBtn.href = 'mailto:?subject=' + encodeURIComponent('My 9AM Job Digest') + '&body=' + encodeURIComponent(digestToPlainText(items));
      }
      if (secondaryActions) secondaryActions.classList.remove('hidden');
    } else {
      if (secondaryActions) secondaryActions.classList.add('hidden');
      if (cardWrap) cardWrap.classList.add('hidden');
      if (emptyNoMatches) emptyNoMatches.classList.add('hidden');
    }
  }

  function setupFilters() {
    var jobs = getJobs();
    var locations = [];
    jobs.forEach(function (j) {
      if (j.location && locations.indexOf(j.location) < 0) locations.push(j.location);
    });
    locations.sort();
    var locSelect = document.getElementById('filter-location');
    if (locSelect) {
      var current = locSelect.value;
      locSelect.innerHTML = '<option value="">All locations</option>';
      locations.forEach(function (loc) {
        var opt = document.createElement('option');
        opt.value = loc;
        opt.textContent = loc;
        if (loc === current) opt.selected = true;
        locSelect.appendChild(opt);
      });
    }

    function onFilterChange() {
      if (getRoute() === 'dashboard') renderDashboard();
    }
    ['filter-keyword', 'filter-location', 'filter-mode', 'filter-experience', 'filter-source', 'filter-status', 'filter-sort'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) {
        el.addEventListener('change', onFilterChange);
        el.addEventListener('input', id === 'filter-keyword' ? onFilterChange : function () {});
      }
    });
    var keywordEl = document.getElementById('filter-keyword');
    if (keywordEl) keywordEl.addEventListener('input', onFilterChange);
    var showMatchesEl = document.getElementById('filter-show-matches-only');
    if (showMatchesEl) showMatchesEl.addEventListener('change', onFilterChange);
  }

  function prefillSettingsForm() {
    var prefs = getPreferences();
    if (!prefs) return;
    var roleEl = document.getElementById('role-keywords');
    if (roleEl) roleEl.value = prefs.roleKeywords || '';
    var locEl = document.getElementById('preferred-locations');
    if (locEl && prefs.preferredLocations && prefs.preferredLocations.length) {
      for (var i = 0; i < locEl.options.length; i++) {
        locEl.options[i].selected = prefs.preferredLocations.indexOf(locEl.options[i].value) >= 0;
      }
    }
    var modeInputs = document.querySelectorAll('input[name="preferredMode"]');
    if (modeInputs.length && prefs.preferredMode && prefs.preferredMode.length) {
      modeInputs.forEach(function (cb) {
        cb.checked = prefs.preferredMode.indexOf(cb.value) >= 0;
      });
    }
    var expEl = document.getElementById('experience-level');
    if (expEl) expEl.value = prefs.experienceLevel || '';
    var skillsEl = document.getElementById('skills');
    if (skillsEl) skillsEl.value = prefs.skills || '';
    var minEl = document.getElementById('min-match-score');
    var minValEl = document.getElementById('min-match-score-value');
    if (minEl) {
      var val = typeof prefs.minMatchScore === 'number' ? prefs.minMatchScore : 40;
      minEl.value = val;
      if (minValEl) minValEl.textContent = val;
    }
  }

  function setupSettings() {
    var form = document.getElementById('settings-form');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var roleKeywords = (document.getElementById('role-keywords') && document.getElementById('role-keywords').value) ? document.getElementById('role-keywords').value.trim() : '';
      var locEl = document.getElementById('preferred-locations');
      var preferredLocations = [];
      if (locEl) {
        for (var i = 0; i < locEl.options.length; i++) {
          if (locEl.options[i].selected) preferredLocations.push(locEl.options[i].value);
        }
      }
      var modeInputs = document.querySelectorAll('input[name="preferredMode"]:checked');
      var preferredMode = [];
      modeInputs.forEach(function (cb) { preferredMode.push(cb.value); });
      var experienceLevel = (document.getElementById('experience-level') && document.getElementById('experience-level').value) || '';
      var skills = (document.getElementById('skills') && document.getElementById('skills').value) ? document.getElementById('skills').value.trim() : '';
      var minEl = document.getElementById('min-match-score');
      var minMatchScore = minEl ? parseInt(minEl.value, 10) : 40;
      if (isNaN(minMatchScore) || minMatchScore < 0) minMatchScore = 0;
      if (minMatchScore > 100) minMatchScore = 100;
      setPreferences({
        roleKeywords: roleKeywords,
        preferredLocations: preferredLocations,
        preferredMode: preferredMode,
        experienceLevel: experienceLevel,
        skills: skills,
        minMatchScore: minMatchScore
      });
      if (getRoute() === 'dashboard') renderDashboard();
    });
    var minEl = document.getElementById('min-match-score');
    var minValEl = document.getElementById('min-match-score-value');
    if (minEl && minValEl) {
      minEl.addEventListener('input', function () { minValEl.textContent = minEl.value; });
    }
    prefillSettingsForm();
  }

  function init() {
    setActiveRoute(getRoute());

    window.addEventListener('hashchange', function () {
      setActiveRoute(getRoute());
    });

    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    }

    setupSettings();
    setupFilters();
    var modal = document.getElementById('job-modal');
    if (modal) {
      modal.querySelectorAll('[data-close-modal]').forEach(function (btn) {
        btn.addEventListener('click', closeModal);
      });
      modal.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') closeModal();
      });
    }
    var testResetBtn = document.getElementById('test-reset-btn');
    if (testResetBtn) {
      testResetBtn.addEventListener('click', function () {
        setTestChecklist([false, false, false, false, false, false, false, false, false, false]);
        renderTestChecklist();
        updateShipLinkAndTestSummary();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

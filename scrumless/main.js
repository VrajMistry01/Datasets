const STORAGE_KEY = 'scrumless:v1';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { team: { name: '', members: [] }, checkins: {} };
    const parsed = JSON.parse(raw);
    if (!parsed.team) parsed.team = { name: '', members: [] };
    if (!parsed.checkins) parsed.checkins = {};
    return parsed;
  } catch {
    return { team: { name: '', members: [] }, checkins: {} };
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function todayKey() {
  return formatDateKey(new Date());
}

function getCheckin(state, dateKey, member) {
  const byDate = state.checkins[dateKey] || {};
  return byDate[member] || null;
}

function setCheckin(state, dateKey, member, payload) {
  if (!state.checkins[dateKey]) state.checkins[dateKey] = {};
  state.checkins[dateKey][member] = { ...payload, ts: Date.now() };
}

function deleteMemberEverywhere(state, member) {
  state.team.members = state.team.members.filter(m => m !== member);
  for (const dateKey of Object.keys(state.checkins)) {
    if (state.checkins[dateKey] && state.checkins[dateKey][member]) {
      delete state.checkins[dateKey][member];
    }
  }
}

function renderMembers(state) {
  const list = document.getElementById('membersList');
  list.innerHTML = '';
  state.team.members.forEach(member => {
    const li = document.createElement('li');
    li.className = 'list-item';
    const left = document.createElement('div');
    left.textContent = member;
    const right = document.createElement('div');
    right.className = 'member-actions';

    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.className = 'danger';
    removeBtn.onclick = () => {
      deleteMemberEverywhere(state, member);
      saveState(state);
      renderAll(state);
    };

    right.appendChild(removeBtn);
    li.appendChild(left);
    li.appendChild(right);
    list.appendChild(li);
  });
}

function renderActiveMemberOptions(state) {
  const select = document.getElementById('activeMember');
  const current = select.value;
  select.innerHTML = '';
  state.team.members.forEach(member => {
    const opt = document.createElement('option');
    opt.value = member;
    opt.textContent = member;
    select.appendChild(opt);
  });
  if (state.team.members.length > 0) {
    select.value = state.team.members.includes(current) ? current : state.team.members[0];
  }
}

function populateCheckinForm(state) {
  const dateInput = document.getElementById('checkinDate');
  const dateKey = formatDateKey(dateInput.value || new Date());
  const member = document.getElementById('activeMember').value;
  const existing = member ? getCheckin(state, dateKey, member) : null;
  document.getElementById('yesterday').value = existing?.yesterday || '';
  document.getElementById('today').value = existing?.today || '';
  document.getElementById('blockers').value = existing?.blockers || '';
  document.getElementById('mood').value = existing?.mood || '🙂';
  document.getElementById('notes').value = existing?.notes || '';
}

function generateSummaryForDate(state, dateKey) {
  const entries = state.checkins[dateKey] || {};
  const members = Object.keys(entries).sort((a, b) => a.localeCompare(b));
  const lines = [];
  lines.push(`# Standup — ${dateKey}`);
  for (const member of members) {
    const e = entries[member];
    lines.push(`\n## ${member} ${e.mood || ''}`.trim());
    if (e.notes) lines.push(`> ${e.notes}`);
    if (e.yesterday) {
      lines.push(`\n**Yesterday**`);
      e.yesterday.split(/\n+/).forEach(l => lines.push(`- ${l}`));
    }
    if (e.today) {
      lines.push(`\n**Today**`);
      e.today.split(/\n+/).forEach(l => lines.push(`- ${l}`));
    }
    if (e.blockers) {
      lines.push(`\n**Blockers**`);
      e.blockers.split(/\n+/).forEach(l => lines.push(`- ${l}`));
    }
  }
  return lines.join('\n');
}

function renderHistory(state) {
  const from = document.getElementById('historyFrom').value;
  const to = document.getElementById('historyTo').value;
  const container = document.getElementById('history');
  container.innerHTML = '';

  const dates = Object.keys(state.checkins).sort();
  const filtered = dates.filter(d => (!from || d >= from) && (!to || d <= to));
  if (filtered.length === 0) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No history in the selected range.';
    container.appendChild(p);
    return;
  }

  filtered.forEach(dateKey => {
    const section = document.createElement('div');
    section.style.marginBottom = '16px';
    const title = document.createElement('div');
    title.className = 'tag';
    title.textContent = dateKey;
    section.appendChild(title);

    const pre = document.createElement('pre');
    pre.className = 'mono';
    pre.style.whiteSpace = 'pre-wrap';
    pre.textContent = generateSummaryForDate(state, dateKey);
    section.appendChild(pre);
    container.appendChild(section);
  });
}

function renderAll(state) {
  document.getElementById('teamName').value = state.team.name || '';
  renderMembers(state);
  renderActiveMemberOptions(state);
  populateCheckinForm(state);
}

function init() {
  const state = loadState();

  // Set default dates
  const today = todayKey();
  document.getElementById('checkinDate').value = today;
  document.getElementById('historyFrom').value = today;
  document.getElementById('historyTo').value = today;

  // Hook up events
  document.getElementById('saveTeamBtn').onclick = () => {
    const name = document.getElementById('teamName').value.trim();
    state.team.name = name;
    saveState(state);
  };

  document.getElementById('addMemberBtn').onclick = () => {
    const name = document.getElementById('memberName').value.trim();
    if (!name) return;
    if (!state.team.members.includes(name)) {
      state.team.members.push(name);
      state.team.members.sort((a, b) => a.localeCompare(b));
      saveState(state);
      document.getElementById('memberName').value = '';
      renderAll(state);
    }
  };

  document.getElementById('activeMember').onchange = () => populateCheckinForm(state);
  document.getElementById('checkinDate').onchange = () => populateCheckinForm(state);

  document.getElementById('saveCheckinBtn').onclick = () => {
    const member = document.getElementById('activeMember').value;
    if (!member) { alert('Add a team member first.'); return; }
    const dateKey = formatDateKey(document.getElementById('checkinDate').value);
    const payload = {
      yesterday: document.getElementById('yesterday').value.trim(),
      today: document.getElementById('today').value.trim(),
      blockers: document.getElementById('blockers').value.trim(),
      mood: document.getElementById('mood').value,
      notes: document.getElementById('notes').value.trim()
    };
    setCheckin(state, dateKey, member, payload);
    saveState(state);
    populateCheckinForm(state);
  };

  document.getElementById('generateSummaryBtn').onclick = () => {
    const dateKey = formatDateKey(document.getElementById('checkinDate').value);
    document.getElementById('summary').value = generateSummaryForDate(state, dateKey);
  };

  document.getElementById('copySummaryBtn').onclick = async () => {
    const content = document.getElementById('summary').value;
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  document.getElementById('refreshHistoryBtn').onclick = () => renderHistory(state);

  document.getElementById('exportBtn').onclick = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scrumless-export-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  document.getElementById('importFile').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!data || typeof data !== 'object') throw new Error('Invalid data');
        // naive validation
        if (!data.team || !Array.isArray(data.team.members)) throw new Error('Invalid team');
        if (!data.checkins || typeof data.checkins !== 'object') throw new Error('Invalid checkins');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        const loaded = loadState();
        renderAll(loaded);
        renderHistory(loaded);
      } catch (err) {
        alert('Failed to import: ' + (err?.message || 'unknown error'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  });

  // Initial render
  renderAll(state);
  renderHistory(state);
}

document.addEventListener('DOMContentLoaded', init);


// "Edit text" mode: click any text on the page to change it, then Save to write js/content.js.
// The button only appears when the site runs on your own computer (localhost or a file),
// so visitors to the published site never see it. Add #edit to any URL to force it on.
(() => {
  const S = window.SITE;
  if (!S) return;
  const C = S.content;
  const onMyComputer = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname) || location.protocol === 'file:';
  if (!onMyComputer && location.hash !== '#edit') return;

  const DRAFT_KEY = 'site-content-draft';
  const editable = () => document.querySelectorAll('[data-edit], [data-photo][data-field]');
  let editing = false, dirty = false, fileHandle = null;

  // ---------- UI ----------
  const toggle = document.createElement('button');
  toggle.type = 'button'; toggle.className = 'edit-toggle'; toggle.textContent = 'Edit text';

  const bar = document.createElement('div');
  bar.className = 'editbar'; bar.hidden = true; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Text editor');
  bar.innerHTML = `
    <span class="editbar-dot" aria-hidden="true"></span>
    <p class="editbar-help">Click any text to change it. Wrap words in <b>*asterisks*</b> for gold italics.</p>
    <p class="editbar-status" role="status"></p>
    <div class="editbar-actions">
      <button type="button" class="smallbtn" data-act="restore" hidden>Restore unsaved edits</button>
      <button type="button" class="smallbtn" data-act="done">Done</button>
      <button type="button" class="btn" data-act="save">Save</button>
    </div>`;
  document.body.append(toggle, bar);
  const status = bar.querySelector('.editbar-status');
  const say = (msg, isError) => { status.textContent = msg; status.classList.toggle('is-error', !!isError); };

  // ---------- Edit mode ----------
  function start() {
    editing = true;
    document.body.classList.add('editing');
    S.revealAll();
    editable().forEach(el => {
      el.textContent = valueOf(el);   // show the raw text, *asterisks* included
      el.contentEditable = 'true';
      el.spellcheck = true;
    });
    toggle.hidden = true; bar.hidden = false;
    let draft = null;
    try { draft = localStorage.getItem(DRAFT_KEY); } catch {}
    bar.querySelector('[data-act="restore"]').hidden = !draft || draft === JSON.stringify(C);
    say(fileHandle ? '' : 'The first time you save, choose js/content.js in the website folder.');
  }

  function stop() {
    editing = false;
    document.body.classList.remove('editing');
    editable().forEach(el => el.removeAttribute('contenteditable'));
    S.applyText();
    S.buildGrid();
    S.revealAll();
    toggle.hidden = false; bar.hidden = true;
  }

  function valueOf(el) {
    if (el.dataset.edit) return C.text[el.dataset.edit] ?? el.textContent;
    return C.photos[el.dataset.photo][el.dataset.field] ?? '';
  }

  // Keep the content object in step with what's typed
  document.addEventListener('input', e => {
    const el = e.target.closest && e.target.closest('[contenteditable="true"]');
    if (!editing || !el) return;
    const v = el.innerText.replace(/\s+/g, ' ').trim();
    if (el.dataset.edit) C.text[el.dataset.edit] = v;
    else C.photos[el.dataset.photo][el.dataset.field] = v;
    dirty = true;
    say('Unsaved changes');
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(C)); } catch {}
  });

  // Text stays on one line: Enter finishes the edit. Pasting drops any formatting.
  document.addEventListener('keydown', e => {
    if (!editing || !e.target.isContentEditable) return;
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.target.blur(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
  });
  document.addEventListener('paste', e => {
    if (!editing || !e.target.isContentEditable) return;
    e.preventDefault();
    document.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s+/g, ' '));
  });
  // Clicking a link or the photo viewer while editing shouldn't navigate away from the text
  document.addEventListener('click', e => {
    if (editing && e.target.closest('[contenteditable="true"]') && e.target.closest('a, button')) e.preventDefault();
  }, true);

  // ---------- Saving ----------
  function source() {
    return '// Text for the website. Edit it here in any text editor, or open the site on your\n' +
      '// computer, click "Edit text", change things on the page and press Save.\n' +
      '// Wrap words in *asterisks* to show them in gold italics.\n' +
      'window.SITE_CONTENT = ' + JSON.stringify(C, null, 2) + ';\n';
  }

  async function save() {
    const text = source();
    try {
      if (window.showSaveFilePicker) {
        // Chrome and Edge can write straight back to the file; after the first save it's remembered
        if (!fileHandle) fileHandle = await showSaveFilePicker({ suggestedName: 'content.js', types: [{ description: 'Site text', accept: { 'text/javascript': ['.js'] } }] });
        const w = await fileHandle.createWritable(); await w.write(text); await w.close();
        say(`Saved to ${fileHandle.name}. Reload the page any time to check.`);
      } else {
        // Other browsers: download the file to drop into the js folder
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([text], { type: 'text/javascript' }));
        a.download = 'content.js'; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        say('Downloaded content.js. Move it into the js folder, replacing the old one.');
      }
      dirty = false;
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      bar.querySelector('[data-act="restore"]').hidden = true;
    } catch (err) {
      if (err && err.name === 'AbortError') { say('Save cancelled. Your edits are still here.'); return; }
      say(`Couldn't save: ${err && err.message ? err.message : err}. Your edits are still on the page.`, true);
    }
  }

  function restore() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
      Object.assign(C.text, d.text); d.photos.forEach((p, i) => C.photos[i] && Object.assign(C.photos[i], p));
      editable().forEach(el => el.textContent = valueOf(el));
      dirty = true; say('Restored your unsaved edits. Press Save to keep them.');
    } catch { say('Those edits could not be restored.', true); }
    bar.querySelector('[data-act="restore"]').hidden = true;
  }

  toggle.onclick = start;
  bar.addEventListener('click', e => {
    const act = e.target.dataset.act;
    if (act === 'save') save();
    if (act === 'done') stop();
    if (act === 'restore') restore();
  });
  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  if (location.hash === '#edit') start();
  addEventListener('hashchange', () => { if (location.hash === '#edit' && !editing) start(); });
})();

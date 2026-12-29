/* The form is drawn from the schema the server sends, so a new field only has to be added in cms/schema.py. */
const $ = (s, el = document) => el.querySelector(s);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
let S, current = 'hero', timer = 0, saving = null, dirty = false, uid = 0, openItem = null;

async function api(method, path, body) {
  const form = body instanceof FormData;
  let r;
  try {
    r = await fetch('/api/' + path, { method, headers: { 'X-CMS': '1', ...(body && !form ? { 'Content-Type': 'application/json' } : {}) }, body: form ? body : body && JSON.stringify(body) });
  } catch { throw new Error('No connection to the website. Check your internet and try again.'); }
  const data = await r.json().catch(() => ({}));
  if (r.ok) return data;
  if (r.status === 401 && path !== 'login') { showLogin(); }
  throw Object.assign(new Error(typeof data.detail === 'string' ? data.detail : 'That did not work. Try again.'), { status: r.status });
}

/* ---- messages */
let toastTimer;
function toast(text, action, run) {
  const t = $('#toast'), b = $('button', t);
  $('span', t).textContent = text; b.hidden = !action; b.textContent = action || ''; b.onclick = () => { t.hidden = true; run(); };
  t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, action ? 9000 : 4500);
}
function ask(title, text, yes, run) {
  const d = $('#ask'); $('h2', d).textContent = title; $('p', d).textContent = text; $('#askYes').textContent = yes;
  $('#askYes').onclick = () => { d.close(); run(); }; d.showModal();
}
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
const when = t => new Date(t * 1000).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
function status(text, bad) {
  const s = $('#status');
  s.textContent = text || (S.changed ? 'Draft saved, not public yet' : `Published ${when(S.published_at)}`); s.className = bad ? 'bad' : '';
  $('#publish').disabled = !S.changed && !dirty; $('#undoAll').hidden = !S.changed;
}

/* ---- saving: every change is kept as a draft about a second after typing stops */
function changed() { dirty = true; $('#publish').disabled = false; status('Saving…'); clearTimeout(timer); timer = setTimeout(() => save().catch(() => {}), 900); }
async function save() {
  clearTimeout(timer);
  if (saving) { await saving; }
  if (!dirty) return;
  dirty = false;
  saving = api('PUT', 'draft', { content: S.content, rev: S.rev });
  try {
    const r = await saving; S.rev = r.rev; S.changed = r.changed; S.problems = r.problems;
    if (!dirty) status(); showProblems(); reloadPreview();
  } catch (e) {
    dirty = true; status(e.message, true);
    if (e.status === 409) ask('Changed in another window', e.message + ' What you typed here since then will not be kept.', 'Reload', load);
    throw e;
  } finally { saving = null; }
}
addEventListener('beforeunload', e => { if (dirty) e.preventDefault(); });

/* ---- preview */
const frame = $('#preview iframe'), stage = $('.stagep');
function goTo(anchor) {
  const d = frame.contentDocument, t = d?.getElementById(anchor); if (!t) return;
  d.documentElement.style.scrollBehavior = 'auto'; frame.contentWindow.scrollTo(0, anchor === 'home' ? 0 : t.getBoundingClientRect().top + frame.contentWindow.scrollY - 72);
}
function reloadPreview(first) {
  const y = frame.contentWindow?.scrollY || 0;
  frame.onload = () => { frame.contentDocument.documentElement.style.scrollBehavior = 'auto'; first ? goTo(sec().anchor) : frame.contentWindow.scrollTo(0, y); };
  frame.src = '/admin/preview?' + S.rev;
}
function fit() { const full = stage.classList.contains('full'), k = full ? stage.clientWidth / 1280 : 1; frame.style.transform = full ? `scale(${k})` : ''; frame.style.height = full ? stage.clientHeight / k + 'px' : ''; }
new ResizeObserver(fit).observe(stage);
document.querySelectorAll('.seg button').forEach(b => b.onclick = () => { document.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-pressed', x === b)); stage.classList.toggle('full', b.dataset.w === 'full'); fit(); setTimeout(() => goTo(sec().anchor), 250); });
$('#showPreview').onclick = async () => { await save().catch(() => {}); document.body.classList.add('pv'); setTimeout(() => goTo(sec().anchor), 60); };
$('#hidePreview').onclick = () => document.body.classList.remove('pv');

/* ---- form */
const sec = () => S.schema.find(s => s.key === current) || S.schema[0];
const blank = fields => Object.fromEntries(fields.map(f => [f.key, f.type === 'bool' ? !!f.default : f.type === 'list' ? [] : f.type === 'select' ? f.options[0][0] : f.type === 'number' ? f.min : '']));

function field(f, data, onName) {
  const id = 'f' + ++uid, box = el('div', { className: 'field' }), v = data[f.key], set = x => { data[f.key] = x; onName?.(); changed(); };
  const help = f.help && el('small', { textContent: f.help, id: id + 'h' });
  let input;
  if (f.type === 'bool') {
    input = el('input', { type: 'checkbox', id, checked: v, onchange: e => set(e.target.checked) });
    box.append(el('label', { className: 'check', htmlFor: id }, input, f.label));
  } else if (f.type === 'image') {
    const show = el('div'), draw = () => { const src = data[f.key]; pic.replaceChildren(src ? el('img', { src, alt: '' }) : el('div', { className: 'none', textContent: 'No photo' })); btn.textContent = src ? 'Change photo' : 'Choose photo'; rm.hidden = !src || !!f.required; };
    const pic = el('span'), btn = el('button', { type: 'button', className: 'btn', onclick: () => choose(u => { set(u); draw(); }) }), rm = el('button', { type: 'button', className: 'btn', textContent: 'Remove photo', onclick: () => { set(''); draw(); } });
    btn.setAttribute('aria-label', 'Choose: ' + f.label); show.append(btn, rm);
    box.append(el('span', { className: 'lab', textContent: f.label }), el('div', { className: 'photo' }, pic, show)); draw();
  } else if (f.type === 'list') {
    box.append(el('span', { className: 'lab', textContent: f.label }), list(f, data));
  } else {
    if (f.type === 'area') input = el('textarea', { value: v, rows: Math.min(8, Math.max(2, Math.ceil(v.length / 60))) });
    else if (f.type === 'select') { input = el('select', {}, ...f.options.map(([k, n]) => new Option(n, k))); input.value = v; }
    else input = el('input', { type: { number: 'number', url: 'url', youtube: 'url', phone: 'tel' }[f.type] || 'text', value: v });
    if (f.type === 'number') Object.assign(input, { min: f.min, max: f.max, step: f.step || 1 });
    if (f.max && f.type !== 'number') input.maxLength = f.max;
    input.id = id; input.addEventListener(f.type === 'select' ? 'change' : 'input', e => set(f.type === 'number' && e.target.value !== '' ? +e.target.value : e.target.value));
    box.append(el('label', { htmlFor: id, textContent: f.label }), input);
  }
  if (help) { box.append(help); input?.setAttribute('aria-describedby', id + 'h'); }
  return box;
}

function list(f, data) {
  const items = data[f.key], wrap = el('div'), holder = el('div', { className: 'items' });
  const draw = () => {
    holder.replaceChildren(...items.map((it, i) => {
      const name = el('span'), thumb = el('img', { alt: '' }), title = () => { name.textContent = it[f.name] || 'No name yet'; if (it.visible === false) name.append(el('i', { textContent: ' (hidden)' })); thumb.hidden = !it.image; if (it.image) thumb.src = it.image; };
      title();
      const move = d => { items.splice(i + d, 0, items.splice(i, 1)[0]); openItem = it; changed(); draw(); };
      const d = el('details', { className: 'item', open: openItem === it }, el('summary', {}, thumb, name));
      const fill = () => { if (d.open && d.children.length < 2) d.append(el('div', { className: 'in' }, el('div', { className: 'fields' }, ...f.fields.map(x => field(x, it, title))),
        el('div', { className: 'row' }, el('button', { type: 'button', className: 'btn', textContent: 'Move up', disabled: !i, onclick: () => move(-1) }), el('button', { type: 'button', className: 'btn', textContent: 'Move down', disabled: i === items.length - 1, onclick: () => move(1) }),
          el('button', { type: 'button', className: 'btn del', textContent: 'Remove', onclick: () => { items.splice(i, 1); changed(); draw(); toast(`Removed ${it[f.name] || 'the item'}.`, 'Undo', () => { items.splice(i, 0, it); changed(); if (holder.isConnected) draw(); }); } })))); };
      d.ontoggle = fill; fill(); return d;
    }));
    add.disabled = items.length >= f.max;
  };
  const add = el('button', { type: 'button', className: 'btn', textContent: f.add, onclick: () => { const it = blank(f.fields); items.push(it); openItem = it; changed(); draw(); holder.lastChild.scrollIntoView({ block: 'nearest' }); $('input,textarea,button', holder.lastChild.children[1])?.focus(); } });
  draw(); wrap.append(holder, add); return wrap;
}

function showProblems() {
  const box = $('.probs'); if (!box) return;
  const mine = S.problems.filter(p => p.startsWith(sec().title + ':') || p.startsWith(sec().title + ','));
  box.hidden = !mine.length; box.replaceChildren(...mine.map(p => { const t = p.slice(sec().title.length + 2); return el('span', { textContent: t[0].toUpperCase() + t.slice(1) }); }));
}

function draw() {
  uid = 0;
  const btn = (key, title) => { const b = el('button', { type: 'button', textContent: title, onclick: () => { current = key; openItem = null; draw(); $('#form').scrollTop = 0; b.isConnected || $('#nav [aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' }); if (sec().key === key) goTo(sec().anchor); } }); if (key === current) b.setAttribute('aria-current', 'page'); return b; };
  $('#nav').replaceChildren(...S.schema.map(s => btn(s.key, s.title)), el('hr'), btn('history', 'Earlier versions'), btn('password', 'Password'), el('button', { type: 'button', textContent: 'Sign out', onclick: async () => { try { await save(); await api('POST', 'logout'); showLogin(); } catch (e) { toast(e.message); } } }));
  const F = $('#form');
  if (current === 'history') return drawHistory(F);
  if (current === 'password') return drawPassword(F);
  const s = sec(), probs = el('div', { className: 'probs', role: 'alert', hidden: true });
  F.replaceChildren(el('h2', { textContent: s.title }), ...(s.help ? [el('p', { className: 'note', textContent: s.help })] : []), probs, el('div', { className: 'fields' }, ...s.fields.map(f => field(f, S.content[s.key]))));
  showProblems();
}

async function drawHistory(F) {
  F.replaceChildren(el('h2', { textContent: 'Earlier versions' }), el('p', { className: 'note', textContent: 'Each time you publish, that version is kept here. Bringing one back puts it in your draft, so you can check it before publishing.' }));
  try {
    const h = await api('GET', 'history');
    F.append(el('ul', { className: 'hist' }, ...h.map((x, i) => el('li', {}, el('span', { textContent: when(x.at) + (i ? '' : ', public now') }), el('button', { type: 'button', className: 'btn', textContent: 'Bring back', onclick: () => ask('Bring back this version?', 'It replaces your current draft. The public website does not change until you publish.', 'Bring back', async () => { try { await save(); await api('POST', `history/${x.id}/restore`); await load(); toast('Brought back. Check the preview, then publish.'); } catch (e) { toast(e.message); } }) })))));
  } catch (e) { toast(e.message); }
}

function drawPassword(F) {
  const old = el('input', { type: 'password', id: 'po', autocomplete: 'current-password', required: true }), nw = el('input', { type: 'password', id: 'pn', autocomplete: 'new-password', minLength: 10, required: true }), err = el('p', { className: 'err', role: 'alert' });
  const form = el('form', { className: 'fields' }, el('div', { className: 'field' }, el('label', { htmlFor: 'po', textContent: 'Current password' }), old), el('div', { className: 'field' }, el('label', { htmlFor: 'pn', textContent: 'New password' }), nw, el('small', { textContent: 'At least 10 characters.' })), err, el('div', {}, el('button', { className: 'btn main', textContent: 'Change password' })));
  form.onsubmit = async e => { e.preventDefault(); err.textContent = ''; try { await save(); await api('POST', 'password', { old: old.value, new: nw.value }); showLogin(); toast('Password changed. Sign in with the new one.'); } catch (x) { err.textContent = x.message; } };
  F.replaceChildren(el('h2', { textContent: 'Password' }), el('p', { className: 'note', textContent: 'Changing it signs you out on every device.' }), form);
}

/* ---- photos */
async function choose(use) {
  const d = $('#pick'), err = $('.err', d), lib = $('.lib', d), file = $('input', d);
  const take = u => { d.close(); use(u); };
  err.textContent = ''; lib.replaceChildren(); d.showModal();
  file.value = ''; file.onchange = async () => {
    if (!file.files[0]) return; err.textContent = ''; const l = file.parentNode.firstChild, was = 'Upload a new photo'; l.textContent = 'Uploading…'; file.disabled = true;
    try { const b = new FormData(); b.append('file', file.files[0]); take((await api('POST', 'media', b)).url); } catch (e) { err.textContent = e.message; } finally { l.textContent = was; file.disabled = false; file.value = ''; }
  };
  try { lib.replaceChildren(...(await api('GET', 'media')).map((u, i) => { const b = el('button', { type: 'button', onclick: () => take(u) }, el('img', { src: u, alt: '', loading: 'lazy' })); b.setAttribute('aria-label', 'Photo ' + (i + 1)); return b; })); } catch (e) { err.textContent = e.message; }
}

/* ---- publish */
$('#publish').onclick = async () => {
  try {
    await save();
    if (S.problems.length) { const p = S.problems[0], s = S.schema.find(x => p.startsWith(x.title + ':') || p.startsWith(x.title + ',')); if (s) { current = s.key; draw(); } return toast('Fix this first. ' + p); }
    ask('Publish your changes?', 'Everyone who opens the website will see them right away.', 'Publish', async () => { try { const r = await api('POST', 'publish', { rev: S.rev }); S.changed = false; S.published_at = r.published_at; status(); toast('Published.', 'Open website', () => open('/', '_blank')); if (current === 'history') draw(); } catch (e) { toast(e.message); } });
  } catch (e) { toast(e.message); }
};
$('#undoAll').onclick = () => ask('Undo all changes?', 'Your draft goes back to what is public now.', 'Undo changes', async () => { try { clearTimeout(timer); dirty = false; await saving; await api('POST', 'discard'); await load(); } catch (e) { toast(e.message); } });

/* ---- start */
function showLogin() { clearTimeout(timer); dirty = false; document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('#app').hidden = true; $('#login').hidden = false; $('#pw').value = ''; $('#pw').focus(); }
$('#login form').onsubmit = async e => { e.preventDefault(); const err = $('#login .err'); err.textContent = ''; try { await api('POST', 'login', { password: $('#pw').value }); await load(); } catch (x) { err.textContent = x.message; $('#pw').select(); } };
async function load() {
  dirty = false; S = await api('GET', 'content'); $('#login').hidden = true; $('#app').hidden = false; draw(); status(); reloadPreview(true);
}
load().catch(e => { if (e.status !== 401) toast(e.message); });

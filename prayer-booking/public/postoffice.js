// Post office search box: type a post office name or PIN code and pick from the list.
// Free text is still accepted when nothing matches. Needs i18n.js (t) and /api/postoffices.
function attachPostOffice(input) {
  const wrap = document.createElement('div'); wrap.className = 'combo';
  input.parentNode.insertBefore(wrap, input); wrap.append(input);
  const list = document.createElement('ul'); list.className = 'combo-list hidden'; list.id = (input.id || 'po') + '-list'; list.setAttribute('role', 'listbox');
  wrap.append(list);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id); input.setAttribute('autocomplete', 'off'); input.setAttribute('autocapitalize', 'words'); input.spellcheck = false;

  const cache = new Map();
  let items = [], active = -1, timer = null, ctrl = null, seq = 0;
  const text = (cls, msg) => { const li = document.createElement('li'); li.className = cls; li.textContent = msg; li.setAttribute('aria-disabled', 'true'); return li; };
  const close = () => { list.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; };
  const open = () => { list.classList.remove('hidden'); input.setAttribute('aria-expanded', 'true'); };
  const valueOf = (o) => `${o.name} (${o.pin})`;

  function setActive(i) {
    const lis = list.querySelectorAll('li[role=option]'); if (!lis.length) return;
    active = (i + lis.length) % lis.length;
    lis.forEach((li, k) => { li.classList.toggle('active', k === active); li.setAttribute('aria-selected', String(k === active)); });
    input.setAttribute('aria-activedescendant', lis[active].id); lis[active].scrollIntoView({ block: 'nearest' });
  }
  function pick(o) {
    input.value = valueOf(o); input.dataset.pin = o.pin; close();
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function render(results, q) {
    list.replaceChildren(); items = results; active = -1;
    if (q.length < 2) list.append(text('combo-hint', t('poHint')));
    else if (!results.length) list.append(text('combo-empty', t('poNone')));
    results.forEach((o, i) => {
      const li = document.createElement('li'); li.setAttribute('role', 'option'); li.id = list.id + '-' + i;
      const b = document.createElement('b'); b.textContent = o.name;
      const pin = document.createElement('span'); pin.className = 'pin'; pin.textContent = o.pin;
      const sm = document.createElement('small'); sm.textContent = `${o.district}, ${o.state}`;
      li.append(b, pin, sm);
      li.addEventListener('mousedown', (e) => e.preventDefault());   // keep focus in the box
      li.addEventListener('click', () => pick(o));
      list.append(li);
    });
    open();
  }
  async function search() {
    const q = input.value.trim(); const mine = ++seq;
    if (q.length < 2) { render([], q); return; }
    if (cache.has(q)) { render(cache.get(q), q); return; }
    if (ctrl) ctrl.abort(); ctrl = new AbortController();
    try {
      const r = await fetch('/api/postoffices?q=' + encodeURIComponent(q), { signal: ctrl.signal });
      const d = r.ok ? await r.json() : [];
      cache.set(q, d); if (mine === seq) render(d, q);
    } catch (e) { if (e.name !== 'AbortError' && mine === seq) render([], q); }
  }

  input.addEventListener('input', () => { delete input.dataset.pin; clearTimeout(timer); timer = setTimeout(search, 150); });
  input.addEventListener('focus', () => { if (document.activeElement === input) search(); });
  input.addEventListener('blur', () => setTimeout(close, 180));      // after a tap on an item has registered
  input.addEventListener('keydown', (e) => {
    const isOpen = !list.classList.contains('hidden');
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!isOpen) search(); else setActive(active + 1); }
    else if (e.key === 'ArrowUp' && isOpen) { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter' && isOpen && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close();
  });
  return { close };
}

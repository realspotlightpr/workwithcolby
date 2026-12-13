(() => {
  'use strict';
  const byId = new Map((window.WWC_PROJECTS || []).map(item => [item.id, item]));
  const showroom = document.getElementById('showroom');
  const modal = document.getElementById('sr-dialog');
  if (!showroom || !modal || !byId.size) return;
  const find = (sel) => modal.querySelector(sel);
  const stage = find('.sr-stage'), port = find('.sr-viewport'), device = find('.sr-device');
  const notes = find('.sr-modal-notes'), help = find('.sr-help'), link = find('.sr-site-link');
  const search = showroom.querySelector('input'), cards = [...showroom.querySelectorAll('[data-portfolio-project]')];
  const styleButtons = [...showroom.querySelectorAll('[data-sr-style]')];
  const groups = [...showroom.querySelectorAll('.sr-style-group')];
  const filterButtons = [...showroom.querySelectorAll('[data-sr-filter]')];
  const modeButtons = [...modal.querySelectorAll('[data-sr-mode]')];
  const close = find('.sr-close');
  let filter = 'all', styleFilter = 'all', current = null, mode = 'notes', frame = null, opener = null;
  const normalize = text => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  function applyFilters() {
    const q = normalize(search.value.trim());
    let count = 0;
    for (const card of cards) {
      const p = byId.get(card.dataset.portfolioProject);
      card.hidden = !(p && (filter === 'all' || p.state === filter) && (styleFilter === 'all' || p.style === styleFilter) &&
        normalize([p.title, p.category, p.style, p.description, ...p.tags].join(' ')).includes(q));
      if (!card.hidden) count++;
    }
    groups.forEach(group => {group.hidden = !group.querySelector('[data-portfolio-project]:not([hidden])');});
    showroom.querySelector('.sr-result').textContent = count === 1 ? '1 project' : count + ' projects';
    showroom.querySelector('.sr-empty').hidden = count > 0;
  }
  styleButtons.forEach(button => button.addEventListener('click', () => {
    styleFilter = button.dataset.srStyle;
    styleButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    applyFilters();
  }));
  filterButtons.forEach(button => button.addEventListener('click', () => {
    filter = button.dataset.srFilter;
    filterButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
    applyFilters();
  }));
  search.addEventListener('input', applyFilters);
  function fit() {
    if (!current?.embed || mode === 'notes' || !modal.open) return;
    const width = mode === 'phone' ? 390 : 1280;
    const max = Math.max(1, stage.clientWidth - 24);
    const scale = Math.min(1, max / width);
    const visibleHeight = mode === 'phone' ? Math.min(565, innerHeight * .6) : Math.min(540, innerHeight * .57);
    device.style.setProperty('--sr-screen-w', (width * scale) + 'px');
    device.style.setProperty('--sr-screen-h', visibleHeight + 'px');
    if (frame) {
      frame.style.width = width + 'px';
      frame.style.height = Math.round(visibleHeight / scale) + 'px';
      frame.style.transform = 'scale(' + scale + ')';
    }
  }
  function setMode(next) {
    mode = current?.embed ? next : 'notes';
    modeButtons.forEach(button => {
      const buttonMode = button.dataset.srMode;
      button.setAttribute('aria-pressed', String(buttonMode === mode));
      button.hidden = !current?.embed && buttonMode !== 'notes';
    });
    stage.hidden = mode === 'notes'; notes.hidden = mode !== 'notes'; help.hidden = mode === 'notes';
    device.dataset.screen = mode;
    if (mode === 'notes') {
      if (frame) frame.tabIndex = -1;
      return;
    }
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = 'Interactive preview of ' + current.title;
      frame.setAttribute('sandbox','allow-scripts allow-same-origin');
      frame.setAttribute('referrerpolicy','no-referrer');
      frame.setAttribute('credentialless','');
      frame.src = current.url;
      port.replaceChildren(frame);
    }
    frame.tabIndex = 0; fit();
  }
  function start(p, button) {
    current = p; opener = button;
    find('#sr-dialog-title').textContent = p.title;
    find('.sr-modal-state').textContent = p.state;
    find('.sr-note-type').textContent = p.style + ' · ' + p.category;
    find('.sr-note-copy').textContent = p.description;
    find('.sr-note-tags').replaceChildren(...p.tags.map(t => {
      const li = document.createElement('li'); li.textContent = t; return li;
    }));
    const image = find('.sr-note-image');
    image.replaceChildren();
    image.hidden = !p.image;
    if (p.image) {
      const el = new Image(); el.src = p.image; el.alt = p.title + ' website screenshot';
      image.append(el);
    }
    link.hidden = !p.url;
    if (p.url) {
      link.href = p.url;
      find('.sr-address').textContent = new URL(p.url).hostname;
    } else link.removeAttribute('href');
    find('.sr-availability').textContent = p.embed
      ? 'Browse the design with the Desktop and Phone controls.'
      : (p.url ? 'This website does not allow an interactive embed. You can still open the original.' : 'This project does not have a public interactive preview.');
    modal.showModal();
    document.documentElement.classList.add('sr-lock');
    setMode(p.embed ? (innerWidth < 710 ? 'phone' : 'desktop') : 'notes');
    close.focus({preventScroll:true});
  }
  showroom.addEventListener('click', event => {
    const trigger = event.target.closest('[data-open-project]');
    if (!trigger) return;
    const p = byId.get(trigger.dataset.openProject);
    if (p) start(p, trigger);
  });
  modeButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.srMode)));
  close.addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    port.replaceChildren(); frame = null; current = null;
    document.documentElement.classList.remove('sr-lock');
    if (opener?.isConnected) opener.focus({preventScroll:true});
  });
  addEventListener('resize', fit, {passive:true});
})();

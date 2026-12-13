(() => {
  'use strict';
  const byId = new Map((window.WWC_PROJECTS || []).map(item => [item.id, item]));
  const scenes = new Map(Object.entries(window.WWC_SCENES || {}).map(([id, spec]) => {
    const [type, heading, steps, actions, color] = spec;
    return [id,{type,heading,steps:steps.split('|'),actions:actions.split('|'),color}];
  }));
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
  const close = find('.sr-close'), demo = find('.sr-demo');
  const make = (tag,cls,copy) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (copy) node.textContent = copy;
    return node;
  };
  function art(p, scene, index, thumb) {
    const node = make('div','sr-screen-art');
    node.dataset.type = scene.type;
    node.dataset.scene = p.id;
    node.dataset.step = index;
    node.style.setProperty('--accent',scene.color);
    if (thumb) node.setAttribute('aria-hidden','true');
    const head = make('div','sr-screen-head');
    head.append(make('strong','',p.title),make('span','','•••'));
    const content = make('div','sr-screen-body');
    const info = make('div','sr-screen-info');
    info.append(make('span','sr-screen-tag',thumb?'Design illustration':'Sample screen '+(index+1)+' of 3'),
      make('strong','',scene.steps[index]),
      make('span','sr-screen-action',scene.actions[index]));
    const shape = make('div','sr-sculpture');
    for(let j=0;j<6;j++) shape.append(make('i'));
    const rows = make('div','sr-screen-rows');
    scene.steps.forEach((step,k) => {
      const cell=make('span',k===index?'is-current':'');
      cell.append(make('b','',String(k+1).padStart(2,'0')),make('span','',step));
      rows.append(cell);
    });
    content.append(info,shape);
    node.append(head,content,rows);
    return node;
  }
  for (const card of cards) {
    const p=byId.get(card.dataset.portfolioProject);
    const blank=card.querySelector('.sr-artcode');
    if (blank) blank.replaceWith(art(p,scenes.get(p.id),0,true));
  }
  function makeDemo(p) {
    const scene=scenes.get(p.id), buttons=make('div','sr-scene-buttons');
    const meta=make('div','sr-demo-meta');
    meta.append(make('h3','',scene.heading),make('p','','Guided demo · Illustrative screens, not the live site. Nothing is submitted.'));
    const screen=make('div','sr-demo-screen');
    screen.setAttribute('aria-live','polite');
    function pick(index) {
      screen.replaceChildren(art(p,scene,index,false));
      [...buttons.children].forEach((el,i) => el.setAttribute('aria-pressed',String(i===index)));
    }
    scene.steps.forEach((step,i)=>{
      const button=make('button','',step);
      button.type='button';
      button.addEventListener('click',()=>pick(i));
      buttons.append(button);
    });
    demo.replaceChildren(meta,screen,buttons);
    pick(0);
  }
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
    if (!current?.embed || !['desktop','phone'].includes(mode) || !modal.open) return;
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
    mode = !current?.embed && ['desktop','phone'].includes(next) ? 'demo' : next;
    modeButtons.forEach(button => {
      const buttonMode = button.dataset.srMode;
      button.setAttribute('aria-pressed', String(buttonMode === mode));
      button.hidden = !current?.embed && ['desktop','phone'].includes(buttonMode);
    });
    const website = ['desktop','phone'].includes(mode);
    stage.hidden = !website; help.hidden = !website; notes.hidden = mode !== 'notes'; demo.hidden = mode !== 'demo';
    device.dataset.screen = mode;
    if (!website) {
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
    makeDemo(p);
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
      : (p.url ? 'This website does not allow an interactive embed. You can still open the original or try the guided demo.' : 'The guided demo uses illustrative screens; the original is not shared here.');
    modal.showModal();
    document.documentElement.classList.add('sr-lock');
    setMode('demo');
    close.focus({preventScroll:true});
  }
  document.addEventListener('click', event => {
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

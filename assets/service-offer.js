(function () {
  'use strict';
  // December 20, 2026 through the end of the day in Puerto Rico (AST).
  var deadline = Date.parse('2026-12-21T00:00:00-04:00');
  var offers = document.querySelectorAll('[data-holiday-offer]');
  var clocks = document.querySelectorAll('[data-countdown],[data-service-countdown]');
  var section = document.querySelector('[data-holiday-section]');
  var snow = document.querySelector('[data-holiday-snow]');
  var pause = document.querySelector('[data-holiday-pause]');
  var bar = document.querySelector('[data-offer-bar],[data-service-offer-bar]');
  var footerVisible = false, dismissed = false, prevActive;
  var timer;
  function syncBar() {
    if (!bar) return;
    var threshold = bar.hasAttribute('data-offer-bar') ? 520 : 420;
    bar.classList.toggle('show', !bar.hidden && !footerVisible && !dismissed && window.scrollY > threshold);
  }
  function update() {
    var remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    var active = remaining > 0;
    if (active !== prevActive) {
      prevActive = active;
      offers.forEach(function (el) { el.hidden = !active; });
      if (section) section.toggleAttribute('data-holiday-active', active);
      if (snow) snow.hidden = !active;
      if (pause) pause.hidden = !active;
      document.dispatchEvent(new CustomEvent('wwc-offer-change', { detail: { active: active } }));
      syncBar();
    }
    if (!active) { clearInterval(timer); return; }
    var values = [Math.floor(remaining / 86400), Math.floor(remaining % 86400 / 3600), Math.floor(remaining % 3600 / 60), remaining % 60];
    clocks.forEach(function (clock) {
      var cls = clock.hasAttribute('data-service-countdown') ? 'service-count-unit' : 'count-unit';
      clock.innerHTML = ['Days', 'Hrs', 'Min', 'Sec'].map(function (label, i) {
        return '<span class="' + cls + '"><b>' + String(values[i]).padStart(2, '0') + '</b><small>' + label + '</small></span>';
      }).join('');
    });
  }
  window.wwcHolidayOfferActive = function () { return Date.now() < deadline; };
  if (snow && pause && window.wwcHolidayOfferActive()) {
    for (var i = 0; i < 28; i++) {
      var flake = document.createElement('i');
      flake.style.setProperty('--lane', (1 + ((i * 17) % 60) / 10) + '%');
      flake.style.setProperty('--size', (3 + i % 6) + 'px');
      flake.style.setProperty('--fall', (9 + (i * 7) % 11) + 's');
      flake.style.setProperty('--delay', -(i * 1.73 % 18) + 's');
      flake.style.setProperty('--opacity', 0.38 + (i % 6) * 0.1);
      flake.style.setProperty('--sway', (i % 2 ? 1 : -1) * (9 + i % 15) + 'px');
      snow.appendChild(flake);
    }
    pause.addEventListener('click', function () {
      var stopped = snow.toggleAttribute('data-paused');
      pause.setAttribute('aria-pressed', String(stopped));
      pause.textContent = stopped ? 'Resume falling snow' : 'Pause falling snow';
    });
  }
  if (bar) {
    window.addEventListener('scroll', syncBar, { passive: true });
    var footer = document.querySelector('footer');
    if (footer && 'IntersectionObserver' in window) {
      new IntersectionObserver(function(entries) {
        footerVisible = entries[0].isIntersecting;
        syncBar();
      }, { threshold: 0.05 }).observe(footer);
    }
    var close = bar.querySelector('[data-offer-close],[data-service-offer-close]');
    if (close) close.addEventListener('click', function () { dismissed = true; syncBar(); });
  }
  update();
  if (window.wwcHolidayOfferActive()) timer = setInterval(update, 1000);
  document.addEventListener('visibilitychange', update);
})();

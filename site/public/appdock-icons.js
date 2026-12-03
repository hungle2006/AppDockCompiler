(() => {
  const icons = {
    '[data-filter="all"]': 'layout-grid',
    '[data-filter="web"]': 'globe',
    '[data-filter="html"]': 'file-code-2',
    '[data-filter="android"]': 'bot',
    '[data-filter="ios"]': 'smartphone',
    '[data-filter="desktop"]': 'monitor',
    '[data-filter="archive"]': 'package',
    '.sort-control': 'arrow-down-up',
    'nav [data-nav="offline"]': 'hard-drive-download',
    'nav [data-nav="manage"]': 'shield-check',
    'nav [data-nav="settings"]': 'settings-2',
    '#menu-toggle': 'menu',
    '#push-bell': 'bell',
    'main:has([data-filter]) .empty-art > div': 'package-open',
    '.appdock-firmware-nav-ico': 'microchip',
    '.brandicon, .mobilehead > a': 'layers',
    '.navitem[href="/"]': 'layout-grid',
    '.navitem[href="/firmware"], .board-symbol': 'microchip',
    '.top-actions > a[href="/"], .sidebar-bottom .back': 'arrow-left',
    '#btn-reload, #usb-scan': 'refresh-cw',
    '#usb-grant': 'plug',
    '#compile': 'play',
    '#download': 'download',
    '#flash': 'usb',
    '.console-top > b, .ide-output-head > b, .ide-serial-head > b': 'square-terminal',
    '.step:nth-of-type(1) b, #mobile-programs': 'library-big',
    '.step:nth-of-type(3) b, #mobile-settings': 'sliders-horizontal',
    '.step:nth-of-type(5) b': 'usb',
    '#mobile-admin': 'shield-check',
  };

  const namespace = 'http://www.w3.org/2000/svg';

  function decorate(root) {
    for (const [selector, name] of Object.entries(icons)) {
      for (const element of root.querySelectorAll(selector)) {
        if (element.querySelector(':scope > [data-dock-icon]')) continue;

        const previous = element.querySelector(':scope > svg');
        const svg = document.createElementNS(namespace, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        svg.setAttribute('class', previous?.getAttribute('class') || 'dock-icon');
        svg.dataset.dockIcon = name;

        const use = document.createElementNS(namespace, 'use');
        use.setAttribute('href', '/appdock-lucide.svg#' + name);
        svg.append(use);
        if (previous) previous.replaceWith(svg);
        else if (element.matches('.step b')) element.replaceChildren(svg);
        else element.prepend(svg);
      }
    }
  }

  const app = document.querySelector('#app');
  if (!app) {
    decorate(document);
    for (const [name, selector] of [['programs', '.catalog'], ['settings', '.config']]) {
      document.querySelector('#mobile-' + name)?.addEventListener('click', () => {
        const section = document.querySelector(selector);
        const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
        requestAnimationFrame(() => section?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' }));
      });
    }
    return;
  }

  function update() {
    decorate(app);
    const main = app.querySelector('#main');
    const footer = main?.querySelector(':scope > footer');
    if (footer && main.querySelector('.settings-grid') && main.lastElementChild !== footer) {
      main.append(footer);
    }
  }

  update();
  let frame;
  new MutationObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      update();
    });
  }).observe(app, { childList: true, subtree: true });
})();

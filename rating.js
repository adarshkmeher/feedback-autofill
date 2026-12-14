// Shared, dependency-free controls for the page, toolbar and interactive demo.
(function (root) {
  'use strict';
  const { TONES } = root.FeedbackCore;

  function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function button(text, className, action) {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  }

  function vector(name, attributes) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function icon(name) {
    const paths = {
      check: 'M5 12.5l4.5 4.5L19 7',
      edit: 'M4 20l4.2-1L20 7.2a2 2 0 0 0 0-2.8l-.4-.4a2 2 0 0 0-2.8 0L5 15.8 4 20Zm10.5-13.5 3 3',
      close: 'm6 6 12 12M6 18 18 6',
      shield: 'M12 2 3.8 5.4v6c0 5 4.6 8.9 8.2 10.6 3.6-1.7 8.2-5.6 8.2-10.6v-6L12 2ZM8.6 11.8l2.3 2.4 4.7-5',
      arrow: 'M4 12h16m-6.5-6.5L20 12l-6.5 6.5',
      reset: 'M4 10a8 8 0 1 1 1 7M4 4v6h6',
    };
    const svg = vector('svg', { viewBox: '0 0 24 24', 'aria-hidden': true, fill: 'none', stroke: 'currentColor',
      'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', width: 18, height: 18 });
    svg.append(vector('path', { d: paths[name] }));
    return svg;
  }

  function logo() {
    const svg = vector('svg', { viewBox: '0 0 40 40', 'aria-hidden': true, width: 34, height: 34, class: 'brand-mark' });
    svg.append(
      vector('path', { fill: '#13734e', d: 'M1 13C1 5 5 1 13 1h14c8 0 12 4 12 12v10c0 8-4 12-12 12H14l-8 4c-1 .5-2 0-2-1.5V31Q1 28 1 23Z' }),
      vector('path', { d: 'm10.5 18.5 6 6L29 12', stroke: '#fff', 'stroke-width': 4.3,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }),
    );
    return svg;
  }

  function face(tone) {
    const i = TONES.indexOf(tone);
    const svg = vector('svg', { viewBox: '0 0 44 44', 'aria-hidden': true, class: 'face', width: 32, height: 32 });
    const ink = ['#174536', '#543d13', '#572f25'][i];
    svg.append(
      vector('circle', { cx: 22, cy: 22, r: 20, fill: ['#92ddb1', '#ffdb76', '#ffa38d'][i], stroke: ink, 'stroke-width': 1.9 }),
      ...[15.4, 28.6].map((cx) => vector('ellipse', { cx, cy: 18.7, rx: 1.8, ry: 2.45, fill: ink })),
      vector('path', { d: ['M14.4 25.2c2.9 7.1 12.3 7.1 15.2 0', 'M16.3 27.3h11.4', 'M15.6 29.7c2.8-5.7 10-5.7 12.8 0'][i],
        stroke: ink, 'stroke-width': 2.35, 'stroke-linecap': 'round', fill: 'none' }),
    );
    return svg;
  }

  function ratings(onSelect) {
    const group = el('div', 'ratings');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'Choose a rating');
    for (const tone of TONES) {
      const b = button(tone, 'tone', () => onSelect(tone));
      b.dataset.tone = tone;
      b.setAttribute('aria-pressed', 'false');
      b.prepend(face(tone));
      group.append(b);
    }
    return group;
  }

  function selectTone(group, tone) {
    for (const b of group.children) b.setAttribute('aria-pressed', String(b.dataset.tone === tone));
  }

  root.FeedbackUI = { el, button, icon, logo, face, ratings, selectTone };
})(globalThis);

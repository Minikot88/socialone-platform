(options = {}) => {
  const eps = 2;
  const height = document.documentElement.clientHeight;
  const width = document.documentElement.clientWidth;
  const issues = [];
  const observed = [];
  const seen = new Set();
  const control = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab]';
  const nav = '.store-heading,.store-nav,.market-quick-links,.customer-menu,.account-nav,.language-picker,[role=tablist],nav';
  const modal = 'dialog[open],[role=dialog],[aria-modal=true]';
  const css = new WeakMap();
  const style = (element) => {
    if (!css.has(element)) css.set(element, getComputedStyle(element));
    return css.get(element);
  };
  function label(element) {
    if (!element) return 'unknown';
    const parts = [];
    for (let node = element; node && parts.length < 3; node = node.parentElement) {
      if (node.id && /^[a-zA-Z][a-zA-Z_-]+$/.test(node.id)) {
        parts.unshift('#' + node.id);
        break;
      }
      const classes = [...node.classList].filter((value) => /^[a-z][a-z_-]+$/i.test(value)).slice(0, 2);
      const ordinal = node.parentElement ? [...node.parentElement.children].indexOf(node) + 1 : 1;
      parts.unshift(node.localName + classes.map((name) => '.' + name).join('') + ':nth-child(' + ordinal + ')');
    }
    return parts.join(' > ');
  }
  const visible = (element) => {
    const rect = element.getBoundingClientRect();
    const closedDetails = element.closest('details:not([open])');
    return rect.width > 1 && rect.height > 1 && style(element).visibility === 'visible' &&
      !element.closest('[hidden],[inert],.sr-only,.skip-link') &&
      (!closedDetails || closedDetails === element || closedDetails.querySelector(':scope > summary')?.contains(element));
  };
  const enabled = (element) => !element.matches(':disabled,[aria-disabled=true]') &&
    !element.closest('[inert],[aria-hidden=true]');
  const withinX = (rect) => rect.left >= -eps && rect.right <= width + eps;
  const withinViewport = (rect) => withinX(rect) && rect.top >= -eps && rect.bottom <= height + eps;
  const box = (rect) => [rect.left, rect.top, rect.width, rect.height].map(Math.round);
  function issue(check, element, detail, review = false) {
    const selector = label(element);
    const key = check + selector;
    if (seen.has(key)) return;
    seen.add(key);
    (review ? observed : issues).push({ check, selector, detail });
  }
  const isScroll = (value) => ['auto', 'scroll'].includes(value);
  const isClip = (value) => ['hidden', 'clip'].includes(value);
  function scrollParent(element, axis) {
    const x = axis === 'x';
    for (let node = element.parentElement; node && node !== document.body; node = node.parentElement) {
      if (isScroll(style(node)[x ? 'overflowX' : 'overflowY']) &&
          node[x ? 'scrollWidth' : 'scrollHeight'] > node[x ? 'clientWidth' : 'clientHeight'] + eps) return node;
    }
    return null;
  }
  function clipped(rect, element, ownBox = false) {
    for (let parent = ownBox ? element : element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const computed = style(parent);
      if (computed.display === 'contents') continue;
      const ancestor = parent.getBoundingClientRect();
      const left = ancestor.left + parent.clientLeft;
      const top = ancestor.top + parent.clientTop;
      if ((isClip(computed.overflowX) && (rect.left < left - eps || rect.right > left + parent.clientWidth + eps)) ||
          (isClip(computed.overflowY) && (rect.top < top - eps || rect.bottom > top + parent.clientHeight + eps))) {
        return parent;
      }
      // Ancestors beyond a scroll wrapper cannot show a rect's original offscreen position.
      if (isScroll(computed.overflowX) || isScroll(computed.overflowY)) break;
    }
    return null;
  }
  const documentWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (documentWidth > width + eps) issue('horizontal-overflow', document.body, { width, documentWidth });
  const controls = [...document.querySelectorAll(control)].filter(visible);
  const optionsInView = controls.filter(enabled);
  const landmarks = [...document.querySelectorAll(nav)].filter(visible);
  const dialogs = [...document.querySelectorAll(modal)].filter(visible);
  const root = document.querySelector('#main-content');
  for (const element of landmarks) {
    const rect = element.getBoundingClientRect();
    if (!withinX(rect) || (element.scrollWidth > element.clientWidth + eps && !isScroll(style(element).overflowX))) {
      issue('navigation-overflow', element, { box: box(rect), widths: [element.clientWidth, element.scrollWidth] });
    }
  }
  for (const element of dialogs) {
    const rect = element.getBoundingClientRect();
    if (!withinViewport(rect) || (element.scrollHeight > element.clientHeight + eps && !isScroll(style(element).overflowY))) {
      issue('modal-overflow', element, { box: box(rect), heights: [element.clientHeight, element.scrollHeight] });
    }
  }
  for (const table of document.querySelectorAll('table,[role=table],[role=grid]')) {
    if (!visible(table)) continue;
    const wrapper = scrollParent(table, 'x');
    const effective = wrapper || table;
    const rect = effective.getBoundingClientRect();
    if (!withinX(rect) || (!wrapper && table.scrollWidth > table.clientWidth + eps)) {
      issue('table-overflow', table, { box: box(rect), widths: [table.clientWidth, table.scrollWidth] });
    } else if (wrapper && wrapper.tabIndex < 0 && !wrapper.querySelector(control)) {
      issue('table-keyboard-scroll', wrapper, { excessWidth: wrapper.scrollWidth - wrapper.clientWidth });
    }
  }
  for (const img of document.images) {
    if (!visible(img) && style(img).display === 'none') continue;
    if (img.currentSrc && img.complete && !img.naturalWidth) issue('broken-image', img, { loading: img.loading || 'eager' });
  }
  const touch = options.touch || width <= 480;
  for (const element of optionsInView) {
    const rect = element.getBoundingClientRect();
    const obscurer = clipped(rect, element);
    if (obscurer) issue('hidden-action', element, { box: box(rect), clippingAncestor: label(obscurer) });
    if (!withinX(rect) && !scrollParent(element, 'x')) {
      issue('unreachable-control', element, { box: box(rect), width });
    }
    const primaryAction = element.matches('.primary, .btn-primary, [data-variant=default], button[type=submit]') ||
      Boolean(element.closest('.store-heading,.market-quick-links'));
    if (touch && primaryAction && (rect.width < 43.75 || rect.height < 43.75)) {
      issue('touch-target', element, { box: box(rect), minimum: 44 });
    }
    if (rect.top > 0 && rect.bottom < height && withinX(rect) && !scrollParent(element, 'x') && !scrollParent(element, 'y')) {
      const cover = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
      if (cover && !element.contains(cover) && !cover.contains(element) && !element.closest(modal)) {
        if (cover.closest('.store-header')) {
          if (options.focused && element === document.activeElement) issue('fixed-header-overlap', element, { cover: label(cover) });
        } else if (cover.closest('.market-quick-links,.mobile-bottom-nav')) {
          if (options.focused || options.atPageEnd) issue('bottom-navigation-overlap', element, { cover: label(cover) });
        } else if (!cover.closest(modal + ',[data-state=open][data-dismissable-layer],.language-picker,.account-nav')) {
          issue('unreachable-control', element, { cover: label(cover) });
        }
      }
    }
  }
  for (const group of landmarks.concat(dialogs)) {
    if (group.matches('.language-picker,.account-nav')) continue;
    const siblings = [...group.querySelectorAll(control)].filter((element) =>
      visible(element) && !element.closest('.language-picker,.account-nav') &&
      !element.closest('[data-state=open][role=dialog]'));
    for (const [index, first] of siblings.entries()) {
      const a = first.getBoundingClientRect();
      for (const second of siblings.slice(index + 1)) {
        if (first.contains(second) || second.contains(first)) continue;
        const b = second.getBoundingClientRect();
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 4 && y > 4 && x * y > Math.min(a.width * a.height, b.width * b.height) * .15) {
          issue('element-overlap', first, { other: label(second), size: [Math.round(x), Math.round(y)] });
        }
      }
    }
  }
  if (!options.quick) {
    for (const element of document.querySelectorAll('h1,h2,h3,h4,p,label,button,a,summary,td,th,li,span')) {
      if (!visible(element) || element.closest('[aria-hidden=true]')) continue;
      const computed = style(element);
      const intentional = computed.textOverflow === 'ellipsis' || Number.parseInt(computed.webkitLineClamp, 10) > 0;
      for (const text of element.childNodes) {
        if (text.nodeType !== Node.TEXT_NODE || !text.data.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(text);
        for (const rect of range.getClientRects()) {
          if (!rect.width || !rect.height) continue;
          const obscurer = clipped(rect, element, true);
          if (obscurer) issue('clipped-text', element, { box: box(rect), clippingAncestor: label(obscurer) }, intentional);
          else if (!withinX(rect) && !scrollParent(element, 'x')) issue('clipped-text', element, { box: box(rect), width });
        }
      }
    }
  }
  return {
    issues, observed, viewport: [innerWidth, innerHeight], documentWidth,
    counts: {
      headings: root?.querySelectorAll('h1,h2').length ?? 0,
      controls: controls.length, enabled: optionsInView.length,
      images: [...document.images].filter(visible).length,
      tables: document.querySelectorAll('table,[role=table],[role=grid]').length,
      dialogs: dialogs.length, scrollableTables: [...document.querySelectorAll('table')].filter((table) => scrollParent(table, 'x')).length,
    },
  };
}

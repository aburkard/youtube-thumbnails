const THUMBNAILS = 'img[src*="i.ytimg.com/"], img[srcset*="i.ytimg.com/"], img[data-neutral-thumbnail]';
const QUALITIES = [
  ['mq', 320],
  ['hq', 480],
  ['sd', 640],
  ['maxres', 1280]
];

let settings = { ...DEFAULTS, enabled: false };
let filterStyle;
const thumbnails = new WeakMap();

function videoId(src) {
  return src?.match(/^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\//)?.[1];
}

function linkedVideoId(img) {
  const link = img.closest('a[href]');
  if (!link) return null;

  const url = URL.parse(link.href, location.href);
  if (!url) return null;
  const { origin, pathname, searchParams } = url;
  if (origin !== location.origin) return null;
  if (pathname === '/watch') return searchParams.get('v');
  return pathname.match(/^\/(?:shorts|live)\/([\w-]{11})\/?$/)?.[1];
}

function originalVideoId(img, { src, srcset }) {
  const ids = [videoId(src), ...(srcset || '').split(/[\s,]+/).map(videoId)];
  const linked = linkedVideoId(img);
  return ids.find(id => id && (!linked || id === linked));
}

function readSources(img) {
  return { src: img.getAttribute('src'), srcset: img.getAttribute('srcset') };
}

function setSource(img, name, value) {
  if (value === null) img.removeAttribute(name);
  else if (img.getAttribute(name) !== value) img.setAttribute(name, value);
}

function restore(img, state, sources = readSources(img)) {
  delete img.dataset.neutralThumbnail;
  const url = state?.url;
  if (!url) return;

  if (sources.src === url) setSource(img, 'src', state.src);
  if (sources.srcset === url) setSource(img, 'srcset', state.srcset);
}

function updateFilter() {
  if (!filterStyle?.isConnected) {
    filterStyle = document.createElement('style');
    document.documentElement.append(filterStyle);
  }

  const filters = [];
  for (const [name, key, min, max, unit] of [
    ['grayscale', 'filterGrayscale', 0, 100, '%'],
    ['saturate', 'filterSaturation', 0, 100, '%'],
    ['contrast', 'filterContrast', 60, 120, '%'],
    ['brightness', 'filterBrightness', 55, 110, '%'],
    ['blur', 'filterBlur', 0, 2, 'px']
  ]) {
    const value = Number(settings[key]);
    const clamped = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : DEFAULTS[key];
    if (clamped !== DEFAULTS[key]) filters.push(`${name}(${clamped}${unit})`);
  }
  filterStyle.textContent = filters.length
    ? `img[data-neutral-thumbnail] { filter: ${filters.join(' ')} !important; }`
    : '';
}

function loadFrame(img, state) {
  const width = (img.clientWidth || 320) * Math.min(devicePixelRatio, 2);
  const start = QUALITIES.findIndex(([, pixels]) => pixels >= width);
  const candidates = QUALITIES.slice(0, start === -1 ? QUALITIES.length : start + 1).reverse();
  const preview = new Image();

  function next() {
    if (thumbnails.get(img) !== state || !img.isConnected) return;
    const candidate = candidates.shift();
    if (!candidate) return;

    const [quality, expectedWidth] = candidate;
    const url = `https://i.ytimg.com/vi/${state.id}/${quality}${state.frame}.jpg`;
    preview.onload = () => {
      if (thumbnails.get(img) !== state || !img.isConnected) return;
      // YouTube can return a small placeholder that still decodes as an image.
      if (preview.naturalWidth < expectedWidth) {
        next();
        return;
      }

      const { src, srcset } = readSources(img);
      if (src !== state.src || srcset !== state.srcset || originalVideoId(img, state) !== state.id) {
        processThumbnail(img);
        return;
      }

      state.url = url;
      setSource(img, 'srcset', url);
      setSource(img, 'src', url);
      img.dataset.neutralThumbnail = '';
    };
    preview.onerror = next;
    preview.src = url;
  }

  next();
}

const nearby = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting || !settings.enabled) continue;
    const img = entry.target;
    nearby.unobserve(img);
    const state = thumbnails.get(img);
    if (state && !state.started) {
      state.started = true;
      loadFrame(img, state);
    }
  }
}, { rootMargin: '300px' });

function processThumbnail(img) {
  if (!settings.enabled || !img.isConnected) return;

  const previous = thumbnails.get(img);
  const sources = readSources(img);
  const original = { ...sources };
  if (previous?.url) {
    if (sources.src === previous.url) original.src = previous.src;
    if (sources.srcset === previous.url) original.srcset = previous.srcset;
  }

  const id = img.parentElement?.localName === 'picture' ? null : originalVideoId(img, original);
  const frame = normalizeFrame(settings.frameNumber);
  if (previous && previous.id === id && previous.frame === frame &&
      previous.src === original.src && previous.srcset === original.srcset) {
    if (previous.url) {
      setSource(img, 'srcset', previous.url);
      setSource(img, 'src', previous.url);
    } else if (!previous.started) {
      nearby.observe(img);
    }
    return;
  }

  nearby.unobserve(img);
  thumbnails.delete(img);
  restore(img, previous, sources);
  if (!id) return;

  thumbnails.set(img, { ...original, id, frame });
  nearby.observe(img);
}

function scan(root) {
  if (root instanceof HTMLImageElement && root.matches(THUMBNAILS)) processThumbnail(root);
  root.querySelectorAll(THUMBNAILS).forEach(processThumbnail);
}

function forgetThumbnail(img) {
  nearby.unobserve(img);
  restore(img, thumbnails.get(img));
  thumbnails.delete(img);
}

const observer = new MutationObserver(records => {
  for (const { type, target, addedNodes, removedNodes } of records) {
    if (type === 'childList') {
      for (const node of removedNodes) {
        if (!(node instanceof Element) || node.isConnected) continue;
        if (node instanceof HTMLImageElement && node.matches(THUMBNAILS)) forgetThumbnail(node);
        node.querySelectorAll(THUMBNAILS).forEach(forgetThumbnail);
      }
      for (const node of addedNodes) {
        if (node instanceof Element) scan(node);
      }
    } else if (target instanceof HTMLImageElement) {
      processThumbnail(target);
    } else if (target instanceof HTMLAnchorElement) {
      scan(target);
    }
  }
});

function applySettings(next) {
  const { enabled, frameNumber } = settings;
  settings = next;

  if (settings.enabled) {
    if (!enabled || frameNumber !== settings.frameNumber) scan(document);
    if (!enabled) {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href', 'src', 'srcset']
      });
    }
    updateFilter();
  } else if (enabled) {
    observer.disconnect();
    nearby.disconnect();
    document.querySelectorAll(THUMBNAILS).forEach(forgetThumbnail);
    filterStyle?.remove();
  }
}

chrome.storage.local.get(DEFAULTS, saved => {
  applySettings(chrome.runtime.lastError ? DEFAULTS : saved);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    const next = { ...settings };
    for (const key of Object.keys(DEFAULTS)) {
      if (Object.hasOwn(changes, key)) next[key] = changes[key].newValue ?? DEFAULTS[key];
    }
    applySettings(next);
  });
});

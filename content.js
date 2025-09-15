// Inlined utilities from util.js (ES2020+)
const DEBUG = true;
const TAG = '[YTNThumbs]';
const log = (...args) => DEBUG && console.log(TAG, ...args);
const info = (...args) => DEBUG && console.info(TAG, ...args);
const warn = (...args) => DEBUG && console.warn(TAG, ...args);
// Parse videoId from a variety of sources
function extractVideoIdFromNode(node) {
  if (node?.src) {
    const fromSrc = node.src.match(/\/vi\/([a-zA-Z0-9_-]{6,})\//);
    if (fromSrc) return fromSrc[1];
  }

  const a = node.closest('a[href*="/watch"]');
  if (a) {
    const url = new URL(a.href, location.origin);
    const vParam = url.searchParams.get('v');
    if (vParam) return vParam;
  }

  const thumbHost = node.closest('ytd-thumbnail, ytd-playlist-thumbnail');
  const dataId = thumbHost?.getAttribute('data-video-id') || thumbHost?.dataset?.videoId;
  if (dataId) return dataId;

  const watchEl = node.closest('[href*="watch?v="]');
  if (watchEl) {
    try {
      const u = new URL(watchEl.getAttribute('href'), location.origin);
      const v = u.searchParams.get('v');
      if (v) return v;
    } catch (_) {}
  }

  return null;
}

function isYouTubeVideoThumb(img) {
  const src = img?.src || '';
  const looksLikeYTThumb = src.includes('i.ytimg.com/');
  const isAvatar = src.includes('/ytc/');
  const ok = looksLikeYTThumb && !isAvatar;
  if (DEBUG && ok) log('Candidate thumb', { src });
  return ok;
}

// Swap src/srcset to lo-res numbered frames; simplified to avoid HEAD noise.
async function swapToLoRes(img, videoId) {
  if (!videoId) return false;
  if (img.dataset.neutralized === '1') return true;

  if (img.hasAttribute('srcset')) {
    img.setAttribute('data-original-srcset', img.getAttribute('srcset') || '');
    img.removeAttribute('srcset');
  }

  if (!img.dataset.originalSrc && img.src) {
    img.dataset.originalSrc = img.src;
  }

  // Set /1.jpg directly; if it fails, browser error handling applies.
  img.src = `https://i.ytimg.com/vi/${videoId}/1.jpg`;
  img.dataset.neutralized = '1';
  info('Swapped to lo-res', { videoId, src: img.src });
  return true;
}

const SELECTORS = [
  // Common YouTube thumbnail img selectors
  'ytd-thumbnail img',
  'ytd-playlist-thumbnail img',
  'img#img.yt-img-shadow',
  'ytd-compact-video-renderer ytd-thumbnail img',
  'ytd-rich-item-renderer ytd-thumbnail img',
  'ytd-search ytd-thumbnail img',
  // Watch page sidebar / new view-model based UI
  'ytd-watch-next-secondary-results-renderer img',
  'yt-lockup-view-model img',
  'yt-thumbnail-view-model img',
  // Mobile
  'ytm-compact-video-renderer img',
  'ytm-thumbnail img'
];

function queryAllThumbImgs(root = document) {
  return SELECTORS.flatMap(sel => Array.from(root.querySelectorAll(sel)));
}

async function processImg(img) {
  const src = img?.src || '';
  if (img.dataset.neutralized === '1') {
    return;
  }

  if (!isYouTubeVideoThumb(img)) {
    if (DEBUG) log('Skip non-thumb', { src });
    return;
  }

  const videoId = extractVideoIdFromNode(img);
  if (!videoId) {
    warn('No videoId found for candidate', { src });
    return;
  }

  await swapToLoRes(img, videoId);
}

function scan() {
  const imgs = queryAllThumbImgs();
  info('Scan found candidates', imgs.length);
  imgs.forEach(processImg);
}

function onMutations(mutations) {
  for (const m of mutations) {
    if (m.type === 'childList') {
      m.addedNodes.forEach(node => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches?.('img')) processImg(node);
        queryAllThumbImgs(node).forEach(processImg);
      });
    } else if (m.type === 'attributes' && m.target instanceof HTMLImageElement) {
      // If YT re-lazy-loads a thumb, re-process
      if (m.attributeName === 'src' || m.attributeName === 'srcset' || m.attributeName === 'data-thumb') {
        processImg(m.target);
      }
    }
  }
}

function observe() {
  const mo = new MutationObserver(onMutations);
  mo.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['src', 'srcset', 'data-thumb']
  });
  info('MutationObserver attached');
}

// Handle SPA route changes on YouTube
function hookYouTubeSpa() {
  window.addEventListener('yt-navigate-finish', () => {
    setTimeout(scan, 50);
  });
  window.addEventListener('yt-page-data-updated', () => {
    setTimeout(scan, 50);
  });
}

(function init() {
  info('Content script init');
  scan();
  observe();
  hookYouTubeSpa();
  // Re-scan after idle to catch late-lazy images
  setInterval(scan, 1500);
  info('Periodic scan interval set');
})();

// Parse videoId from a variety of sources
export function extractVideoIdFromNode(node) {
  // 1) From image src like https://i.ytimg.com/vi/<ID>/<name>.jpg
  if (node?.src) {
    const fromSrc = node.src.match(/\/vi\/([a-zA-Z0-9_-]{6,})\//);
    if (fromSrc) return fromSrc[1];
  }

  // 2) From closest anchor href like /watch?v=<ID>
  const a = node.closest('a[href*="/watch"]');
  if (a) {
    const url = new URL(a.href, location.origin);
    const vParam = url.searchParams.get('v');
    if (vParam) return vParam;
  }

  // 3) From data attributes sometimes present
  const thumbHost = node.closest('ytd-thumbnail, ytd-playlist-thumbnail');
  const dataId = thumbHost?.getAttribute('data-video-id') || thumbHost?.dataset?.videoId;
  if (dataId) return dataId;

  // 4) Search up for any element with a watch URL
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

export function isYouTubeVideoThumb(img) {
  // Avoid channel avatars and misc sprites
  const src = img?.src || '';
  // Process any thumb under ytd-thumbnail or typical img nodes
  const isThumbContainer = !!img.closest('ytd-thumbnail, ytd-playlist-thumbnail, ytd-compact-video-renderer, ytd-rich-item-renderer');
  const looksLikeYTThumb = src.includes('i.ytimg.com/');
  const isAvatar = src.includes('/ytc/');
  return isThumbContainer && looksLikeYTThumb && !isAvatar;
}

// Swap src/srcset to lo-res numbered frames; returns true if swapped.
export async function swapToLoRes(img, videoId) {
  if (!videoId) return false;

  // Don’t process twice
  if (img.dataset.neutralized === '1') return true;

  // Disable srcset so the page can't override our src
  if (img.hasAttribute('srcset')) {
    img.setAttribute('data-original-srcset', img.getAttribute('srcset') || '');
    img.removeAttribute('srcset');
  }

  // Keep original for potential debug
  if (!img.dataset.originalSrc && img.src) {
    img.dataset.originalSrc = img.src;
  }

  // Try /1.jpg, fall back to /2.jpg, then /3.jpg
  const bases = [1, 2, 3].map(n => `https://i.ytimg.com/vi/${videoId}/${n}.jpg`);

  let swapped = false;
  for (const url of bases) {
    try {
      // HEAD to ensure it exists and is reachable; if blocked, fallback to setting src directly
      const ok = await headOk(url);
      if (ok) {
        img.src = url;
        img.dataset.neutralized = '1';
        swapped = true;
        break;
      }
    } catch (_) {}
  }

  // Final fallback: still set to /1.jpg
  if (!swapped) {
    img.src = bases[0];
    img.dataset.neutralized = '1';
    swapped = true;
  }

  return swapped;
}

async function headOk(url) {
  const res = await fetch(url, { method: 'HEAD', mode: 'no-cors', cache: 'force-cache' });
  // In no-cors, status may be 0; we still proceed since img tag can load it.
  return res.ok || res.type === 'opaque' || res.status === 0;
}

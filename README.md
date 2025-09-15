# YouTube Neutral Lo-Res Thumbnails

Replaces YouTube thumbnails with the tiny legacy auto frames (`/1.jpg`, `/2.jpg`, `/3.jpg`) to reduce visual noise.

## Install (Developer Mode)
1. `git clone <repo>` or put these files in a folder.
2. Go to `chrome://extensions` → toggle **Developer mode** (top right).
3. Click **Load unpacked** → select the `yt-neutral-lores` folder.
4. Navigate to YouTube and scroll—thumbnails should swap to small 120×90 frames.

## Notes
- This is intentionally simple and “always on.”
- It tries `/1.jpg` then `/2.jpg` then `/3.jpg` for each `VIDEO_ID`.
- It disables `srcset` on target images so YouTube doesn’t override replacements.
- Handles SPA navigation via `yt-navigate-finish` and lazy-loaded tiles via a `MutationObserver`.
- Skips channel avatars (`/ytc/`) and only processes likely video thumbnails.
- For sharper but still calm thumbs, consider a separate build that applies CSS grayscale instead of swapping sources.

## Known Limitations
- These frames are **low-res (120×90)**; YouTube will upscale them to fit, so they will look soft—this is by design for a “neutralizing” effect.
- Some layouts or future DOM changes may require adding selectors in `SELECTORS`.

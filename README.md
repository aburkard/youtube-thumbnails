# YouTube Neutral Thumbnails

A browser extension that swaps YouTube thumbnails for stills from the same video.

| Before | After |
| --- | --- |
| ![Sample YouTube homepage with creator thumbnails](store-assets/before.jpg) | ![The same sample homepage with video stills](store-assets/after.jpg) |

## Install

- [Chrome Web Store](https://chromewebstore.google.com/detail/neutral-thumbnails/bcoloneijollkdibmfkedbdclkamgpkc)
- [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/neutral-thumbnails/)

## Extension menu

<img src="store-assets/menu.png" alt="Neutral Thumbnails menu showing the on/off toggle, frame choices, presets, and filter sliders" width="320">

## Local development

- **Chrome or Edge** — Open `chrome://extensions` or `edge://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select this folder, or unzip the Chrome package and select the extracted folder.
- **Firefox 142+** — Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the Firefox ZIP. Temporary add-ons are removed when Firefox restarts.

Run `sh package.sh` with Node.js and `zip` installed. It builds separate Chrome and Firefox ZIPs in `dist/`.

[Privacy](PRIVACY.md)

# Neutral Thumbnails

A browser extension that swaps YouTube thumbnails for stills from the same videos. The video titles, links, and order stay the same.

| Before | After |
| --- | --- |
| ![Sample YouTube homepage with creator thumbnails](store-assets/before.jpg) | ![The same sample homepage with video stills](store-assets/after.jpg) |

Sample homepage with public videos. The after screenshot uses frame 1 with filters off.

## Try it

- **Chrome or Edge** — Open `chrome://extensions` or `edge://extensions`, turn on **Developer mode**, and choose **Load unpacked**. Select this folder, or unzip the Chrome package and select the extracted folder.
- **Firefox 142+** — Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on**, and select the Firefox ZIP. Temporary add-ons are removed when Firefox restarts.

Reload any open YouTube tabs after installing. From the toolbar you can turn replacements off, choose from three frames, or tone down the colors.

YouTube picks the available stills, so the quality and relevance vary. When YouTube has no usable still, the original thumbnail stays in place.

## Package

Run `sh package.sh` with Node.js and `zip` installed. It builds separate Chrome and Firefox ZIPs in `dist/`.

[Privacy](PRIVACY.md) · [Store submission](STORE_LISTING.md)

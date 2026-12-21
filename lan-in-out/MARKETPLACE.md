# LanInOut — Marketplace submission package

Everything needed to submit **LanInOut** to
[Elgato Marketplace](https://marketplace.elgato.com/stream-deck/plugins) via
[Maker Console](https://maker.elgato.com).

## Listing

**Product name:** LanInOut

**Short summary:** Incoming and outgoing LAN & Wi-Fi traffic on your Stream Deck key.

**Full description (English, for Maker Console):**

LanInOut shows live incoming and outgoing traffic of your wired LAN (Ethernet) adapter on an Elgato Stream Deck key, and automatically switches to Wi-Fi traffic when LAN speed drops below the configurable threshold (10 KB/s by default); the first line changes from LAN to WiFi. Four independently styled lines: LAN/WiFi label, incoming speed with a down arrow or In label, outgoing speed with an up arrow or Out label, and the speed unit (KB/s or MB/s, or your own text). Customize text, font, size, color and vertical position (0–144 px) for every line, add your own key background image (PNG, JPEG, WEBP, BMP, GIF or SVG), choose an update interval from 1 to 100 seconds, and switch the settings interface between English and Russian. Traffic is measured from Windows network adapter byte counters and includes all traffic of the adapter, including local network traffic. Requires Windows 10 or later and Stream Deck 7.1 or later. No administrator rights, agents or third-party drivers are required.

**Tags / keywords:** Stream Deck, Windows, network, internet traffic, LAN, Ethernet,
Wi-Fi, WiFi, speed, monitor, bandwidth, KB/s, MB/s, plugin, utility, productivity.

**Additional links (Maker Console → Additional Links):**

- Source code & documentation: https://github.com/xrusskz/streamdeck-plugins/tree/main/lan-in-out
- Support / bug reports: https://github.com/xrusskz/streamdeck-plugins/issues
- Author profile: https://github.com/xrusskz

**Pricing:** Free (recommended) or as decided by the Maker.

**Release notes (version 1.0.0.0):**

- Initial release.
- Shows incoming and outgoing traffic of the wired LAN (Ethernet) adapter.
- Automatic fallback to Wi-Fi traffic when LAN speed is below the threshold
  (default 10 KB/s, adjustable in settings).
- Four configurable lines: LAN/WiFi label, incoming speed (down arrow or In label),
  outgoing speed (up arrow or Out label), speed unit (KB/s or MB/s) or custom text.
- Per-line text, font, size, color and vertical position (0–144 px) with ▲/▼ buttons.
- Key background images: PNG, JPEG, WEBP, BMP, GIF, SVG (file picker or drag & drop).
- Update interval 1–100 seconds; English and Russian settings interface; collapsible help.

## Files to upload

| Maker Console field | File | Format / size |
|---|---|---|
| Product file | `dist/com.bubuka.laninout.streamDeckPlugin` | Stream Deck plugin package |
| App icon (Product icon) | `images/icon-288.png` | PNG, 288 × 288 |
| Thumbnail | `images/thumbnail.png` (identical to `gallery-1.png`) | PNG, 1920 × 960 |
| Gallery item 1 | `images/gallery-1.png` | PNG, 1920 × 960 |
| Gallery item 2 | `images/gallery-2.png` | PNG, 1920 × 960 |
| Gallery item 3 | `images/gallery-3.png` | PNG, 1920 × 960 |

Gallery images contain English text only, accurately show the plugin's keys and
property inspector, and use high-resolution rendered keys from the real SVG renderer.

## Requirements

- Windows 10 or later (Windows 11 supported).
- Stream Deck 7.1 or later.
- Node.js 24 — bundled with Stream Deck, no separate installation is required.
- Windows PowerShell 5.1 (`powershell.exe`, included with Windows) is used in the
  background to read network adapter byte counters. No administrator rights,
  scheduled tasks, drivers or third-party tools are needed.

## Manifest compliance

- Plugin UUID: `com.bubuka.laninout` (includes author and plugin name).
- Action UUID: `com.bubuka.laninout.traffic` (prefixed with the plugin UUID).
- `SDKVersion`: `3`; `Nodejs.Version`: `24`; `Software.MinimumVersion`: `7.1`.
- `OS`: Windows, minimum version `10`.
- `Author`: `Bubuka`; `URL`: plugin page in the GitHub repository;
  `SupportURL`: GitHub Issues.
- `Category`: `LanInOut` (matches plugin name); action name `LanInOut` is short
  and descriptive; tooltip provided.
- Plugin icon: `imgs/plugin/marketplace.png` / `marketplace@2x.png` — PNG,
  256 × 256 / 512 × 512.
- Category icon: `imgs/plugin/category-icon.png` / `category-icon@2x.png` — PNG,
  28 × 28 / 56 × 56, monochrome white `#FFFFFF` on transparent background.
- Action list icon: `imgs/actions/traffic/icon.png` / `icon@2x.png` — PNG,
  20 × 20 / 40 × 40, monochrome white `#FFFFFF` on transparent background.
- Key state image: `imgs/actions/traffic/key.png` / `key@2x.png` — PNG,
  72 × 72 / 144 × 144; dynamic keys are rendered as SVG and updated once per
  second by default (well below the limit of 10 programmatic updates per second).
- `streamdeck validate` passes with no errors (only the usual URL check warning
  before the repository page is published; it disappears after pushing to GitHub).

## Product guidelines compliance

- **Property inspector:** checkboxes for boolean options, selects for single-select
  options, numeric inputs with ▲/▼ steppers and range clamping (validation feedback),
  automatic saving on every change (no Save button), setup help with hints under each
  section and a collapsible Help block.
- **No data collection:** the plugin reads local network adapter counters only; it
  makes no network requests, stores no analytics and sends no personal data anywhere.
- **No external paywalls, accounts or subscriptions.**
- **No administrator rights** and no elevated background services.
- **AI usage declaration (required by Marketplace guidelines):** AI tools were used
  to assist with source code, documentation and image generation/editing. All code,
  text and images were reviewed and verified by the author; the plugin functionality
  and screenshots reflect the actual product. Please include this declaration in the
  submission notes:

  > AI tools were used to assist with coding, documentation and asset generation for
  > this product. All features, text, icons and gallery images were reviewed and
  > validated by the author.

## Submission steps

1. Run `npm run deploy` (or `npm run build` + pack) to produce the final
   `dist/com.bubuka.laninout.streamDeckPlugin`. The file in `dist/` is built by
   `streamdeck pack` and is the file to upload.
2. Open [Maker Console](https://maker.elgato.com) → **Create product** → product
   type **Stream Deck plugin**.
3. Upload the product file, enter the name **LanInOut** and the description above,
   choose Free pricing, add tags and additional links.
4. Upload media: app icon `images/icon-288.png`, thumbnail
   `images/thumbnail.png`, gallery items `images/gallery-1.png` … `gallery-3.png`.
5. Paste the release notes and the AI usage declaration into the submission notes.
6. Submit for review.

After the product is published, do **not** change the plugin or action UUIDs — they
identify the product for updates. DRM is applied by Maker Console when the product
is added to Marketplace; do not add DRM to the package manually.

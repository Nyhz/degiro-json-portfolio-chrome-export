# Degiro JSON Exporter

A Chrome extension that adds an "Export Portfolio JSON" button to DEGIRO Portfolio pages, allowing you to download a JSON snapshot of your positions. This extension operates DOM-only with no network access.

## Features

- Injects a button (with download icon) on DEGIRO Portfolio pages only
- Parses portfolio positions from the DOM
- Downloads a JSON file with position data in a standardized format
- Includes currency extraction
- No external network requests or data transmission

## Installation

1. Save the extension files (`manifest.json`, `content_script.js`, `README.md`) into a folder (e.g., `degiro-json-exporter/`).
2. Open Google Chrome and go to `chrome://extensions/`.
3. Enable **Developer mode** (toggle in the top-right corner).
4. Click **Load unpacked** and select the folder containing the extension files.
5. The extension should now be loaded and active.

## Usage

1. Navigate to your DEGIRO Portfolio page (e.g., `https://trader.degiro.nl/trader/#/portfolio/assets`).
2. Look for the "Export Portfolio JSON" button with a download icon, which appears near the Portfolio header or as a floating button.
3. Click the button to download a JSON file named like `degiro-portfolio_DD-MM-YYYY.json`.
4. The JSON file contains an array of objects with the following keys (all as strings):
   - `name`: Instrument name
   - `symbol`: Ticker symbol
   - `quantity`: Number of shares/units
   - `price`: Current price per unit
   - `totalValue`: Total market value
   - `bep`: Break-even price (if available)
   - `currency`: Currency symbol (e.g., "$", "€")

## Notes

- Selectors are heuristics and may need adjustment if DEGIRO's UI changes.
- All values are exported as strings in a locale-neutral format (`.` as decimal separator).
- The extension requires no permissions beyond content script injection on DEGIRO domains.
- The button only appears on portfolio-related pages and disappears on other pages.

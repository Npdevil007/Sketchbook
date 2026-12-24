# Sketchbook

A standalone drawing app for touch, mouse and stylus. No account, build step or external dependencies are required.

## Open or install

Extract the ZIP and open index.html in a browser for basic drawing. Keep all the files together.

For installation and offline caching, run the following from this folder on your computer.

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://localhost:8000/ on that computer. Use Install when available or your browser's app installation menu. For a phone, serve these files at an HTTPS address accessible from the phone. In Safari, use Share → Add to Home Screen. The initial visit requires a connection to the server.

## Draw

New creates a portrait page on a tall screen or a landscape page on a wide screen. Rename the page in the top bar. Use the pen, eraser, line, rectangle, ellipse or text tool. Tap the canvas to place text. Adjust color and size before drawing. Undo and redo also work with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Clear all can be undone. Gallery deletion is permanent.

## Storage

Drawings and edit history stay in IndexedDB in this browser profile at this address. They are not uploaded to GitHub or synced across devices. Clearing site data can remove the gallery. Local file storage varies by browser. Save PNG exports a flattened image for backup.

## Project files

- index.html and style.css provide the responsive workspace.
- tools.js defines icons and colors.
- drawing.js handles input, rendering, history and export.
- library.js manages pages, local storage and installation.
- app.webmanifest, icons and sw.js enable installation and offline use.

When updating cached assets, change the cache version in sw.js.

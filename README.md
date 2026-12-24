# Sketchbook

Sketchbook is an offline drawing app for Android and the web. Sketch freehand, add text and 18 shapes, and export your work as PNG. Your drawings and edit history save automatically to a local gallery.

Use a finger, stylus or mouse. Choose **Light** or **Dark** to draw, or switch to **Reading** for a warm, read-only view.

## Choose a workspace

After launch, open **Sketch / Roughbook** for drawings and PNG export, or **Notes** for plain text. Tap **Home** to switch. Notes save locally as you type. Use **+ New** to start another note and the dropdown to reopen one. **Save PDF** opens the Android file picker. In a browser, choose Save as PDF in the print dialog. Export notes before clearing app or site data.

## Install on Android

[Download latest Sketchbook APK](https://github.com/Npdevil007/Sketchbook/raw/refs/heads/main/downloads/Sketchbook.apk). Open the downloaded APK and tap Install. Android may ask you to allow installation from that browser or file manager. You can turn that permission off again afterward.

Requires Android 8 or later with an up-to-date Android System WebView. The app bundles the editor locally and requests no internet or storage permissions. Save PNG opens the Android document picker. App drawings are stored separately from browser drawings. Export your images before uninstalling or clearing app data.

## Run the web app

Choose **Code → Download ZIP** on GitHub. Extract the ZIP and open index.html in a browser for basic drawing. Keep all the files together.

For installation and offline caching, run the following from this folder on your computer.

    python3 -m http.server 8000 --bind 127.0.0.1

Open http://localhost:8000/ on that computer. Use Install when available or your browser's app installation menu. For a phone, serve these files at an HTTPS address accessible from the phone. In Safari, use Share → Add to Home Screen. The initial visit requires a connection to the server.

## Draw

New creates a portrait page on a tall screen or a landscape page on a wide screen. Rename the page in the top bar. Use the pen, eraser, line, rectangle, ellipse or text tool. Tap the canvas to place text. Adjust color and size before drawing. Undo and redo also work with Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Clear all can be undone. Gallery deletion is permanent.

## Storage

Drawings and edit history stay in IndexedDB in this browser profile at this address. They are not uploaded to GitHub or synced across devices. Clearing site data can remove the gallery. Local file storage varies by browser. Save PNG exports a flattened image for backup.

## Project files

- index.html and style.css provide the responsive workspace.
- `tools.js` defines icons and colors. `shapes.js` defines the shape picker and outlines.
- drawing.js handles input, rendering, history and export.
- library.js manages pages, local storage and installation.
- app.webmanifest, icons and sw.js enable installation and offline use.

When updating cached assets, change the cache version in sw.js.

### Android builds

Run `android/build.sh` from Linux with Java 17+, zip, Android SDK platform 35 and Build Tools 35. Set ANDROID_JAR to the platform android.jar, BUILD_TOOLS to the build tools directory, KEYSTORE to your private single-key signing store and KS_PASS to its password. Optionally set ECJ to an Eclipse compiler jar instead of using javac. Keep signing credentials outside Git. To ship an update, increment both versionName and versionCode in android/AndroidManifest.xml and use the original signing key. Check the APK with `sha256sum -c downloads/Sketchbook.apk.sha256`.

## Versions

Each edit gets a new patch version, Android version code, archived APK and matching Git tag. The build script refuses to overwrite archived installers. Sketchbook.apk points to the latest build.

- [V1.0.6](downloads/Sketchbook-V1.0.6.apk) adds a minimalist home screen with a NOOBNOT signature, illustrated icons and a font menu at the bottom of Notes. Select Sans, Serif, Monospace or Kalam. Each note remembers its font and uses it for PDF export.
- [V1.0.5](downloads/Sketchbook-V1.0.5.apk) adds the Sketch / Roughbook and Notes home screen, local text notes and PDF export.
- [V1.0.4](downloads/Sketchbook-V1.0.4.apk) introduces a green launch screen with a bouncing Sketchbook logo and fading waves. The animation respects reduced motion settings.
- [V1.0.3](downloads/Sketchbook-V1.0.3.apk) adds object selection, transforms and layers.
- [V1.0.2](downloads/Sketchbook-V1.0.2.apk) adds Light, Dark and Reading in the header. Reading hides the tools and locks drawing on warm paper. Choose Light or Dark to edit. Display filters affect previews only. PNGs use the original colors and white background.
- [V1.0.1](downloads/Sketchbook-V1.0.1.apk) adds 18 shapes. Open Shapes, choose outline or solid fill, pick a shape and drag diagonally. Circles and squares use the shorter side of the drag.
- [V1.0.0](downloads/Sketchbook-V1.0.0.apk) is the original Android 1.0 release.

## Edit objects and layers

Choose **Select** and tap a shape, or open **Layers** and tap its name. Drag the selection to move it, a square corner to resize, or the gold handle to rotate. Turn **Lock ratio** off for free resizing. Use **Rotate 90°** for a quarter turn. For a shape, choose a color and stroke size, then tap **Apply color & size**. **Fill** switches the shape between outline and solid.

Each shape, line, text entry, pen stroke and eraser mark has its own layer. Eraser marks are white strokes and stay in place when you move the objects below them. The top row paints last. Use the arrows to reorder layers or **Hide** to temporarily remove one from view and exports.

Check at least two visible layers and tap **Merge selected**. The merged layer takes the highest selected position and transforms as a single object. Use **Undo** to reverse the merge. Selection frames and handles are excluded from PNGs.

## Fonts

[Kalam](https://github.com/google/fonts/tree/main/ofl/kalam) is bundled for offline use under the [SIL Open Font License](fonts/Kalam-OFL.txt). The remaining choices use system fonts.

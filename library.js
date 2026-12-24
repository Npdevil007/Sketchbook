let db, current, installPrompt;
const drawings = new Map();
function fit() {
  if(sketchScreen.hidden) return;
  const scale = Math.min(
    stage.clientWidth / board.width,
    stage.clientHeight / board.height,
  );
  board.style.width = board.width * scale + "px";
  board.style.height = board.height * scale + "px";
  handles.width = board.width;
  handles.height = board.height;
  handles.style.cssText = board.style.cssText;
  updateHandles();
  dims.textContent = board.width + " × " + board.height + " px";
}
new ResizeObserver(fit).observe(stage);
function persist() {
  if (!current) return;
  const thumb = document.createElement("canvas");
  thumb.width = 220;
  thumb.height = Math.round((220 * board.height) / board.width);
  thumb.getContext("2d").drawImage(board, 0, 0, thumb.width, thumb.height);
  const record = {
    id: current,
    title: titleField.value,
    actions: past.slice(),
    redo: future.slice(),
    width: board.width,
    height: board.height,
    preview: thumb.toDataURL(),
    modified: Date.now(),
  };
  drawings.set(current, record);
  if (!db) return;
  sync.textContent = "Saving…";
  try {
    const tx = db.transaction("pages", "readwrite");
    tx.objectStore("pages").put(record);
    tx.oncomplete = () => {
      if (drawings.get(current) === record) sync.textContent = "Saved locally";
    };
    tx.onabort = storageError;
  } catch {
    storageError();
  }
}
function storageError() {
  sync.textContent = "Save unavailable · export PNG";
}
function loadPage(page) {
  selectedId = null;
  current = page.id;
  titleField.value = page.title;
  board.width = page.width;
  board.height = page.height;
  past.length = future.length = 0;
  for (const a of page.actions) past.push(a);
  for (const a of page.redo) future.push(a);
  library.close();
  fit();
  refresh();
  persist();
}
function newPage() {
  if (stroke) return;
  const tall = innerHeight > innerWidth;
  loadPage({
    id: Date.now() + "-" + Math.random(),
    title: "Untitled " + (drawings.size + 1),
    width: tall ? 900 : 1600,
    height: tall ? 1600 : 900,
    actions: [],
    redo: [],
  });
}
fresh.onclick = create.onclick = newPage;
titleField.oninput = persist;
closeGallery.onclick = () => library.close();
function showGallery() {
  if (stroke) return;
  cards.replaceChildren();
  for (const page of Array.from(drawings.values()).sort(
    (a, b) => b.modified - a.modified,
  )) {
    const card = document.createElement("article"),
      openBtn = document.createElement("button"),
      img = document.createElement("img"),
      removeBtn = document.createElement("button");
    img.src = page.preview;
    img.alt = "";
    openBtn.append(img, page.title || "Untitled");
    openBtn.onclick = () => loadPage(page);
    removeBtn.textContent = "Delete";
    removeBtn.onclick = () => {
      if (!confirm("Permanently delete this drawing?")) return;
      if (db)
        db.transaction("pages", "readwrite")
          .objectStore("pages")
          .delete(page.id);
      drawings.delete(page.id);
      if (page.id === current) {
        if (drawings.size) loadPage(drawings.values().next().value);
        else newPage();
      }
      showGallery();
    };
    card.append(openBtn, removeBtn);
    cards.append(card);
  }
  if (!library.open) library.showModal();
}
gallery.onclick = showGallery;
select("pen");
ink.oninput();
function start(rows) {
  for (const row of rows) drawings.set(row.id, row);
  if (rows.length) loadPage(rows.sort((a, b) => b.modified - a.modified)[0]);
  else newPage();
  fresh.disabled = gallery.disabled = titleField.disabled = false;
  const splash = document.getElementById("launch");
  const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1500;
  setTimeout(() => {
    splash.classList.add("ready");
    setTimeout(() => splash.remove(), 300);
  }, Math.max(0, duration - performance.now()));
}
fresh.disabled = gallery.disabled = titleField.disabled = true;
function fallback() {
  db = null;
  storageError();
  start([]);
}
try {
  const request = indexedDB.open("SketchbookStudio", 1);
  request.onupgradeneeded = () =>
    request.result.createObjectStore("pages", { keyPath: "id" });
  request.onsuccess = () => {
    db = request.result;
    const read = db.transaction("pages").objectStore("pages").getAll();
    read.onsuccess = () => start(read.result);
    read.onerror = fallback;
  };
  request.onerror = fallback;
} catch {
  fallback();
}
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  install.hidden = false;
});
install.onclick = async () => {
  await installPrompt.prompt();
  install.hidden = true;
};
if (
  !window.SketchAndroid &&
  "serviceWorker" in navigator &&
  location.protocol !== "file:"
)
  navigator.serviceWorker.register("./sw.js");

// Display filters never change the stored drawing or exported pixels.
function setAppearance(value) {
  const theme = ["light", "dark", "reading"].includes(value) ? value : "light";
  document.documentElement.dataset.theme = theme;
  appearance.value = theme;
  document.querySelector('meta[name="theme-color"]').content = {
    light: "#163f39",
    dark: "#0d1719",
    reading: "#52402c",
  }[theme];
  titleField.readOnly = theme === "reading";
  fresh.hidden = create.hidden = theme === "reading";
  try {
    localStorage.setItem("sketchbook-theme", theme);
  } catch {}
}
appearance.onchange = () => setAppearance(appearance.value);
let initialTheme = "light";
try {
  initialTheme = localStorage.getItem("sketchbook-theme");
} catch {}
setAppearance(initialTheme);

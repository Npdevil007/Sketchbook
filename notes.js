// Notes use their own local records, independent of the sketch history.
const notePrefix = "sketchbook.note.";
const notes = new Map();
let activeNote;
function showScreen(screen) {
  for (const pane of [homeScreen, sketchScreen, noteScreen])
    pane.hidden = pane !== screen;
  if (screen === sketchScreen) fit();
  if (screen === noteScreen) {
    if (!activeNote) loadNotes();
    noteTheme.value = appearance.value;
    updateNoteMode();
  }
}
function goHome() {
  const modal = document.querySelector("dialog[open]");
  if (modal) {
    modal.close();
    return true;
  }
  if (!homeScreen.hidden) return false;
  showScreen(homeScreen);
  return true;
}
for (const button of document.querySelectorAll(".returnHome"))
  button.onclick = goHome;
goNotes.onclick = () => showScreen(noteScreen);
goSketch.onclick = () => showScreen(sketchScreen);
function updateNoteMode() {
  const reading = noteTheme.value === "reading";
  noteFont.disabled = reading;
  noteBody.readOnly = noteName.readOnly = reading;
  newNote.hidden = deleteNote.hidden = reading;
}
noteTheme.onchange = () => {
  setAppearance(noteTheme.value);
  updateNoteMode();
};
function loadNotes() {
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(notePrefix)) continue;
      const record = JSON.parse(localStorage.getItem(key));
      notes.set(key, record);
    }
  } catch {
    noteStatus.textContent = "Storage unavailable";
  }
  const recent = Array.from(notes.keys()).sort(
    (a, b) => notes.get(b).time - notes.get(a).time,
  );
  if (recent.length) openNote(recent[0]);
  else addNote();
}
function addNote() {
  const key = notePrefix + Date.now() + "-" + Math.random();
  notes.set(key, { title: "", body: "", time: Date.now() });
  openNote(key);
  noteName.focus();
}
function displayTitle(note) {
  return (
    note.title.trim() ||
    note.body.trim().split("\n")[0].slice(0, 48) ||
    "Untitled note"
  );
}
function openNote(key) {
  activeNote = key;
  const note = notes.get(key);
  noteName.value = note.title;
  noteBody.value = note.body;
  noteFont.value = note.font || "sans-serif";
  if (!noteFont.value) noteFont.selectedIndex = 0;
  applyFont();
  noteBody.scrollTop = 0;
  noteList.replaceChildren();
  for (const [id, item] of notes)
    noteList.add(new Option(displayTitle(item), id));
  noteList.value = key;
  noteStatus.textContent = note.saved ? "Saved locally" : "New note";
  countWords();
}
function countWords() {
  const count = (noteBody.value.match(/\S+/g) || []).length;
  wordCount.textContent = count + (count === 1 ? " word" : " words");
}
function saveNote() {
  const note = notes.get(activeNote);
  note.title = noteName.value;
  note.body = noteBody.value;
  note.font = noteFont.value;
  note.time = Date.now();
  noteList.selectedOptions[0].textContent = displayTitle(note);
  countWords();
  try {
    note.saved = true;
    localStorage.setItem(activeNote, JSON.stringify(note));
    noteStatus.textContent = "Saved locally";
  } catch {
    note.saved = false;
    noteStatus.textContent = "Not saved · Export PDF";
  }
}
noteName.oninput = noteBody.oninput = saveNote;
noteList.onchange = () => openNote(noteList.value);
newNote.onclick = addNote;
deleteNote.onclick = () => {
  if (!confirm("Delete this note permanently?")) return;
  try {
    localStorage.removeItem(activeNote);
  } catch {
    noteStatus.textContent = "Unable to delete";
    return;
  }
  notes.delete(activeNote);
  if (notes.size) openNote(notes.keys().next().value);
  else addNote();
};
pdfSave.onclick = () => {
  const title = noteName.value.trim() || "Untitled note";
  if (window.SketchAndroid) {
    window.SketchAndroid.savePdf(title, noteBody.value, noteFont.value);
    return;
  }
  printPage.firstElementChild.textContent = title;
  printPage.lastElementChild.textContent = noteBody.value;
  const previous = document.title;
  document.title = title;
  window.print();
  document.title = previous;
};

function applyFont() {
  document.documentElement.style.setProperty("--note-font", noteFont.value);
}
noteFont.onchange = () => {
  applyFont();
  saveNote();
};

const ctx = board.getContext("2d"),
  past = [],
  future = [],
  sizes = { pen: 5, line: 5, box: 5, oval: 5, erase: 42, text: 40 };
let mode, stroke, anchor;
function select(tool) {
  mode = tool;
  if (tool !== "select") selectedId = null;
  editBar.hidden = tool !== "select";
  updateHandles();
  if (picker.open) picker.close();
  shapeButton.setAttribute("aria-pressed", Boolean(shapes[mode]));
  shapeButton.textContent = (shapes[mode]?.[0] || "Shapes") + " ▾";
  sizes[mode] ??= 5;
  document
    .querySelectorAll("[data-mode]")
    .forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
  widthSlider.min = mode === "text" ? 10 : 1;
  widthSlider.value = sizes[mode];
  readout.value = sizes[mode] + " px";
  board.style.cursor = mode === "text" ? "text" : "crosshair";
  hint.textContent =
    {
      select: "Drag to move • Corners resize • Round handle rotates",
      line: "Drag to draw a line.",
      box: "Drag to draw a rectangle.",
      oval: "Drag to draw an ellipse.",
      pen: "Draw with your finger, mouse or stylus.",
      erase: "Drag over marks or text to erase them.",
      text: "Tap the page where you want your text to start.",
    }[mode] ??
    "Drag diagonally to draw " +
      shapes[mode][0].toLowerCase() +
      (solid.checked ? " with solid fill." : ".");
}
document
  .querySelectorAll("[data-mode]")
  .forEach((b) => (b.onclick = () => select(b.dataset.mode)));
widthSlider.oninput = () => {
  sizes[mode] = +widthSlider.value;
  readout.value = widthSlider.value + " px";
};
function paint(a) {
  ctx.fillStyle = ctx.strokeStyle = a.color;
  if (a.mode === "clear") {
    ctx.fillRect(0, 0, board.width, board.height);
    return;
  }
  const [x, y] = a.points[0];
  if (a.mode === "text") {
    ctx.font = a.size + "px system-ui";
    ctx.textBaseline = "top";
    const lines = a.text.split("\n"),
      h = a.size * 1.3;
    const width = lines.reduce(
      (w, l) => Math.max(w, ctx.measureText(l).width),
      0,
    );
    const left = Math.max(0, Math.min(x, board.width - 4 - width));
    const top = Math.max(0, Math.min(y, board.height - 4 - lines.length * h));
    lines.forEach((l, i) =>
      ctx.fillText(l, left, top + i * h, board.width - 4),
    );
    return;
  }
  ctx.lineWidth = a.size;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.beginPath();
  if (shapes[a.mode]) return drawShape(a);
  if (a.mode === "line") {
    ctx.moveTo(x, y);
    ctx.lineTo(...a.points.at(-1));
    ctx.stroke();
    return;
  }
  ctx.moveTo(x, y);
  if (a.points.length === 1) {
    ctx.beginPath();
    ctx.arc(x, y, a.size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  } else for (const point of a.points) ctx.lineTo(...point);
  ctx.stroke();
}
function refresh() {
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, board.width, board.height);
  rebuildLayers();
  undo.disabled = !past.length;
  redo.disabled = !future.length;
  wipe.disabled = !past.length || past.at(-1).mode === "clear";
}
function commit(a) {
  past.push(a);
  future.length = 0;
  refresh();
  persist();
}
undo.onclick = () => {
  if (!stroke && past.length) {
    future.push(past.pop());
    refresh();
    persist();
  }
};
redo.onclick = () => {
  if (!stroke && future.length) {
    past.push(future.pop());
    refresh();
    persist();
  }
};
wipe.onclick = () => {
  if (!stroke) commit({ mode: "clear", color: "white" });
};
document.onkeydown = (e) => {
  if (sketchScreen.hidden || appearance.value === "reading") return;
  if (
    layerPanel.open ||
    picker.open ||
    library.open ||
    e.target === titleField ||
    editor.open ||
    !(e.ctrlKey || e.metaKey)
  )
    return;
  const k = e.key.toLowerCase();
  if (k === "z" || k === "y") {
    e.preventDefault();
    (k === "y" || e.shiftKey ? redo : undo).click();
  }
};
function point(e) {
  const r = board.getBoundingClientRect();
  return [
    ((e.clientX - r.left) * board.width) / r.width,
    ((e.clientY - r.top) * board.height) / r.height,
  ];
}
board.onpointerdown = (e) => {
  if (appearance.value === "reading" || !current || stroke || e.button !== 0)
    return;
  if (mode === "select") return beginTransform(e);
  const a = {
    mode,
    size: sizes[mode],
    solid: solid.checked,
    color: mode === "erase" ? "white" : ink.value,
    points: [point(e)],
  };
  if (mode === "text") {
    anchor = a;
    words.value = "";
    words.maxLength = 1000;
    words.rows = 3;
    editor.showModal();
    words.focus();
    return;
  }
  stroke = a;
  stroke.id = e.pointerId;
  board.setPointerCapture(e.pointerId);
  paint(a);
};
board.onpointermove = (e) => {
  if (stroke?.id !== e.pointerId) return;
  if (stroke.edit) return previewTransform(e);
  const p = point(e);
  if (stroke.mode === "line" || shapes[stroke.mode]) {
    stroke.points[1] = p;
    refresh();
    paint(stroke);
    return;
  }
  paint({ ...stroke, points: [stroke.points.at(-1), p] });
  stroke.points.push(p);
};
board.onlostpointercapture = (e) => {
  if (stroke?.edit && stroke.id === e.pointerId) return finishTransform();
  if (stroke?.id !== e.pointerId) return;
  if (
    shapes[stroke.mode] &&
    (stroke.points.length < 2 ||
      stroke.points[0].some((n, i) => n === stroke.points[1][i]))
  ) {
    stroke = null;
    refresh();
    return;
  }
  commit(stroke);
  stroke = null;
};
cancelText.onclick = () => editor.close();
entry.onsubmit = (e) => {
  e.preventDefault();
  if (!words.value.trim()) return words.focus();
  if (words.value.split("\n").length * anchor.size * 1.3 > board.height - 4) {
    words.setCustomValidity("Use fewer lines or choose a smaller text size.");
    words.reportValidity();
    return;
  }
  commit({ ...anchor, text: words.value });
  editor.close();
};
words.oninput = () => words.setCustomValidity("");
editor.onclose = () => words.setCustomValidity("");
save.onclick = () => {
  const a = document.createElement("a");
  a.download = (titleField.value.trim() || "sketch") + ".png";
  a.href = board.toDataURL();
  if (window.SketchAndroid)
    return window.SketchAndroid.save(a.download, a.href.split(",")[1]);
  a.click();
};

// Action indices are stable IDs within each page's undo history.
let items = [],
  selectedId = null;
const guide = handles.getContext("2d");
const chosen = () =>
  items.find((item) => item.id === selectedId && !item.hidden);
const unit = () =>
  board.width / (board.getBoundingClientRect().width || board.width);
const rotateVector = (x, y, t) => [
  x * Math.cos(t) - y * Math.sin(t),
  x * Math.sin(t) + y * Math.cos(t),
];
function bounds(a) {
  let x = Infinity,
    y = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const [u, v] of a.points) {
    x = Math.min(x, u);
    y = Math.min(y, v);
    r = Math.max(r, u);
    b = Math.max(b, v);
  }
  if (a.mode === "circle" || a.mode === "square") {
    const [u, v] = a.points[0],
      side = Math.min(r - x, b - y);
    x = u === x ? u : u - side;
    y = v === y ? v : v - side;
    r = x + side;
    b = y + side;
  }
  if (a.mode === "text") {
    ctx.font = a.size + "px system-ui";
    const lines = a.text.split("\n"),
      w = Math.min(
        board.width - 4,
        Math.max(...lines.map((l) => ctx.measureText(l).width)),
      ),
      h = lines.length * a.size * 1.3;
    x = Math.min(x, board.width - 4 - w);
    y = Math.min(y, board.height - 4 - h);
    r = x + w;
    b = y + h;
  }
  return {
    x: (x + r) / 2,
    y: (y + b) / 2,
    w: Math.max(1, r - x),
    h: Math.max(1, b - y),
    angle: 0,
  };
}
function corners(f) {
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([sx, sy]) => {
    const [dx, dy] = rotateVector((sx * f.w) / 2, (sy * f.h) / 2, f.angle);
    return [f.x + dx, f.y + dy];
  });
}
function rebuildLayers() {
  items = [];
  past.forEach((a, id) => {
    if (a.mode === "clear") {
      items = [];
      return;
    }
    if (a.mode !== "layer") {
      const base = bounds(a);
      items.push({ id, base, frame: base, a });
      return;
    }
    if (a.merge) {
      const children = items.filter((i) => a.merge.includes(i.id));
      const highest = children.at(-1);
      const base = bounds({
        points: children.flatMap((i) => corners(i.frame)),
      });
      items = items
        .map((i) => (i === highest ? { id, base, frame: base, children } : i))
        .filter((i) => !a.merge.includes(i.id));
      return;
    }
    const index = items.findIndex((i) => i.id === a.target);
    if (index < 0) return;
    const item = items[index];
    if (a.remove) items.splice(index, 1);
    if (a.step) {
      items.splice(index, 1);
      items.splice(index + a.step, 0, item);
    }
    if (a.frame) item.frame = a.frame;
    if (a.style) item.a = { ...item.a, ...a.style };
    if (a.hidden !== undefined) item.hidden = a.hidden;
  });
  renderLayers();
}
function paintItem(item) {
  if (item.hidden) return;
  const f = item.frame,
    b = item.base;
  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.rotate(f.angle);
  ctx.scale(f.w / b.w, f.h / b.h);
  ctx.translate(-b.x, -b.y);
  if (item.children) item.children.forEach(paintItem);
  else paint(item.a);
  ctx.restore();
}
function renderLayers() {
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, board.width, board.height);
  items.forEach(paintItem);
  updateHandles();
}
function localPoint(f, [x, y]) {
  return rotateVector(x - f.x, y - f.y, -f.angle);
}
function knobs(f) {
  const result = corners(f),
    gap = 34 * unit();
  for (const [x, y] of [
    [0, -f.h / 2 - gap],
    [0, f.h / 2 + gap],
    [f.w / 2 + gap, 0],
    [-f.w / 2 - gap, 0],
  ]) {
    const [dx, dy] = rotateVector(x, y, f.angle),
      u = f.x + dx,
      v = f.y + dy;
    if (
      u > gap / 3 &&
      u < board.width - gap / 3 &&
      v > gap / 3 &&
      v < board.height - gap / 3
    ) {
      result.push([u, v]);
      break;
    }
  }
  return result;
}
function updateHandles() {
  guide.clearRect(0, 0, handles.width, handles.height);
  const item = chosen();
  for (const b of editBar.querySelectorAll("button")) b.disabled = !item;
  styleApply.disabled = !item?.a || ["erase", "text"].includes(item.a.mode);
  toggleFill.disabled = !shapes[item?.a?.mode];
  toggleFill.textContent = item?.a?.solid ? "Outline" : "Fill";
  if (!item || mode !== "select") return;
  const f = item.frame,
    k = unit(),
    pts = knobs(f);
  guide.strokeStyle = "#1467da";
  guide.lineWidth = 2 * k;
  guide.fillStyle = "white";
  guide.beginPath();
  for (const p of pts.slice(0, 4)) guide.lineTo(...p);
  guide.closePath();
  guide.stroke();
  pts.forEach(([x, y], i) => {
    guide.beginPath();
    if (i === 4) {
      const [dx, dy] = localPoint(f, [x, y]),
        [u, v] = rotateVector(
          (Math.sign(Math.round(dx)) * f.w) / 2,
          (Math.sign(Math.round(dy)) * f.h) / 2,
          f.angle,
        );
      guide.moveTo(f.x + u, f.y + v);
      guide.lineTo(x, y);
      guide.stroke();
      guide.beginPath();
      guide.arc(x, y, 8 * k, 0, 2 * Math.PI);
      guide.fillStyle = "#ffd36b";
    } else guide.rect(x - 5 * k, y - 5 * k, 10 * k, 10 * k);
    guide.fill();
    guide.stroke();
  });
}
function pickItem(item) {
  selectedId = item?.id ?? null;
  if (item?.a && item.a.mode !== "erase") {
    ink.value = item.a.color;
    ink.oninput();
    sizes.select = item.a.size;
  }
  select("select");
}
function beginTransform(e) {
  const p = point(e);
  let item = chosen(),
    handle = -1;
  if (item) {
    const f = item.frame;
    let nearest = Math.min(
      15 * unit(),
      Math.hypot(p[0] - f.x, p[1] - f.y) * 0.9,
    );
    knobs(f).forEach(([x, y], i) => {
      const d = Math.hypot(p[0] - x, p[1] - y);
      if (d < nearest) {
        nearest = d;
        handle = i;
      }
    });
  }
  if (handle < 0) {
    const inside = (i) => {
      const f = i.frame,
        [x, y] = localPoint(f, p);
      return (
        !i.hidden &&
        Math.abs(x) <= f.w / 2 + 4 * unit() &&
        Math.abs(y) <= f.h / 2 + 4 * unit()
      );
    };
    if (!item || !inside(item)) item = items.slice().reverse().find(inside);
    pickItem(item);
  }
  if (!item) return;
  stroke = { id: e.pointerId, edit: true, item, handle, p, start: item.frame };
  board.setPointerCapture(e.pointerId);
}
function previewTransform(e) {
  const { item, handle, p, start: f } = stroke,
    [x, y] = point(e);
  const next = { ...f };
  if (handle === -1) {
    next.x += x - p[0];
    next.y += y - p[1];
  } else if (handle === 4)
    next.angle +=
      Math.atan2(y - f.y, x - f.x) - Math.atan2(p[1] - f.y, p[0] - f.x);
  else {
    const [dx, dy] = rotateVector(x - p[0], y - p[1], -f.angle);
    const sx = [-1, 1, 1, -1][handle],
      sy = [-1, -1, 1, 1][handle];
    let w = Math.max(1, f.w + dx * sx),
      h = Math.max(1, f.h + dy * sy);
    if (ratio.checked || e.shiftKey) {
      const scale = Math.max(
        0.01,
        (w * f.w + h * f.h) / (f.w * f.w + f.h * f.h),
      );
      w = f.w * scale;
      h = f.h * scale;
    }
    const [u, v] = rotateVector(
      (sx * (w - f.w)) / 2,
      (sy * (h - f.h)) / 2,
      f.angle,
    );
    next.x += u;
    next.y += v;
    next.w = w;
    next.h = h;
  }
  next.x = Math.max(0, Math.min(board.width, next.x));
  next.y = Math.max(0, Math.min(board.height, next.y));
  item.frame = next;
  renderLayers();
}
function finishTransform() {
  const { item, start } = stroke;
  stroke = null;
  if (item.frame !== start)
    commit({ mode: "layer", target: item.id, frame: item.frame });
}
function editLayer(change, target = selectedId) {
  if (!stroke && appearance.value !== "reading")
    commit({ mode: "layer", target, ...change });
}
spin.onclick = () => {
  const f = chosen().frame;
  editLayer({ frame: { ...f, angle: f.angle + Math.PI / 2 } });
};
removeItem.onclick = () => {
  editLayer({ remove: true });
  selectedId = null;
};
styleApply.onclick = () =>
  editLayer({ style: { color: ink.value, size: +widthSlider.value } });
toggleFill.onclick = () => editLayer({ style: { solid: !chosen().a.solid } });
const checkedLayers = new Set();
function listLayers() {
  layerRows.replaceChildren();
  if (!items.length) layerRows.textContent = "Draw a shape to create a layer.";
  items
    .slice()
    .reverse()
    .forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "layerRow";
      const name =
        (item.children
          ? "Merged"
          : shapes[item.a.mode]?.[0] ||
            icons[item.a.mode]?.[0] ||
            item.a.mode) +
        " " +
        (item.id + 1);
      const check = document.createElement("input");
      check.type = "checkbox";
      check.disabled = item.hidden;
      check.checked = checkedLayers.has(item.id);
      check.setAttribute("aria-label", "Merge " + name);
      check.onchange = () => {
        if (check.checked) checkedLayers.add(item.id);
        else checkedLayers.delete(item.id);
        mergeLayers.disabled = checkedLayers.size < 2;
      };
      row.append(check);
      function button(label, fn, disabled = false) {
        const b = document.createElement("button");
        b.textContent = label;
        b.onclick = fn;
        b.disabled = disabled;
        row.append(b);
        return b;
      }
      const title = button(
        name,
        () => {
          layerPanel.close();
          pickItem(item);
        },
        item.hidden,
      );
      title.className = "layerName";
      title.setAttribute("aria-pressed", item.id === selectedId);
      button(item.hidden ? "Show" : "Hide", () => {
        checkedLayers.delete(item.id);
        editLayer({ hidden: !item.hidden }, item.id);
        listLayers();
      });
      for (const step of [1, -1])
        button(
          step > 0 ? "↑" : "↓",
          () => {
            editLayer({ step }, item.id);
            listLayers();
          },
          step > 0 ? index === 0 : index === items.length - 1,
        ).title = step > 0 ? "Raise" : "Lower";
      layerRows.append(row);
    });
  mergeLayers.disabled = checkedLayers.size < 2;
}
openLayers.onclick = () => {
  if (stroke) return;
  checkedLayers.clear();
  listLayers();
  layerPanel.showModal();
};
closeLayers.onclick = () => layerPanel.close();
mergeLayers.onclick = () => {
  const id = past.length;
  editLayer({ merge: [...checkedLayers] });
  layerPanel.close();
  pickItem(items.find((i) => i.id === id));
};

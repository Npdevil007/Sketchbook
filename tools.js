const icons = {
  pen: ["Pen", "m4 16 12-12q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4"],
  erase: ["Eraser", "m3 14 11-11 8 8-10 10H9zM8 9l8 8m-5 4h11"],
  line: ["Line", "M4 20 20 4"],
  box: ["Rectangle", "M3 5h18v14H3z"],
  oval: ["Ellipse", "M2 12a10 8 0 1 0 20 0 10 8 0 1 0-20 0"],
  text: ["Add text", "M4 7V4h16v3M12 4v16m-4 0h8"],
};
for (const [name, [label, path]] of Object.entries(icons)) {
  const b = document.createElement("button");
  b.title = label;
  b.setAttribute("aria-label", label);
  b.dataset.mode = name;
  b.innerHTML = '<svg viewBox="0 0 24 24"><path d="' + path + '"/></svg>';
  tools.append(b);
}
for (const color of [
  "#193b36",
  "#326ae4",
  "#9359cb",
  "#ec5066",
  "#fa9136",
  "#e4bb13",
  "#15a387",
]) {
  const b = document.createElement("button");
  b.style.background = color;
  b.title = color;
  b.setAttribute("aria-label", color);
  b.onclick = () => {
    ink.value = color;
    ink.oninput();
  };
  palette.append(b);
}
ink.oninput = () => {
  for (const b of palette.children)
    b.classList.toggle("chosen", b.title === ink.value);
  if (mode === "erase") select("pen");
};

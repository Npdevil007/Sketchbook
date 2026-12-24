// Shared 100-unit paths keep the preview icons and canvas outlines identical.
const ellipsePath = "M0 50a50 50 0 1 0 100 0a50 50 0 1 0-100 0Z";
const rectanglePath = "M0 0H100V100H0Z";
const shapes = {
  circle: ["Circle", ellipsePath],
  oval: ["Oval", ellipsePath],
  square: ["Square", rectanglePath],
  box: ["Rectangle", rectanglePath],
  rounded: [
    "Rounded",
    "M18 0H82Q100 0 100 18V82Q100 100 82 100H18Q0 100 0 82V18Q0 0 18 0Z",
  ],
  triangle: ["Triangle", "M50 0L100 100H0Z"],
  right: ["Right triangle", "M0 0L100 100H0Z"],
  diamond: ["Diamond", "M50 0L100 50 50 100 0 50Z"],
  pentagon: ["Pentagon", "M50 0L100 38 81 100H19L0 38Z"],
  hexagon: ["Hexagon", "M25 0H75L100 50 75 100H25L0 50Z"],
  octagon: ["Octagon", "M29 0H71L100 29V71L71 100H29L0 71V29Z"],
  trapezoid: ["Trapezoid", "M24 0H76L100 100H0Z"],
  star: [
    "Star",
    "M50 0L65 35 100 38 73 63 81 100 50 81 19 100 27 63 0 38 35 35Z",
  ],
  heart: [
    "Heart",
    "M50 100C30 80 0 58 0 30C0 0 30 -12 50 18C70 -12 100 0 100 30C100 58 70 80 50 100Z",
  ],
  arrow: ["Arrow", "M0 32H56V0L100 50 56 100V68H0Z"],
  cross: ["Plus", "M33 0H67V33H100V67H67V100H33V67H0V33H33Z"],
  bolt: ["Lightning", "M56 0H95L57 41H88L14 100 38 56H5Z"],
  bubble: ["Speech", "M0 0H100V75H48L15 100V75H0Z"],
};
const shapeButton = document.createElement("button");
shapeButton.textContent = "Shapes ▾";
shapeButton.id = "shapeButton";
tools.append(shapeButton);
shapeButton.onclick = () => picker.showModal();
dismiss.onclick = () => picker.close();
for (const [key, [label, path]] of Object.entries(shapes)) {
  const button = document.createElement("button");
  button.dataset.mode = key;
  const wide = ["oval", "box", "rounded", "arrow", "bubble"].includes(key);
  button.innerHTML =
    '<svg viewBox="-10 -10 120 120" style="width:34px;height:' +
    (wide ? 23 : 34) +
    'px" preserveAspectRatio="none"><path d="' +
    path +
    '" stroke-width="7"/></svg><span>' +
    label +
    "</span>";
  choices.append(button);
}
function drawShape(a) {
  if (a.points.length < 2) return;
  const [x, y] = a.points[0],
    [u, v] = a.points[1];
  let w = u - x,
    h = v - y;
  if (a.mode === "circle" || a.mode === "square") {
    const side = Math.min(Math.abs(w), Math.abs(h));
    w = Math.sign(w) * side;
    h = Math.sign(h) * side;
  }
  if (!w || !h) return;
  const path = new Path2D();
  path.addPath(
    new Path2D(shapes[a.mode][1]),
    new DOMMatrix([w / 100, 0, 0, h / 100, x, y]),
  );
  if (a.solid) ctx.fill(path);
  else ctx.stroke(path);
}

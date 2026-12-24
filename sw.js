const nameKey = "sketchbook-v8b";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(nameKey)
      .then((cache) =>
        cache.addAll([
          "./",
          "index.html",
          "style.css",
          "drawing.js",
          "tools.js",
          "shapes.js",
          "layers.js",
          "library.js",
          "notes.js",
          "notes.css",
          "fonts/Kalam.ttf",
          "app.webmanifest",
          "icon192.png",
          "icon512.png",
        ]),
      ),
  );
self.onfetch = (e) => {
  if (e.request.method === "GET")
    e.respondWith(
      caches
        .open(nameKey)
        .then((cache) => cache.match(e.request))
        .then((response) => response || fetch(e.request)),
    );
};

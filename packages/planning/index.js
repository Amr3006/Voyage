// Offline fallback. Encode signed coordinate deltas at six decimal places.
function encode(n) {
  let v = n < 0 ? -2 * n - 1 : 2 * n,
    s = "";
  while (v >= 32) {
    s += String.fromCharCode(95 + (v % 32));
    v = Math.floor(v / 32);
  }
  return s + String.fromCharCode(63 + v);
}
exports.route = (points, mode) => {
  const speeds = { walking: 4.8, cycling: 16, driving: 45 };
  const legs = [];
  let geometry = "",
    lat = 0,
    lng = 0;
  const rad = Math.PI / 180;
  points.forEach((p, i) => {
    const y = Math.round(p.lat * 1e6),
      x = Math.round(p.lng * 1e6);
    geometry += encode(y - lat) + encode(x - lng);
    lat = y;
    lng = x;
    if (!i) return;
    const a = points[i - 1];
    const h =
      Math.sin(((p.lat - a.lat) * rad) / 2) ** 2 +
      Math.cos(a.lat * rad) *
        Math.cos(p.lat * rad) *
        Math.sin(((p.lng - a.lng) * rad) / 2) ** 2;
    const distanceMeters = Math.round(
      12742000 * Math.asin(Math.sqrt(Math.min(1, h))),
    );
    legs.push({
      distanceMeters,
      durationSeconds: Math.round((distanceMeters * 3.6) / speeds[mode]),
    });
  });
  return {
    mode,
    legs,
    geometry,
    distanceMeters: legs.reduce((n, l) => n + l.distanceMeters, 0),
    durationSeconds: legs.reduce((n, l) => n + l.durationSeconds, 0),
    attribution: "Voyage · Straight-line estimate, excludes roads and barriers",
  };
};
exports.summary = (points, mode) => {
  if (points.length < 2)
    return "Add two located stops on the same day for an estimate.";
  const r = exports.route(points, mode);
  return (
    (r.distanceMeters / 1000).toFixed(2) +
    " km · " +
    Math.ceil(r.durationSeconds / 60) +
    " min · " +
    r.attribution
  );
};
// Intentionally restricted Markdown. Render these tokens only as text nodes.
exports.markdown = (value) =>
  value.split(/\r?\n/).map((line) => {
    const heading = /^#{1,6} /.test(line);
    const clean = line
      .replace(/^#{1,6} /, "")
      .replace(/^[-*] /, "• ")
      .replace(/</g, "‹")
      .replace(/>/g, "›");
    const parts = clean
      .split(/(\*\*[^*]+\*\*)/g)
      .map((text, i) => ({
        bold: i % 2 === 1,
        text: i % 2 ? text.slice(2, -2) : text,
      }));
    return { heading, parts };
  });
exports.progress = (items) =>
  items.filter((i) => i.isChecked).length +
  " of " +
  items.length +
  " packed or done";

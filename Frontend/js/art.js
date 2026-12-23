// Draws simple flower and bouquet pictures with SVG, using the colour stored for each flower.

function shade(hex, amt) {
  // amt > 0 makes the colour lighter, amt < 0 makes it darker
  hex = (hex || "#E0457B").replace("#", "");
  if (hex.length === 3) hex = hex.split("").map(c => c + c).join("");
  const target = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  let out = "#";
  for (let i = 0; i < 3; i++) {
    const v = parseInt(hex.substr(i * 2, 2), 16);
    out += Math.round(v + (target - v) * p).toString(16).padStart(2, "0");
  }
  return out;
}

const FLOWER_KIND = {
  "Rose": "layers", "Carnation": "layers", "Peony": "layers",
  "Daisy": "petals", "Sunflower": "petals", "Gerbera": "petals", "Chrysanthemum": "petals",
  "Lily": "star", "Orchid": "star", "Jasmine": "star",
  "Tulip": "cup", "Lavender": "spike", "Hydrangea": "cluster", "Baby's Breath": "cluster"
};

function petalRing(cx, cy, n, len, wid, dist, fill, stroke, offset) {
  let s = "";
  for (let i = 0; i < n; i++) {
    const a = (offset || 0) + (360 / n) * i;
    const x = cx + Math.sin(a * Math.PI / 180) * dist;
    const y = cy - Math.cos(a * Math.PI / 180) * dist;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${wid}" ry="${len}" fill="${fill}" stroke="${stroke}" stroke-width="0.8" transform="rotate(${a} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return s;
}

// one flower head centred at (cx, cy) with radius r
function flowerHead(name, colour, cx, cy, r) {
  const kind = FLOWER_KIND[name] || "petals";
  const dark = shade(colour, -0.3);
  const light = shade(colour, 0.35);
  let s = "";

  if (kind === "layers") {
    s += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shade(colour, -0.12)}" stroke="${dark}"/>`;
    const steps = [[0.84, 0.04, -0.03, colour], [0.66, -0.05, 0.04, light], [0.48, 0.05, 0.03, colour], [0.32, -0.03, -0.04, light], [0.16, 0.02, 0.02, shade(colour, -0.1)]];
    for (const [f, dx, dy, c] of steps) {
      s += `<circle cx="${cx + dx * r}" cy="${cy + dy * r}" r="${f * r}" fill="${c}" stroke="${dark}" stroke-width="0.8"/>`;
    }
  } else if (kind === "petals") {
    s += petalRing(cx, cy, 16, r * 0.3, r * 0.1, r * 0.68, shade(colour, -0.1), dark, 0);
    s += petalRing(cx, cy, 16, r * 0.3, r * 0.1, r * 0.6, colour, dark, 11);
    const centre = name === "Sunflower" ? "#5a3a1c" : name === "Gerbera" ? "#4a2a1a" : "#f3c623";
    s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.32}" fill="${centre}" stroke="${shade(centre, -0.3)}"/>`;
  } else if (kind === "star") {
    s += petalRing(cx, cy, 6, r * 0.5, r * 0.2, r * 0.5, colour, dark, 0);
    s += petalRing(cx, cy, 6, r * 0.42, r * 0.16, r * 0.42, light, dark, 30);
    s += `<circle cx="${cx}" cy="${cy}" r="${r * 0.09}" fill="#e8d27a"/>`;
  } else if (kind === "cup") {
    s += `<ellipse cx="${cx - r * 0.35}" cy="${cy}" rx="${r * 0.42}" ry="${r * 0.85}" fill="${shade(colour, -0.12)}" transform="rotate(-14 ${cx - r * 0.35} ${cy})"/>`;
    s += `<ellipse cx="${cx + r * 0.35}" cy="${cy}" rx="${r * 0.42}" ry="${r * 0.85}" fill="${shade(colour, -0.12)}" transform="rotate(14 ${cx + r * 0.35} ${cy})"/>`;
    s += `<path d="M${cx},${cy - r * 0.95} C${cx + r * 0.72},${cy - r * 0.5} ${cx + r * 0.62},${cy + r * 0.6} ${cx},${cy + r * 0.85} C${cx - r * 0.62},${cy + r * 0.6} ${cx - r * 0.72},${cy - r * 0.5} ${cx},${cy - r * 0.95}Z" fill="${colour}" stroke="${dark}" stroke-width="0.8"/>`;
  } else if (kind === "spike") {
    s += `<line x1="${cx}" y1="${cy + r}" x2="${cx}" y2="${cy - r * 0.9}" stroke="#4f7b52" stroke-width="2"/>`;
    for (let i = 0; i < 8; i++) {
      const y = cy + r * 0.7 - i * r * 0.2;
      s += `<ellipse cx="${cx - r * 0.14}" cy="${y}" rx="${r * 0.11}" ry="${r * 0.16}" fill="${colour}" stroke="${dark}" stroke-width="0.5" transform="rotate(-25 ${cx - r * 0.14} ${y})"/>`;
      s += `<ellipse cx="${cx + r * 0.14}" cy="${y - r * 0.05}" rx="${r * 0.11}" ry="${r * 0.16}" fill="${light}" stroke="${dark}" stroke-width="0.5" transform="rotate(25 ${cx + r * 0.14} ${y - r * 0.05})"/>`;
    }
  } else if (kind === "cluster") {
    const pts = [[0, 0]];
    for (let i = 0; i < 6; i++) pts.push([Math.cos(i * 1.047) * 0.45, Math.sin(i * 1.047) * 0.45]);
    for (let i = 0; i < 12; i++) pts.push([Math.cos(i * 0.5236 + 0.26) * 0.82, Math.sin(i * 0.5236 + 0.26) * 0.82]);
    pts.forEach(([px, py], i) => {
      const x = cx + px * r * 0.8, y = cy + py * r * 0.8;
      s += petalRing(x, y, 4, r * 0.16, r * 0.1, r * 0.1, i % 2 ? colour : light, dark, 45);
    });
  }

  return s;
}

// small square picture of one flower
function flowerSVG(name, colour, size) {
  size = size || 60;
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100">${flowerHead(name, colour, 50, 50, 38)}</svg>`;
}

// entries: [{ position: 'CENTRE'|'INNER'|'OUTER'|'FILLER', name, colour }]
// name = null draws an empty circle
function bouquetSVG(entries, width) {
  width = width || 260;
  const cx = 150, cy = 125;
  const groups = { CENTRE: [], INNER: [], OUTER: [], FILLER: [] };

  entries.forEach(e => (groups[e.position] || groups.INNER).push(e));

  const placed = [];

  // centre flowers
  groups.CENTRE.forEach((e, i) => {
    const n = groups.CENTRE.length;
    placed.push({ e, x: cx + (i - (n - 1) / 2) * 44, y: cy - 8, r: 32, order: 4 });
  });

  // inner ring
  groups.INNER.forEach((e, i) => {
    const n = groups.INNER.length;
    const a = (360 / n) * i + (n === 3 ? 60 : 30);
    placed.push({ e, x: cx + Math.sin(a * Math.PI / 180) * 52, y: cy + 4 - Math.cos(a * Math.PI / 180) * 44, r: 26, order: 3 });
  });

  // outer ring (lower sides)
  groups.OUTER.forEach((e, i) => {
    const n = groups.OUTER.length;
    const a = n === 1 ? 90 : 60 + (240 / (n - 1)) * i * 0.75 + 20;
    placed.push({ e, x: cx + Math.sin(a * Math.PI / 180) * 92, y: cy + 22 - Math.cos(a * Math.PI / 180) * 60, r: 26, order: 2 });
  });

  // fillers across the top
  groups.FILLER.forEach((e, i) => {
    const n = groups.FILLER.length;
    const a = n === 1 ? 0 : -65 + (130 / (n - 1)) * i;
    placed.push({ e, x: cx + Math.sin(a * Math.PI / 180) * 96, y: cy - 10 - Math.cos(a * Math.PI / 180) * 70, r: 22, order: 1 });
  });

  placed.sort((a, b) => a.order - b.order);

  let s = `<svg width="${width}" viewBox="0 0 300 340" xmlns="http://www.w3.org/2000/svg">`;

  placed.forEach(p => {
    s += `<line x1="${p.x}" y1="${p.y}" x2="150" y2="290" stroke="#4f7b52" stroke-width="3" stroke-linecap="round"/>`;
  });

  s += `<ellipse cx="70" cy="185" rx="12" ry="30" fill="#6e9a6a" transform="rotate(-60 70 185)"/><ellipse cx="230" cy="185" rx="12" ry="30" fill="#6e9a6a" transform="rotate(60 230 185)"/>`;
  s += `<polygon points="62,190 238,190 166,312 134,312" fill="#fbe4ea" stroke="#e7b3c4"/>`;
  s += `<polygon points="62,190 142,208 134,312" fill="#f6cfdb" opacity=".9"/><polygon points="238,190 158,208 166,312" fill="#fff2f5" opacity=".9"/>`;

  placed.forEach(p => {
    if (p.e.name) {
      s += flowerHead(p.e.name, p.e.colour, Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10, p.r);
    } else {
      s += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.r * 0.8}" fill="#fff" stroke="#e3b9c8" stroke-width="2" stroke-dasharray="5 4"/>`;
    }
  });

  s += `<polygon points="120,236 150,248 120,260" fill="#c2547a"/><polygon points="180,236 150,248 180,260" fill="#c2547a"/><circle cx="150" cy="248" r="7" fill="#a63d62"/>`;
  s += `<path d="M150,254 q-8,22 -14,34 M150,254 q8,22 14,34" stroke="#c2547a" stroke-width="3" fill="none" stroke-linecap="round"/>`;

  return s + "</svg>";
}

// generic picture for a design card (we only know how many flowers it has)
function designThumb(total) {
  const names = [["Rose", "#D8345F"], ["Peony", "#F59BB9"], ["Daisy", "#FFFFFF"], ["Lily", "#F7C6D6"], ["Gerbera", "#F57A3C"], ["Orchid", "#B65DC8"]];
  const entries = [];
  const centre = total >= 10 ? 2 : 1;
  const inner = Math.min(3, Math.max(total - centre - 1, 0));
  const filler = total - centre - inner > 0 ? 1 : 0;
  const outer = total - centre - inner - filler;
  const plan = [["CENTRE", centre], ["INNER", inner], ["OUTER", outer], ["FILLER", filler]];

  let k = 0;
  plan.forEach(([pos, n]) => {
    for (let i = 0; i < n; i++, k++) {
      const [name, colour] = pos === "FILLER" ? ["Baby's Breath", "#FFFFFF"] : names[k % names.length];
      entries.push({ position: pos, name, colour });
    }
  });

  return bouquetSVG(entries, 100);
}
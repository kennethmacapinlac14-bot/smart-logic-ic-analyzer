/* Minimal layout kit for thesis figures.
   Nodes are HTML boxes; wires are SVG polylines made only of horizontal and vertical
   segments (angular, never curved). Usage: see any file in figures/html. */
(function () {
  const C = { nodes: {}, items: [], wires: [], labels: [] };
  const $ = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const color = c => (c && !c.startsWith("#") ? `var(--${c})` : c || "var(--paper)");

  const FIG = {
    init(w, h) { C.w = w; C.h = h; return FIG; },
    panel(o) { C.items.push(["panel", o]); return FIG; },
    node(o) { C.nodes[o.id] = o; C.items.push(["node", o]); return FIG; },
    diamond(o) { o.shape = "diamond"; C.nodes[o.id] = o; C.items.push(["diamond", o]); return FIG; },
    text(o) { C.items.push(["text", o]); return FIG; },
    chip(o) { C.items.push(["chip", o]); return FIG; },
    // wire({from:"a:r", to:"b:l", via:[[x,y],...], label:"..", at:[x,y], both:true, dash:true, noarrow:true})
    wire(o) { C.wires.push(o); return FIG; },
    port(spec) {
      const [id, side = "r", f = 0.5] = spec.split(":");
      const n = C.nodes[id]; if (!n) throw new Error("no node " + id);
      const fr = parseFloat(f);
      if (side === "l") return [n.x, n.y + n.h * fr, side];
      if (side === "r") return [n.x + n.w, n.y + n.h * fr, side];
      if (side === "t") return [n.x + n.w * fr, n.y, side];
      return [n.x + n.w * fr, n.y + n.h, side];
    },
    route(o) {
      const a = typeof o.from === "string" ? FIG.port(o.from) : [...o.from, o.fromSide || "r"];
      const b = typeof o.to === "string" ? FIG.port(o.to) : [...o.to, o.toSide || "l"];
      const H = s => s === "l" || s === "r";
      let pts = [[a[0], a[1]]];
      if (o.via) {
        let cur = pts[0], horiz = H(a[2]);
        for (const v of [...o.via]) {
          if (cur[0] !== v[0] && cur[1] !== v[1]) pts.push(horiz ? [v[0], cur[1]] : [cur[0], v[1]]);
          pts.push(v); horiz = !(pts[pts.length - 2][1] === v[1]) ? true : false; cur = v;
        }
        const last = pts[pts.length - 1];
        if (last[0] !== b[0] && last[1] !== b[1]) pts.push(H(b[2]) ? [last[0], b[1]] : [b[0], last[1]]);
      } else if (H(a[2]) && H(b[2])) {
        if (a[1] !== b[1]) { const mx = o.mid ?? (a[0] + b[0]) / 2; pts.push([mx, a[1]], [mx, b[1]]); }
      } else if (!H(a[2]) && !H(b[2])) {
        if (a[0] !== b[0]) { const my = o.mid ?? (a[1] + b[1]) / 2; pts.push([a[0], my], [b[0], my]); }
      } else if (H(a[2])) pts.push([b[0], a[1]]);
      else pts.push([a[0], b[1]]);
      pts.push([b[0], b[1]]);
      return pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
    },
    render() {
      const fig = document.getElementById("fig");
      fig.style.width = C.w + "px"; fig.style.height = C.h + "px";
      if (!document.getElementById("frame")) { const fr = document.createElement("div"); fr.id = "frame"; fig.parentNode.insertBefore(fr, fig); fr.appendChild(fig); }
      for (const [kind, o] of C.items) {
        if (kind === "panel") {
          const e = $("div", "panel" + (o.inset ? " inset" : ""));
          Object.assign(e.style, { left: o.x + "px", top: o.y + "px", width: o.w + "px", height: o.h + "px" });
          if (o.title) { const c = $("span", "chip", o.title); c.style.background = color(o.chip || "yellow"); if (o.chipX != null) c.style.left = o.chipX + "px"; e.appendChild(c); }
          fig.appendChild(e);
        } else if (kind === "node") {
          const e = $("div", "node " + (o.cls || ""));
          Object.assign(e.style, { left: o.x + "px", top: o.y + "px", width: o.w + "px", height: o.h + "px", background: color(o.color) });
          e.innerHTML = o.html ?? `<div class="t">${o.t || ""}</div>${o.s ? `<div class="s">${o.s}</div>` : ""}`;
          if (o.fs) e.style.fontSize = o.fs + "px";
          fig.appendChild(e);
        } else if (kind === "diamond") {
          const e = $("div", "diamond");
          Object.assign(e.style, { left: o.x + "px", top: o.y + "px", width: o.w + "px", height: o.h + "px" });
          e.innerHTML = `<svg width="${o.w}" height="${o.h}"><polygon points="${o.w / 2},1.5 ${o.w - 1.5},${o.h / 2} ${o.w / 2},${o.h - 1.5} 1.5,${o.h / 2}" fill="${color(o.color || "orange")}" stroke="#111" stroke-width="2.5" stroke-linejoin="miter"/></svg><span>${o.t}</span>`;
          fig.appendChild(e);
        } else if (kind === "text") {
          const e = $("div", o.cls || "note", o.html);
          Object.assign(e.style, { left: o.x + "px", top: o.y + "px" }, o.style || {});
          fig.appendChild(e);
        } else if (kind === "chip") {
          const e = $("span", "chip", o.t); e.style.position = "absolute";
          Object.assign(e.style, { left: o.x + "px", top: o.y + "px", background: color(o.color || "yellow") }, o.style || {});
          fig.appendChild(e);
        }
      }
      const NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "wires");
      svg.setAttribute("width", C.w); svg.setAttribute("height", C.h);
      svg.innerHTML = `<defs><marker id="ah" viewBox="0 0 12 10" refX="11" refY="5" markerWidth="12" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0 L12,5 L0,10 Z" fill="#111"/></marker></defs>`;
      fig.appendChild(svg);
      for (const o of C.wires) {
        const pts = FIG.route(o);
        const p = document.createElementNS(NS, "path");
        p.setAttribute("d", "M" + pts.map(q => q.join(",")).join(" L"));
        if (o.dash) p.classList.add("dash");
        if (o.thick) p.classList.add("thick");
        if (!o.noarrow) p.setAttribute("marker-end", "url(#ah)");
        if (o.both) p.setAttribute("marker-start", "url(#ah)");
        svg.appendChild(p);
        for (const d of o.dots || []) { const c = document.createElementNS(NS, "circle"); c.setAttribute("class", "dot"); c.setAttribute("cx", d[0]); c.setAttribute("cy", d[1]); c.setAttribute("r", 5); svg.appendChild(c); }
        if (o.label) {
          let at = o.at;
          if (!at) { const i = Math.floor((pts.length - 1) / 2); at = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2]; }
          const l = $("div", "lbl" + (o.lcls ? " " + o.lcls : ""), o.label);
          Object.assign(l.style, { left: at[0] + "px", top: at[1] + "px" });
          fig.appendChild(l);
        }
      }
      document.fonts.ready.then(() => { window.FIG_READY = true; });
    },
  };
  window.FIG = FIG;
})();

// Writes references/references.csv: number, key, citation, link, and the file name each source
// is saved under by references/download_references.sh. Run after tools/build.sh.
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const REFS = require(path.join(ROOT, "src", "refs.js"));
const order = JSON.parse(fs.readFileSync(path.join(ROOT, "build", "entries.json"))).refOrder;
const over = JSON.parse(fs.readFileSync(path.join(ROOT, "references", "sources.json")));
const plain = s => s.replace(/\*/g, "");
const link = (k, c) => {
  if (k in over) return over[k];
  const u = c.match(/Available: (\S+)/); if (u) return u[1];
  const d = c.match(/doi: (\S+?)\.?$/); if (d) return "https://doi.org/" + d[1];
  return "";
};
const q = s => '"' + String(s).replace(/"/g, '""') + '"';
const rows = [["no", "key", "citation", "link", "saved_as"]];
order.forEach((k, i) => {
  const url = link(k, REFS[k]);
  const n = String(i + 1).padStart(2, "0");
  const ext = /\.pdf($|\?)|\/pdf\/|downloads\//.test(url) ? "pdf" : "html";
  rows.push([i + 1, k, plain(REFS[k]), url, url ? `${ext}/${n}_${k}.${ext}` : ""]);
});
fs.writeFileSync(path.join(ROOT, "references", "references.csv"), rows.map(r => r.map(q).join(",")).join("\n") + "\n");
console.log("wrote references/references.csv with", order.length, "entries");

#!/usr/bin/env node
/**
 * Generate an HTML report from `npm audit --json`.
 * - node src/scripts/audit-report.mjs
 * - node src/scripts/audit-report.mjs in.json out.html
 */

import fs from "node:fs/promises";
import { exec } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execP = promisify(exec);

// -------- helpers --------
const sevOrder = { critical: 4, high: 3, moderate: 2, low: 1, info: 0 };
const sevColors = {
  critical: "#b91c1c",
  high: "#dc2626",
  moderate: "#f59e0b",
  low: "#10b981",
  info: "#3b82f6",
};

const esc = (s = "") =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
           .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Parse JSON even if extra logs are present */
function parseJsonLoose(raw = "") {
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return JSON.parse(raw.slice(first, last + 1));
  }
  return JSON.parse(raw);
}

function viaToHtml(via = []) {
  return (
    via
      .map((v) => {
        if (typeof v === "string") return esc(v);
        if (v && typeof v === "object") {
          const t = esc(v.title || v.name || "");
          return v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${t}</a>` : t;
        }
        return esc(String(v));
      })
      .join(", ") || "—"
  );
}

function nodesToHtml(nodes = [], maxItems = 2) {
  if (!nodes.length) return "—";
  const shown = nodes.slice(0, maxItems).map(esc).join(", ");
  return nodes.length > maxItems
    ? `${shown} <span class="muted">(+${nodes.length - maxItems} more)</span>`
    : shown;
}

function fixToHtml(fix) {
  if (!fix) return "—";
  if (typeof fix === "boolean") return fix ? "Available" : "—";
  const name = fix.name || "";
  const ver = fix.version || "";
  const major = fix.isSemVerMajor ? " (major)" : "";
  return name && ver
    ? `Update <code>${esc(name)}</code> → <code>${esc(ver)}</code>${major}`
    : esc(JSON.stringify(fix));
}

// -------- HTML builder --------
function buildHtml(data) {
  const vulns = Object.values(data.vulnerabilities || {}).sort((a, b) => {
    const s = (sevOrder[b.severity] || 0) - (sevOrder[a.severity] || 0);
    return s || String(a.name).localeCompare(String(b.name));
  });
  const summary = data.metadata?.vulnerabilities || {};
  const deps = data.metadata?.dependencies || {};
  const now = new Date().toISOString().replace("T", " ").replace(/\..+/, "");

  const rows = vulns
    .map((v) => {
      const sev = esc(v.severity || "info");
      const badge = `<span class="badge sev-${sev}">${sev[0].toUpperCase()}${sev.slice(1)}</span>`;
      return `
<tr data-sev="${sev}" data-direct="${v.isDirect ? "true" : "false"}">
  <td class="nowrap">${badge}</td>
  <td><code>${esc(v.name)}</code></td>
  <td>${v.isDirect ? "Yes" : "No"}</td>
  <td><code>${esc(v.range || "—")}</code></td>
  <td>${viaToHtml(v.via)}</td>
  <td>${nodesToHtml(v.nodes)}</td>
  <td>${fixToHtml(v.fixAvailable)}</td>
</tr>`;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>FeatureForgeAI – Security Audit Report</title>
<style>
:root{--bg:#0b1020;--panel:#0f172a;--muted:#94a3b8;--text:#e5e7eb;--border:#1f2937}
*{box-sizing:border-box} body{margin:0;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,Segoe UI,Roboto,Arial}
header{background:linear-gradient(135deg,#0ea5e9 0%,#22d3ee 100%);color:#0b1020;padding:20px}
header h1{margin:0 0 6px;font-size:22px}
main{max-width:1200px;margin:0 auto;padding:20px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:10px 0 18px}
.card{background:var(--panel);border:1px solid var(--border);border-radius:10px;padding:12px}
.label{font-size:12px;color:var(--muted)} .value{font-size:22px;font-weight:700}
.controls{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin:10px 0 18px}
select,input{background:#0b1226;color:var(--text);border:1px solid var(--border);padding:8px 10px;border-radius:8px}
table{width:100%;border-collapse:collapse;background:var(--panel);border:1px solid var(--border);border-radius:10px;overflow:hidden}
thead th{position:sticky;top:0;background:#0c142a;color:var(--muted);font-size:12px;letter-spacing:.03em;text-align:left;padding:10px;border-bottom:1px solid var(--border)}
tbody td{padding:10px;border-bottom:1px solid var(--border);vertical-align:top}
code{background:#0b1226;padding:2px 6px;border-radius:6px}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;color:#fff}
.sev-critical{background:${sevColors.critical}} .sev-high{background:${sevColors.high}}
.sev-moderate{background:${sevColors.moderate};color:#1b1b1b} .sev-low{background:${sevColors.low};color:#1b1b1b} .sev-info{background:${sevColors.info}}
.muted{color:var(--muted)} .nowrap{white-space:nowrap} tfoot td{padding:10px;color:var(--muted)}
</style></head>
<body>
<header><h1>FeatureForgeAI – Security Audit Report</h1>
<div>Generated ${esc(now)} • Audit version ${esc(data.auditReportVersion ?? "?")}</div></header>
<main>
<div class="cards">
  <div class="card"><div class="label">Total Vulnerabilities</div><div class="value">${esc(summary.total ?? "—")}</div></div>
  <div class="card"><div class="label">Critical</div><div class="value">${esc(summary.critical ?? 0)}</div></div>
  <div class="card"><div class="label">High</div><div class="value">${esc(summary.high ?? 0)}</div></div>
  <div class="card"><div class="label">Moderate</div><div class="value">${esc(summary.moderate ?? 0)}</div></div>
  <div class="card"><div class="label">Low</div><div class="value">${esc(summary.low ?? 0)}</div></div>
  <div class="card"><div class="label">Dependencies (prod/dev/total)</div><div class="value">${esc(deps.prod ?? 0)} / ${esc(deps.dev ?? 0)} / ${esc(deps.total ?? 0)}</div></div>
</div>

<div class="controls">
  <label class="muted">Filter severity:</label>
  <select id="sevFilter"><option value="">All</option><option value="critical">Critical</option><option value="high">High</option><option value="moderate">Moderate</option><option value="low">Low</option><option value="info">Info</option></select>
  <label class="muted">Search:</label>
  <input id="searchBox" type="text" placeholder="package, advisory title, CWE…" size="28"/>
  <label><input type="checkbox" id="directOnly"/> Direct deps only</label>
</div>

<table id="vulnTable">
  <thead><tr><th class="nowrap">Severity</th><th>Package</th><th>Direct?</th><th>Affected Range</th><th>Via (advisories / deps)</th><th>Nodes</th><th>Fix Available</th></tr></thead>
  <tbody>${rows}</tbody>
  <tfoot><tr><td colspan="7">End of report.</td></tr></tfoot>
</table>
</main>
<script>
(()=>{const f=document.getElementById('sevFilter'),s=document.getElementById('searchBox'),d=document.getElementById('directOnly'),rows=[...document.querySelectorAll('#vulnTable tbody tr')];
function apply(){const sev=f.value,q=s.value.trim().toLowerCase(),dir=d.checked;rows.forEach(tr=>{const rSev=tr.getAttribute('data-sev'),isDir=tr.getAttribute('data-direct')==='true',text=tr.innerText.toLowerCase();let ok=true;if(sev&&rSev!==sev)ok=false;if(dir&&!isDir)ok=false;if(q&&!text.includes(q))ok=false;tr.style.display=ok?'':'none';});}
f.addEventListener('change',apply);s.addEventListener('input',apply);d.addEventListener('change',apply);})();
</script>
</body></html>`;
}

// -------- main --------
async function main() {
  const [inArg, outArg] = process.argv.slice(2);
  let json, jsonPath = inArg, htmlPath = outArg;

  if (!inArg) {
    // Run audit; parse JSON even if command exits non-zero
    let out = "";
    try {
      const { stdout } = await execP("npm audit --json", {
        shell: true,
        windowsHide: true,
        maxBuffer: 50 * 1024 * 1024,
      });
      out = stdout;
    } catch (e) {
      out = e.stdout || e.stderr || "";
      if (!out.trim()) {
        throw new Error(`npm audit produced no JSON output. Original: ${e.message}`);
      }
    }

    json = parseJsonLoose(out);
    jsonPath = path.join("reports", "security", "npm-audit.json");
    htmlPath = path.join("reports", "security", "index.html");
    await fs.mkdir(path.dirname(jsonPath), { recursive: true });
    await fs.writeFile(jsonPath, JSON.stringify(json, null, 2), "utf8");
  } else {
    const text = await fs.readFile(inArg, "utf8");
    json = JSON.parse(text);
    htmlPath = outArg || path.join("reports", "security", "index.html");
    await fs.mkdir(path.dirname(htmlPath), { recursive: true });
  }

  const html = buildHtml(json);
  await fs.writeFile(htmlPath, html, "utf8");
  console.log(`✔ Wrote JSON: ${jsonPath || "(input provided)"}`);
  console.log(`✔ Wrote HTML: ${htmlPath}`);
}

main().catch((err) => {
  console.error("Audit report failed:", err?.message || err);
  process.exit(1);
});

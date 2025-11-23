#!/usr/bin/env node
/**
 * augment-batch-analytics.mjs
 * Batch precompute Jaccard analytics for many waypoint/gallery JSON files
 * and emit combined similarity matrices.
 *
 * Usage:
 *   node augment-batch-analytics.mjs <input-path> [--outdir DIR]
 *
 * <input-path> may be:
 *   - a directory (we'll scan for *.json excluding *.with-analytics.json)
 *   - a single JSON file
 *   - a comma-separated list of files
 *
 * Outputs (into --outdir or alongside input if single file):
 *   - <file>.with-analytics.json (per input)
 *   - master-analytics.json          (rollup of projects & terms)
 *   - matrix_projects.csv            (project vs project Jaccard on all terms)
 *   - matrix_perspective_<name>.csv  (per-perspective project vs project Jaccard)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// -------------------- Core analytics (embedded) --------------------

function computePerspectiveAnalytics(galleryData, opts = {}) {
  const {
    normalize = defaultNormalize,
    minTermLen = 2,
  } = opts;

  // ---- Collect terms & agreement by perspective ----
  const perspectives = new Map(); // name -> { terms:Set, agree:Int, disagree:Int }
  const photosOut = []; // per-photo analytics

  const ensure = (name) => {
    if (!perspectives.has(name)) {
      perspectives.set(name, { terms: new Set(), agree: 0, disagree: 0 });
    }
    return perspectives.get(name);
  };

  // Walk all photos/sub-points
  (galleryData.photos || []).forEach((photo) => {
    const perPhoto = {
      filename: photo.filename,
      perspectiveTerms: {},     // {Perspective: string[]}
      perspectiveAgree: {},     // {Perspective: {agree:Int, disagree:Int}}
      pairwiseJaccard: [],      // [{a,b,j}]
      agreementRate: 0,         // overall
      perspectivesInPhoto: new Set(),
    };

    let aCount = 0, dCount = 0;

    (photo["sub-points"] || []).forEach((sp) => {
      if (!sp || !sp.perspective) return;
      const p = ensure(sp.perspective);
      perPhoto.perspectivesInPhoto.add(sp.perspective);

      // Normalize & add terms
      const rawTerms = Array.isArray(sp.infoTerms) ? sp.infoTerms : [];
      const terms = rawTerms
        .map(normalize)
        .filter(t => t && t.length >= minTermLen);

      terms.forEach(t => p.terms.add(t));

      // Track per-photo perspective terms
      perPhoto.perspectiveTerms[sp.perspective] ??= [];
      terms.forEach(t => {
        if (!perPhoto.perspectiveTerms[sp.perspective].includes(t)) {
          perPhoto.perspectiveTerms[sp.perspective].push(t);
        }
      });

      // Agreement counters
      if (sp.agreement === true) { p.agree++; aCount++; }
      else if (sp.agreement === false) { p.disagree++; dCount++; }

      // Also keep per-photo perspective agree/disagree
      const pAgg = (perPhoto.perspectiveAgree[sp.perspective] ??= { agree:0, disagree:0 });
      if (sp.agreement === true) pAgg.agree++;
      else if (sp.agreement === false) pAgg.disagree++;
    });

    // Per-photo agreement rate (for brightness mapping)
    const totalVotes = aCount + dCount;
    perPhoto.agreementRate = totalVotes ? aCount / totalVotes : 0;

    // Per-photo pairwise jaccard across perspectives present
    const present = Array.from(perPhoto.perspectivesInPhoto);
    for (let i=0;i<present.length;i++) {
      for (let j=i+1;j<present.length;j++) {
        const A = present[i], B = present[j];
        const aTerms = new Set(perPhoto.perspectiveTerms[A] || []);
        const bTerms = new Set(perPhoto.perspectiveTerms[B] || []);
        const jacc = jaccardSets(aTerms, bTerms);
        perPhoto.pairwiseJaccard.push({ a:A, b:B, j:jacc });
      }
    }

    photosOut.push(perPhoto);
  });

  // ---- Global pairwise Jaccard across all photos ----
  const pNames = Array.from(perspectives.keys()).sort();
  const pairwise = [];
  for (let i=0;i<pNames.length;i++) {
    for (let j=i+1;j<pNames.length;j++) {
      const A = pNames[i], B = pNames[j];
      const aTerms = perspectives.get(A).terms;
      const bTerms = perspectives.get(B).terms;
      pairwise.push({ a: A, b: B, j: jaccardSets(aTerms, bTerms) });
    }
  }

  // ---- Agreement rates per perspective ----
  const perPerspective = {};
  pNames.forEach(name => {
    const { agree, disagree, terms } = perspectives.get(name);
    const total = agree + disagree;
    perPerspective[name] = {
      termsCount: terms.size,
      agreementRate: total ? agree / total : 0,
      agree, disagree,
    };
  });

  // ---- Ready-to-use vis mappings ----
  const vis = {
    distanceFromJaccard: (j, base = 300, min = 40) =>
      Math.max(min, base * (1 - clamp01(j))),
    lineOpacityFromJaccard: (j, min = 0.1, max = 0.95) =>
      lerp(min, max, clamp01(j)),
    brightnessFromAgreement: (a, min = 0.55, max = 1.0) =>
      lerp(min, max, clamp01(a)),
    nodeSizeFromCoverage: (perspectiveCount, min = 140, step = 18) =>
      min + step * Math.max(0, (perspectiveCount - 1)),
  };

  return {
    generatedAt: new Date().toISOString(),
    perspectives: pNames,
    perPerspective,
    pairwiseGlobal: pairwise,          // [{a,b,j}]
    perPhoto: photosOut,               // see structure above
    visHelpers: {                      // numeric presets to mirror in renderer
      baseDistance: 300, minDistance: 40,
      lineOpacityRange: [0.1, 0.95],
      brightnessRange: [0.55, 1.0],
      nodeSize: { min: 140, step: 18 }
    },
  };
}

function injectAnalyticsIntoData(galleryData, analytics) {
  const clone = JSON.parse(JSON.stringify(galleryData));
  clone.analytics = analytics;
  return clone;
}

// -------------------- Aggregation helpers --------------------

function defaultNormalize(term) {
  return String(term || "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\- ]/gu, "") // keep letters/numbers/hyphen/space
    .replace(/\s+/g, "-")
    .trim();
}
function jaccardSets(aSet, bSet) {
  if (!aSet.size && !bSet.size) return 0;
  let shared = 0;
  for (const t of aSet) if (bSet.has(t)) shared++;
  const total = new Set([...aSet, ...bSet]).size;
  return total ? shared / total : 0;
}
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;

function collectProjectTerms(galleryData, normalize = defaultNormalize) {
  const projectId =
    (galleryData?.metadata?.gallery_id) ||
    (galleryData?.metadata?.title) ||
    'project';

  const allTerms = new Set();
  const perPerspective = new Map(); // name -> Set

  (galleryData.photos || []).forEach(photo => {
    (photo["sub-points"] || []).forEach(sp => {
      const p = sp?.perspective;
      if (!p) return;
      const tset = perPerspective.get(p) || new Set();
      const raw = Array.isArray(sp.infoTerms) ? sp.infoTerms : [];
      raw.map(normalize).filter(Boolean).forEach(t => { tset.add(t); allTerms.add(t); });
      perPerspective.set(p, tset);
    });
  });

  return { projectId, allTerms, perPerspective };
}

function toCSV(matrix, headerRow) {
  const lines = [];
  lines.push(['', ...headerRow].join(','));
  for (const [rowName, rowVals] of matrix) {
    lines.push([rowName, ...headerRow.map(h => (rowVals.get(h) ?? '')).toString()].join(','));
  }
  return lines.join('\n');
}

// -------------------- CLI --------------------

function printHelp() {
  console.log(`
Usage:
  node augment-batch-analytics.mjs <input-path> [--outdir DIR]

Examples:
  node augment-batch-analytics.mjs ./waypoints
  node augment-batch-analytics.mjs ./a.json,./b.json,./c.json --outdir ./out
`);
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    printHelp();
    process.exit(0);
  }

  const outDirFlagIdx = args.indexOf('--outdir');
  let outDir = null;
  if (outDirFlagIdx >= 0) {
    outDir = path.resolve(args[outDirFlagIdx + 1]);
    args.splice(outDirFlagIdx, 2);
  }

  const inputArg = args[0];
  let files = [];
  const statPath = path.resolve(inputArg);
  if (fs.existsSync(statPath) && fs.lstatSync(statPath).isDirectory()) {
    files = fs.readdirSync(statPath)
      .filter(f => f.endsWith('.json') && !f.endsWith('.with-analytics.json'))
      .map(f => path.join(statPath, f));
  } else if (fs.existsSync(statPath) && fs.lstatSync(statPath).isFile()) {
    files = [statPath];
  } else {
    // maybe comma-separated list
    files = inputArg.split(',').map(p => path.resolve(p)).filter(p => fs.existsSync(p));
  }

  if (!files.length) {
    console.error('No JSON files found.');
    process.exit(1);
  }

  if (!outDir) {
    if (files.length === 1) outDir = path.dirname(files[0]);
    else outDir = process.cwd();
  }
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const rollup = {
    generatedAt: new Date().toISOString(),
    projects: [],  // {id, file, perspectives:[], counts, analyticsPath}
  };

  // For matrices
  const projectTerms = new Map(); // id -> Set terms
  const perspectiveTermsByProject = new Map(); // id -> Map(perspective->Set)

  // Process each file
  for (const f of files) {
    const raw = fs.readFileSync(f, 'utf8');
    let data;
    try { data = JSON.parse(raw); }
    catch (e) { console.error('Failed to parse JSON:', f, e.message); continue; }

    const analytics = computePerspectiveAnalytics(data);
    const augmented = injectAnalyticsIntoData(data, analytics);

    const outPath = path.join(outDir, path.basename(f, '.json') + '.with-analytics.json');
    fs.writeFileSync(outPath, JSON.stringify(augmented, null, 2), 'utf8');

    const proj = collectProjectTerms(data);
    projectTerms.set(proj.projectId, proj.allTerms);
    perspectiveTermsByProject.set(proj.projectId, proj.perPerspective);

    rollup.projects.push({
      id: proj.projectId,
      file: f,
      perspectives: analytics.perspectives,
      counts: {
        photos: analytics.perPhoto.length,
        terms: proj.allTerms.size,
      },
      analyticsPath: outPath,
    });

    console.log('✅', path.basename(f), '→', path.basename(outPath));
  }

  // Build project vs project Jaccard (all terms)
  const projIds = Array.from(projectTerms.keys()).sort();
  const projMatrix = new Map(); // rowName -> Map(colName -> value)
  for (const A of projIds) {
    const row = new Map();
    for (const B of projIds) {
      const j = jaccardSets(projectTerms.get(A) || new Set(), projectTerms.get(B) || new Set());
      row.set(B, Number.isFinite(j) ? j.toFixed(4) : '');
    }
    projMatrix.set(A, row);
  }

  // Build per-perspective project vs project matrices
  // Gather all perspective names across projects
  const allPerspectiveNames = new Set();
  for (const pp of perspectiveTermsByProject.values()) {
    for (const name of pp.keys()) allPerspectiveNames.add(name);
  }
  const perPerspectiveMatrices = {};
  for (const pname of Array.from(allPerspectiveNames).sort()) {
    const mat = new Map();
    for (const A of projIds) {
      const row = new Map();
      const aTerms = perspectiveTermsByProject.get(A)?.get(pname) || new Set();
      for (const B of projIds) {
        const bTerms = perspectiveTermsByProject.get(B)?.get(pname) || new Set();
        const j = jaccardSets(aTerms, bTerms);
        row.set(B, Number.isFinite(j) ? j.toFixed(4) : '');
      }
      mat.set(A, row);
    }
    perPerspectiveMatrices[pname] = mat;
  }

  // Write rollup files
  const masterPath = path.join(outDir, 'master-analytics.json');
  fs.writeFileSync(masterPath, JSON.stringify(rollup, null, 2), 'utf8');

  const projCsvPath = path.join(outDir, 'matrix_projects.csv');
  fs.writeFileSync(projCsvPath, toCSV(projMatrix, projIds), 'utf8');

  // Per-perspective CSVs
  for (const [pname, mat] of Object.entries(perPerspectiveMatrices)) {
    const safe = pname.toLowerCase().replace(/[^a-z0-9\-]+/g, '_');
    const pCsvPath = path.join(outDir, `matrix_perspective_${safe}.csv`);
    fs.writeFileSync(pCsvPath, toCSV(mat, projIds), 'utf8');
  }

  console.log('📦 Wrote rollup:', masterPath);
  console.log('📊 Wrote matrix (projects):', projCsvPath);
  console.log('📊 Wrote per-perspective matrices for:', Array.from(allPerspectiveNames).join(', ') || '(none)');
}

main().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});

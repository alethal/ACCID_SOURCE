#!/usr/bin/env node
/**
 * augment-gallery-analytics.mjs
 * One-file CLI: precomputes Jaccard-based perspective analytics and writes augmented JSON.
 *
 * Usage:
 *   node augment-gallery-analytics.mjs path/to/gallery-data.json [output.json]
 *
 * If output is omitted, writes alongside input as <name>.with-analytics.json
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

// -------------------- utils --------------------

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

// -------------------- CLI --------------------

function printHelp() {
  console.log(`
Usage:
  node augment-gallery-analytics.mjs <input.json> [output.json]

Examples:
  node augment-gallery-analytics.mjs gallery-data.json
  node augment-gallery-analytics.mjs gallery-data.json gallery-data.with-analytics.json
`);
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    printHelp();
    process.exit(0);
  }

  const inPath = path.resolve(args[0]);
  const outPath = args[1]
    ? path.resolve(args[1])
    : defaultOutPath(inPath);

  if (!fs.existsSync(inPath)) {
    console.error('Input file not found:', inPath);
    process.exit(1);
  }

  const raw = fs.readFileSync(inPath, 'utf8');
  let data;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse JSON:', e.message);
    process.exit(1);
  }

  const analytics = computePerspectiveAnalytics(data);
  const augmented = injectAnalyticsIntoData(data, analytics);
  fs.writeFileSync(outPath, JSON.stringify(augmented, null, 2), 'utf8');

  console.log('✅ Wrote augmented file:', outPath);
  console.log('   Perspectives:', analytics.perspectives.join(', ') || '(none)');
  console.log('   Global pairs:', analytics.pairwiseGlobal.length);
  console.log('   Photos:', analytics.perPhoto.length);
}

function defaultOutPath(inPath) {
  const dir = path.dirname(inPath);
  const ext = path.extname(inPath);
  const base = path.basename(inPath, ext);
  return path.join(dir, `${base}.with-analytics${ext || '.json'}`);
}

main().catch(err => {
  console.error('Unexpected error:', err);
  process.exit(1);
});

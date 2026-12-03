/**
 * Mac Guardian Pro — Static Analysis & Code Inspector Helper
 * Inspects source files, CSS rules, Tailwind configs, and React component contracts.
 */

import fs from 'node:fs';
import path from 'node:path';

export const PROJECT_ROOT = path.resolve(import.meta.dirname, '../..');

export function getFileContent(relativePath) {
  const fullPath = path.join(PROJECT_ROOT, relativePath);
  if (!fs.existsSync(fullPath)) {
    return null;
  }
  return fs.readFileSync(fullPath, 'utf8');
}

export function fileExists(relativePath) {
  return fs.existsSync(path.join(PROJECT_ROOT, relativePath));
}

export function getAllSourceFiles(dir = 'src') {
  const fullDir = path.join(PROJECT_ROOT, dir);
  if (!fs.existsSync(fullDir)) return [];

  const results = [];
  function walk(current) {
    const list = fs.readdirSync(current);
    for (const item of list) {
      const p = path.join(current, item);
      const stat = fs.statSync(p);
      if (stat.isDirectory()) {
        walk(p);
      } else if (/\.(tsx|ts|jsx|js|css)$/.test(item)) {
        results.push(p);
      }
    }
  }
  walk(fullDir);
  return results;
}

export function scanForNeonGlows() {
  const files = getAllSourceFiles('src');
  const violations = [];

  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const rel = path.relative(PROJECT_ROOT, file);

    // Check .neon-glow-*
    const neonMatches = content.match(/neon-glow-[a-zA-Z0-9_-]+/g);
    if (neonMatches) {
      violations.push({
        file: rel,
        type: 'neon-glow-class',
        matches: [...new Set(neonMatches)],
      });
    }

    // Check arbitrary saturated glow shadows (cyan, emerald, rose, purple, sky halos)
    const saturatedGlows = content.match(/shadow-\[0_0_\d+px_rgba\((?:6,182,212|168,85,247|244,63,94|56,189,248|99,102,241|192,132,252)[^\]]*\)\]/g);
    if (saturatedGlows) {
      violations.push({
        file: rel,
        type: 'saturated-glow-shadow',
        matches: [...new Set(saturatedGlows)],
      });
    }
  }

  return violations;
}

export function countTotalSourceLines(dir = 'src') {
  const files = getAllSourceFiles(dir);
  let totalLines = 0;
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    totalLines += content.split('\n').length;
  }
  return totalLines;
}

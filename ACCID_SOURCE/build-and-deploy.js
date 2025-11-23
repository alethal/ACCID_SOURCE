#!/usr/bin/env node
// Universal build and deploy script for ACCID projects
// Usage: node build-and-deploy.js <project-path>
// Works with both React (Vite) and HTML projects

import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

const projectPath = process.argv[2];
if (!projectPath) {
  console.error("❌ Usage: node build-and-deploy.js <project-path>");
  process.exit(1);
}

const projectDir = path.resolve(projectPath);
const pid = path.basename(projectDir);

// For ACCID projects, create trip folder in data/ directory
// This matches the preview_root_for() function expectations
const dataDir = path.resolve("data");
const targetDir = path.join(dataDir, `${pid}_trip`);

async function exists(p) { 
  try { 
    await fs.access(p); 
    return true; 
  } catch { 
    return false; 
  } 
}

async function copyDir(src, dst) {
  if (typeof fs.cp === "function") {
    await fs.mkdir(dst, { recursive: true });
    await fs.cp(src, dst, { recursive: true });
    return;
  }
  // Fallback for older Node versions
  await fs.mkdir(dst, { recursive: true });
  for (const entry of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

function runCommand(command, args, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { 
      cwd, 
      stdio: 'inherit',
      shell: true 
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command failed with exit code ${code}`));
    });
  });
}

async function detectProjectType(projectDir) {
  const packageJsonPath = path.join(projectDir, 'package.json');
  const indexHtmlPath = path.join(projectDir, 'index.html');
  
  if (await exists(packageJsonPath)) {
    const packageJson = JSON.parse(await fs.readFile(packageJsonPath, 'utf8'));
    if (packageJson.scripts && packageJson.scripts.build) {
      return 'react';
    }
  }
  
  if (await exists(indexHtmlPath)) {
    return 'html';
  }
  
  // Check for gallery project (gallery-data.json)
  const galleryDataPath = path.join(projectDir, 'src', 'gallery-data.json');
  if (await exists(galleryDataPath)) {
    return 'gallery';
  }
  
  throw new Error('Unknown project type - no package.json with build script, index.html, or gallery-data.json found');
}

async function buildProject(projectDir, projectType) {
  if (projectType === 'react') {
    const distPath = path.join(projectDir, 'dist');
    if (await exists(distPath)) {
      console.log(`📦 Using existing dist folder...`);
      return distPath;
    }
    console.log(`🔨 Building ${projectType} project...`);
    await runCommand('npm', ['run', 'build'], projectDir);
    return distPath;
  } else if (projectType === 'html' || projectType === 'gallery') {
    // For HTML/Gallery projects: copy src/ to dist/ then return dist path
    const srcPath = path.join(projectDir, 'src');
    const distPath = path.join(projectDir, 'dist');
    
    if (!(await exists(srcPath))) {
      throw new Error(`Source directory not found: ${srcPath}. HTML/Gallery projects must have a src/ folder.`);
    }
    
    console.log(`🔨 Building ${projectType} project: copying src/ to dist/...`);
    
    // Clear dist folder first
    if (await exists(distPath)) {
      await fs.rm(distPath, { recursive: true, force: true });
    }
    
    // Copy src to dist
    await copyDir(srcPath, distPath);
    console.log(`✅ Copied ${srcPath} → ${distPath}`);
    
    return distPath;
  }
}

async function embedProjectJSON(targetDir, projectName) {
  // Embed project JSON into index.html for offline editing
  const projectJsonPath = path.join(dataDir, projectName, `${projectName}.json`);
  const indexHtmlPath = path.join(targetDir, 'index.html');

  if (!(await exists(projectJsonPath)) || !(await exists(indexHtmlPath))) {
    console.log('⚠️  Skipping JSON embedding: files not found');
    return;
  }

  try {
    const projectData = await fs.readFile(projectJsonPath, 'utf8');
    let html = await fs.readFile(indexHtmlPath, 'utf8');

    // Create embedded data script (similar to gallery export)
    const embeddedScript = `
    <script id="embedded-project-data">
    // EMBEDDED PROJECT DATA - Makes live editing work!
    window.ACCID_PROJECT_DATA = ${projectData};
    window.ACCID_PROJECT_NAME = "${projectName}";

    // Override any data loading to use embedded data
    window.loadProjectData = function() {
      return Promise.resolve(window.ACCID_PROJECT_DATA);
    };
    </script>
    `;

    // Inject at the start of <head> or before first <script>
    if (html.includes('<head>')) {
      html = html.replace('<head>', `<head>${embeddedScript}`);
    } else if (html.includes('<script>')) {
      html = html.replace('<script>', `${embeddedScript}<script>`);
    } else {
      // Fallback: add before </body>
      html = html.replace('</body>', `${embeddedScript}</body>`);
    }

    await fs.writeFile(indexHtmlPath, html, 'utf8');
    console.log('✅ Embedded project JSON into index.html');
  } catch (error) {
    console.log(`⚠️  Failed to embed JSON: ${error.message}`);
  }
}

async function deployProject(sourceDir, targetDir, projectType) {
  console.log(`🚀 Deploying to ${targetDir}...`);

  // Clear target directory first
  if (await exists(targetDir)) {
    await fs.rm(targetDir, { recursive: true, force: true });
  }

  // Both React and HTML/Gallery projects now provide a dist path
  // Copy the built/prepared dist folder to trip destination
  await copyDir(sourceDir, targetDir);
  console.log(`✅ Deployed ${sourceDir} → ${targetDir}`);
}

(async () => {
  try {
    if (!(await exists(projectDir))) {
      console.error(`❌ Project directory not found: ${projectDir}`);
      process.exit(1);
    }

    const projectType = await detectProjectType(projectDir);
    console.log(`📁 Detected ${projectType} project: ${pid}`);

    const sourceDir = await buildProject(projectDir, projectType);

    if (!(await exists(sourceDir))) {
      console.error(`❌ Build output not found at ${sourceDir}`);
      process.exit(1);
    }

    await deployProject(sourceDir, targetDir, projectType);

    // Embed project JSON for live editing capability
    await embedProjectJSON(targetDir, pid);

    console.log(`✅ Successfully deployed ${pid} to ${targetDir}`);

  } catch (error) {
    console.error(`❌ Error: ${error.message}`);
    process.exit(1);
  }
})();

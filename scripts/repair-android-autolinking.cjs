// SDK 54's Android Gradle parser requires Publication.version even when the
// configured buildFromSource option means a prebuilt artifact will not be used.
// Work around malformed publication descriptors only, retaining native sources.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = process.cwd();
const localBin = path.join(root, 'node_modules', '.bin', process.platform === 'win32' ? 'expo-modules-autolinking.cmd' : 'expo-modules-autolinking');
const resolve = () => JSON.parse(execFileSync(localBin, ['resolve', '--platform', 'android', '--json'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
const invalid = data => (data.modules || []).flatMap(m => (m.projects || []).filter(p => p.publication && (typeof p.publication.version !== 'string' || !p.publication.version.trim())).map(p => ({ module: m.packageName, project: p })));
const original = resolve();
const required = ['expo-camera', 'expo-secure-store', 'expo-local-authentication', 'expo-crypto'];
for (const name of required) {
  if (!original.modules.some(m => m.packageName === name && m.projects?.length)) throw new Error('Missing required native module: ' + name);
}
for (const {module, project} of invalid(original)) {
  const source = fs.realpathSync(project.sourceDir);
  const deps = fs.realpathSync(path.join(root, 'node_modules'));
  if (!source.startsWith(deps + path.sep)) throw new Error('Unexpected native source location: ' + source);
  if (!['build.gradle', 'build.gradle.kts'].some(name => fs.existsSync(path.join(source, name)))) throw new Error('No native source to build for ' + module);
  let repaired = false;
  for (let dir = source; dir.startsWith(deps + path.sep); dir = path.dirname(dir)) {
    const config = ['expo-module.config.json', 'unimodule.json'].map(name => path.join(dir, name)).find(file => fs.existsSync(file));
    if (!config) continue;
    const raw = JSON.parse(fs.readFileSync(config, 'utf8'));
    const android = raw.android;
    if (!android) continue;
    const candidates = [android, ...(android.projects || [])];
    for (const p of candidates) {
      if (!p.publication) continue;
      const projectPath = path.resolve(dir, p.path || 'android');
      if (!fs.existsSync(projectPath) || fs.realpathSync(projectPath) !== source) continue;
      // Do not invent an artifact version. Compile this exact installed module from source.
      delete p.publication;
      delete p.shouldUsePublicationScriptPath;
      repaired = true;
    }
    if (repaired) {
      fs.writeFileSync(config, JSON.stringify(raw, null, 2) + '\n');
      console.log('Removed invalid optional prebuilt publication metadata for ' + module + '; native source retained.');
      break;
    }
  }
  if (!repaired) throw new Error('Could not locate publication config for ' + module + ' / ' + project.name);
}
const result = resolve();
const remaining = invalid(result);
if (remaining.length) throw new Error('Invalid publication descriptors remain: ' + remaining.map(x => x.module).join(', '));
for (const name of required) {
  if (!result.modules.some(m => m.packageName === name && m.projects?.length)) throw new Error('Native module lost during repair: ' + name);
}
console.log('Android autolinking validated: ' + result.modules.length + ' modules; no incomplete publication descriptors.');

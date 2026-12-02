const assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const { execFileSync } = require('node:child_process');
const expected = {'expo':'54.0.36','expo-font':'14.0.12','expo-modules-core':'3.0.30','react-native':'0.81.5'};
for (const [name, version] of Object.entries(expected)) {
  const actual = require(name + '/package.json').version;
  assert.equal(actual, version, name + ' does not match SDK 54');
  console.log(name + ': ' + actual);
}
const expoRequire = createRequire(require.resolve('expo/package.json'));
assert.equal(expoRequire('expo-font/package.json').version, expected['expo-font']);
const fontPath = require.resolve('expo-font/package.json');
const bin = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const tree = JSON.parse(execFileSync(bin, ['ls','expo-font','--all','--json'], {encoding:'utf8',shell:process.platform === 'win32'}));
function verifyTree(node) {
  for (const [name, value] of Object.entries(node.dependencies || {})) {
    if (name === 'expo-font') assert.equal(value.version, expected['expo-font'], 'Unexpected transitive expo-font');
    verifyTree(value);
  }
}
verifyTree(tree);
console.log('SDK 54 native dependency validation passed.');

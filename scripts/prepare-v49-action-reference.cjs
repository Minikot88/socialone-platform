const { hash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');

const [sourceFile, outputFile] = process.argv.slice(2);
if (!sourceFile || !outputFile) {
  throw new Error('Usage: node scripts/prepare-v49-action-reference.cjs <original-reference-bundle> <new-local-bundle>');
}

const source = readFileSync(sourceFile);
const knownBundle = '140c158212ef9e1cdfc84136d62951f5a543fc7946e1a28c12e7a8bd379427ac';
if (hash('sha256', source) !== knownBundle) throw new Error('The V49 reference bundle revision does not match');

const text = source.toString('utf8');
const start = text.indexOf(' function cart(){');
const end = text.indexOf(' const option=', start);
if (start < 0 || end <= start) throw new Error('The V49 cart renderer was not found');

const cart = text.slice(start, end);
const invalidRead = /\bo\.items\.some\(/g;
if (Array.from(cart.matchAll(invalidRead)).length !== 2) throw new Error('The two expected V49 cart lookups were not found');
const candidate = text.slice(0, start) + cart.replace(invalidRead, 'state.cart.some(') + text.slice(end);

writeFileSync(outputFile, candidate, { flag: 'wx' });
console.log(hash('sha256', candidate));

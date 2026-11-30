// Exporta el catálogo real para contrastarlo con las semillas del diseño SQL.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/app/agenda/catalogo.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const sandbox = { exports: {} };
vm.runInNewContext(compiled, sandbox);
process.stdout.write(JSON.stringify({
  profesionales: sandbox.exports.PROFESIONALES,
  prestaciones: sandbox.exports.PRESTACIONES,
}) + '\n');

// Genera un archivo autocontenido de la misma API para Railway Functions (Bun).
// No incorpora dependencias, secretos ni una segunda implementación de las rutas.
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const raiz = path.resolve(__dirname, '..');
const backend = path.join(raiz, 'backend');
const lock = JSON.parse(fs.readFileSync(path.join(backend, 'package-lock.json'), 'utf8'));
const packages = ['express', 'cors', 'helmet', 'express-rate-limit', 'pg'];
const versions = Object.fromEntries(packages.map(name => [name, lock.packages['node_modules/' + name].version]));
async function main() {
  const result = await esbuild.build({
    stdin: { contents: fs.readFileSync(path.join(backend, 'src/server.mjs'), 'utf8'), resolveDir: path.join(backend, 'src'), sourcefile: 'railway-entry.mjs' },
    bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', packages: 'external',
    plugins: [{ name: 'recursos-y-versiones', setup(build) {
      build.onResolve({ filter: /^(express|cors|helmet|express-rate-limit|pg)$/ }, args => ({ path: args.path + '@' + versions[args.path], external: true }));
      build.onLoad({ filter: /[\\/]backend[\\/]src[\\/]app\.mjs$/ }, args => {
        let contents = fs.readFileSync(args.path, 'utf8');
        contents = contents.replace("import { readFile } from 'node:fs/promises';", '');
        contents = contents.replace("await readFile(new URL('./schema.sql', import.meta.url), 'utf8')", () => JSON.stringify(fs.readFileSync(path.join(backend, 'src/schema.sql'), 'utf8')));
        contents = contents.replace("JSON.parse(await readFile(new URL('./catalog.json', import.meta.url), 'utf8'))", () => fs.readFileSync(path.join(backend, 'src/catalog.json'), 'utf8'));
        return { contents, loader: 'js', resolveDir: path.dirname(args.path) };
      });
    } }],
  });
  const code = '// Generado por scripts/compilar-funcion-railway.cjs. Editar backend/src y regenerar.\n' + result.outputFiles[0].text;
  const output = path.join(backend, 'railway-function.ts');
  fs.writeFileSync(output, code);
  console.log('Railway Function generada desde la API: ' + code.length + ' caracteres.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });

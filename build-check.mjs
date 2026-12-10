// Temporary build verification harness.
// The local Windows security policy blocks esbuild.exe (a false positive), so
// this build uses TypeScript's own transpiler inside Vite instead of esbuild.
import path from 'node:path';
import ts from 'typescript';
import { build } from 'vite';

const tsPlugin = {
  name: 'kora-ts-transpile',
  enforce: 'pre',
  transform(code, id) {
    if (!/\.(ts|tsx|jsx)$/.test(id) || id.includes('node_modules')) return null;
    const result = ts.transpileModule(code, {
      // TypeScript picks JSX parsing from the extension; treat .jsx as .tsx.
      fileName: id.replace(/\.jsx$/, '.tsx'),
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        isolatedModules: true,
      },
    });
    return { code: result.outputText, map: null };
  },
};

const root = process.cwd();

await build({
  configFile: false,
  root,
  resolve: {
    alias: { '@': path.resolve(root, 'src') },
  },
  plugins: [tsPlugin],
  esbuild: false,
  build: {
    outDir: 'dist-check',
    emptyOutDir: true,
    minify: false,
    cssMinify: false,
    sourcemap: false,
  },
});

console.log('BUILD OK');

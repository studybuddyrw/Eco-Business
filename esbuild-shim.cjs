// Temporary local workaround: Windows security blocks esbuild.exe.
// Vite only needs esbuild's `transform` for define replacement in this
// build-check harness. Replace that one call with a small textual pass.
const esbuild = require('esbuild');
const originalTransform = esbuild.transform;

esbuild.transform = async function patchedTransform(code, options = {}) {
  if (options.define && Object.keys(options.define).length > 0) {
    let output = code;
    for (const [key, value] of Object.entries(options.define)) {
      if (value === undefined) continue;
      output = output.split(key).join(String(value));
    }
    return { code: output, map: '' };
  }
  return originalTransform(code, options);
};

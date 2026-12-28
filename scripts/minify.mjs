import fs from "node:fs";
import path from "node:path";
import { transform } from "lightningcss";
import { rolldown } from "rolldown";

const siteDir = path.resolve("site");

// Minify CSS with Lightning CSS
const cssSrc = fs.readFileSync(path.join(siteDir, "styles.css"));
const cssOut = transform({
  filename: "styles.css",
  code: cssSrc,
  minify: true,
});
fs.writeFileSync(path.join(siteDir, "styles.min.css"), cssOut.code);
console.log(`styles.min.css: ${cssSrc.length} -> ${cssOut.code.length} bytes`);

// Minify JS files with Rolldown
for (const file of ["tt.js", "app.js", "webmcp.js"]) {
  const inputPath = path.join(siteDir, file);
  const outName = file.replace(/\.js$/, ".min.js");
  const outPath = path.join(siteDir, outName);
  const bundle = await rolldown({ input: inputPath });
  const { output } = await bundle.generate({
    format: "iife",
    minify: true,
  });
  await bundle.close();
  const code = output[0].code;
  fs.writeFileSync(outPath, code, "utf8");
  const srcLen = fs.statSync(inputPath).size;
  console.log(`${outName}: ${srcLen} -> ${Buffer.byteLength(code, "utf8")} bytes`);
}

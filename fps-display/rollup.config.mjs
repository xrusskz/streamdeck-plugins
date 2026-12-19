import commonjs from "@rollup/plugin-commonjs";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import typescript from "@rollup/plugin-typescript";
import terser from "@rollup/plugin-terser";

const PLUGIN_FOLDER = "com.bubuka.fpsdisplay.sdPlugin";

const config = {
  input: "src/plugin.ts",
  output: {
    file: `${PLUGIN_FOLDER}/bin/plugin.js`,
    format: "cjs",
    exports: "named",
    sourcemap: true,
  },
  plugins: [nodeResolve({ browser: false }), commonjs(), typescript(), terser()],
};

export default config;

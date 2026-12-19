import commonjs from "@rollup/plugin-commonjs";
import nodeResolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";

const isWatching = !!process.env.ROLLUP_WATCH;
const sdPlugin = "com.bubuka.statuswot.sdPlugin";

/**
 * Сборка плагина: src/*.js (ESM) → com.bubuka.statuswot.sdPlugin/bin/plugin.js.
 * @elgato/streamdeck упаковывается в бандл, поэтому у пользователя нет
 * внешних зависимостей — только встроенный в Stream Deck Node.js.
 * @type {import('rollup').RollupOptions}
 */
const config = {
	input: "src/plugin.js",
	output: {
		file: `${sdPlugin}/bin/plugin.js`,
		format: "module",
		sourcemap: isWatching
	},
	plugins: [
		{
			name: "watch-externals",
			buildStart() {
				this.addWatchFile(`${sdPlugin}/manifest.json`);
			}
		},
		nodeResolve({
			browser: false,
			exportConditions: ["node"],
			preferBuiltins: true
		}),
		commonjs(),
		!isWatching && terser(),
		{
			// Node.js должен считать bin/plugin.js ES-модулем
			name: "emit-module-package-file",
			generateBundle() {
				this.emitFile({ fileName: "package.json", source: `{ "type": "module" }\n`, type: "asset" });
			}
		}
	]
};

export default config;

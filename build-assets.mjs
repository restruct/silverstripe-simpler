// Builds client/dist with Vite (replaces laravel-mix, 2026-12). Run it through package.json:
//   yarn build   minified, no source maps (what gets committed; `yarn production` is the same)
//   yarn dev     unminified, with inline source maps
//   yarn watch   as dev, rebuilding on change
//
// Why a script and not a vite.config file: a classic (non-module) script must be built as an IIFE,
// and Rolldown builds an IIFE from ONE entry only ("multiple inputs are not supported when
// output.codeSplitting is false"). So every bundle is its own build, and the styles are another.
// Vite's JS API runs them one after another from one shared config; `vite build` on the command
// line can only run one. (Same shape as restruct/silverstripe-admintweaks and -cookiebar.)
//
// Output names and paths are the ones laravel-mix produced (webpack.mix.js + webpack.mix.modal.js),
// because PHP and YAML load them by plain path (_config/config.yml, AdminExtension, HeadRequirements
// import map, GridFieldModalButton) and composer extra.expose publishes client/dist.
// So: no hashes, explicit file names, no manifest, and client/dist is never emptied.
import { build } from 'vite';
import { copyFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const args = process.argv.slice(2);
const watch = args.includes('--watch');
const dev = watch || args.includes('--dev');

// The admin provides jQuery as a global only (no ES module), so `import jQuery from 'jquery'` is
// resolved to client/src/js/jquery-shim.js (= window.jQuery) and inlined, in BOTH bundles. In the
// ES-module bundle an external would become `import ... from 'jquery'`, which the import map does not
// provide; see the shim for the full story. The Bootstrap 4 modal plugin imports 'jquery' too.
const alias = {
    'jquery': root + 'client/src/js/jquery-shim.js',
};

// Files copied as they are, not bundled (mix.copy before):
// - Vue 3's browser ES builds, served through the import map (AdminExtension / HeadRequirements),
//   so developers can `import { createApp } from 'vue'` in their own ES modules and templates;
// - the classic-script modal loader (#15): bundling would turn its native dynamic import() into
//   the bundler's own chunk loading. See the file.
const copies = {
    'node_modules/vue/dist/vue.esm-browser.js': 'client/dist/js/vue.esm-browser.js',
    'node_modules/vue/dist/vue.esm-browser.prod.js': 'client/dist/js/vue.esm-browser.prod.js',
    'client/src/js/simpler-modal-loader.js': 'client/dist/js/simpler-modal-loader.js',
};
const copyFiles = {
    name: 'simpler:copy-files',
    buildStart() {
        // So `yarn watch` re-copies the loader when it changes (it is not in any module graph)
        this.addWatchFile(root + 'client/src/js/simpler-modal-loader.js');
    },
    async closeBundle() {
        await mkdir(root + 'client/dist/js', { recursive: true });
        for (const [from, to] of Object.entries(copies)) {
            await copyFile(root + from, root + to);
        }
    },
};

// One entry per output file; the key is the output file name (without extension)
const parts = [
    {
        // Styles (mix.sass): styles/simpler-silverstripe.css
        input: { 'simpler-silverstripe': 'client/src/styles/simpler-silverstripe.scss' },
    },
    {
        // Core bundle, always loaded (_config/config.yml), a regular <script>: DOM events, React
        // mount events, window.simpler. An IIFE whose externals are read from the admin's window
        // globals, as webpack's `externals` did (names as in @silverstripe/webpack-config js/externals.js).
        input: { 'simpler-silverstripe': 'client/src/js/simpler-silverstripe.js' },
        format: 'iife',
        globals: {
            'react': 'React',
            'react-dom': 'ReactDom',
            'lib/Injector': 'Injector',
        },
    },
    {
        // Modal bundle (opt-in), loaded as <script type="module">: Bootstrap 4 AND 5 modal + Vue 3
        // modal app. An ES module, so 'vue' stays a bare `import ... from 'vue'` that the page's
        // import map resolves (webpack: externals { vue: 'vue' } with an ES-module library output).
        input: { 'simpler-modal': 'client/src/js/simpler-modal.js' },
        format: 'es',
        external: ['vue'],
        plugins: [copyFiles],
        // Bootstrap's dist files are UMD: webpack handled their `define.amd` branch inside its bundle,
        // Rolldown would leave it live and call any AMD loader on the page. Keep them CommonJS.
        define: { 'define.amd': 'false' },
    },
];

const config = (part) => ({
    // Everything is configured here; do not pick up a vite.config file
    configFile: false,
    root,
    mode: dev ? 'development' : 'production',
    // Relative URLs in the CSS, as mix's setResourceRoot('../') gave (the styles have none today)
    base: './',
    // No public/ dir: nothing besides the build output is copied into client/dist
    publicDir: false,
    plugins: part.plugins ?? [],
    define: part.define ?? {},
    resolve: { alias },
    css: {
        preprocessorOptions: {
            scss: {
                quietDeps: true,
            },
        },
    },
    build: {
        outDir: 'client/dist',
        // client/dist holds every part's output and the copied files; a part must never wipe another's
        emptyOutDir: false,
        // `build` is minified without source maps (as `mix --production` was); `dev` is not
        // minified and inlines its source maps, so no stray .map files land in client/dist
        minify: !dev,
        cssMinify: !dev,
        sourcemap: dev ? 'inline' : false,
        // Keep one CSS file per entry, never inlined into JS
        cssCodeSplit: true,
        assetsInlineLimit: 0,
        // Browser floor for the JS and (through cssTarget, which follows target) the CSS minifier.
        // Vite 8's default (chrome111/safari16.4) would rewrite media queries to range syntax,
        // `(width>=576px)`, which Safari before 16.4 ignores. This list is Vite 6's default ("modules").
        target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari14'],
        watch: watch ? {} : null,
        rolldownOptions: {
            input: part.input,
            external: part.external ?? Object.keys(part.globals ?? {}),
            // simpler-silverstripe.js has JSX in a .js file (the React Form wrapper), which the old
            // .babelrc (@babel/preset-react) compiled. Parse .js as JSX and emit React.createElement
            // (classic runtime): the automatic runtime would import react/jsx-runtime, which the
            // admin does not provide as a global.
            moduleTypes: { '.js': 'jsx' },
            transform: { jsx: { runtime: 'classic' } },
            output: {
                format: part.format ?? 'es',
                globals: part.globals,
                entryFileNames: 'js/[name].js',
                assetFileNames: 'styles/[name][extname]',
                // Vite drops licence comments when it minifies; keep them (Bootstrap's MIT notices).
                // webpack moved them to *.LICENSE.txt, this keeps them in the file itself
                comments: { legal: true },
            },
        },
    },
});

for (const part of parts) {
    await build(config(part));
}

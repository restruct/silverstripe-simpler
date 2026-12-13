// Simpler Silverstripe - classic-script loader for the modal module (#15)
//
// simpler-modal.js is an ES module (it imports Vue through the import map). On a full CMS page load
// AdminExtension::requireModal() adds it as <script type="module">. But when the screen that needs
// it is reached through CMS navigation (menu, tab, breadcrumb: pjax), the admin's jquery.ondemand
// loads the response's X-Include-JS scripts with $.ajax({dataType: 'script'}), i.e. as CLASSIC
// scripts, and a module evaluated that way throws "Cannot use import statement outside a module".
// So for AJAX requests requireModal() adds this file instead: plain classic code that imports the
// module with a dynamic import(), which classic scripts may use.
//
// Not bundled on purpose (build-assets.mjs copies it as-is; webpack.mix.modal.js did before): a bundler
// would turn the import() into its own chunk loading. Keep it ES5-plus-import() and self-contained.
//
// Its own URL is unknown here (ondemand evaluates the code inline), so the module URL comes from
// the core bundle, which records it on the first page load (window.simpler.modalUrl).
(function () {
    var simpler = window.simpler;
    // Already on the page (full page load, or simpler_include_modal), or already being loaded
    if (!simpler || simpler.modal || simpler.modalLoading) {
        return;
    }
    if (!simpler.modalUrl) {
        console.error('[Simpler] Cannot load the modal: simpler-silverstripe.js did not record its URL (window.simpler.modalUrl).');
        return;
    }
    // A data-simpler-modal button can be on screen, and clicked, before the import below has
    // finished: only the module registers the click handler, so such a click was lost (#31).
    // Hold the last one and replay it once the module is there. Cleared when the import fails, so
    // a broken load does not leave a listener behind that swallows every click.
    var pendingButton = null;
    var holdEarlyClick = function (e) {
        var btn = e.target && e.target.closest ? e.target.closest('[data-simpler-modal]') : null;
        // Once the module has loaded, its own handler takes the click
        if (!btn || simpler.modal) {
            return;
        }
        e.preventDefault();
        pendingButton = btn;
    };
    document.addEventListener('click', holdEarlyClick);

    simpler.modalLoading = import(simpler.modalUrl).then(function () {
        document.removeEventListener('click', holdEarlyClick);
        // Replay only when the button is still on the page (another navigation may have replaced it)
        if (pendingButton && document.contains(pendingButton)) {
            pendingButton.click();
        }
        pendingButton = null;
    }).catch(function (err) {
        document.removeEventListener('click', holdEarlyClick);
        pendingButton = null;
        // Let a later navigation try again
        simpler.modalLoading = null;
        console.error('[Simpler] Loading the modal failed:', err);
    });
})();

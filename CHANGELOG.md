# Changelog

## 1.0.8 (2026-12-13)

### Fixed

- **A modal button clicked right after CMS navigation opened nothing** (#31). When the screen is
  reached through CMS navigation, `simpler-modal-loader.js` imports the modal module after the
  grid is already on screen, and only the module registers the click handler: a click before the
  import finished was lost (on a slow connection the first visit could take seconds). The loader
  now holds such a click and replays it once the module has loaded. This was also why the #15
  browser spec failed once on CI; a new spec delays the import to make the window certain.

## 1.0.7 (2026-12-13)

### Fixed

- **SS6: `SimplerModalExemptAction` no longer fatals** when the form's request handler holds no
  request and it falls back to the current controller: that path called `Controller::has_curr()`,
  which Silverstripe 6 removed (#32). It now uses the same guarded call as `Session` and
  `AdminExtension`.
- **SS6 admin: the modal's header close button shows its X again** (#33). The SS6 admin CSS turns off
  Bootstrap's background X inside `.modal-header` and draws it with a `.btn__icon.font-icon-cancel`
  child, which the Bootstrap 5 button now has (hidden on Bootstrap 4, which keeps its `&times;`).

## 1.0.6 (2026-12-10)

### Security

- **Vue 3.5.26 to 3.5.46** (`package.json` pins it exactly, because the shipped
  `client/dist/js/vue.esm-browser*.js` copies are that version). Clears GHSA-g2v6-rqmx-r4w6
  (`@vue/server-renderer`, XSS in server-side rendering, fixed in 3.5.42). The browser builds this
  module ships carry no server renderer, so the CMS was not exposed; the advisory was in `yarn.lock`.

### Changed

- **The front-end build moved from Laravel Mix (webpack) to Vite** (`build-assets.mjs`, Vite 8). Same
  files at the same paths in `client/dist`; the core bundle and the modal behave the same (browser
  suite and `yarn test` on both admins). Laravel Mix 6 kept about 150 build-time advisories in
  `yarn.lock` that only leaving it clears; the lock now has none from the build tooling. The jsdom
  test dependency's `ws` moved to 8.23.0 for the same reason.
- The built JS is no longer transpiled to ES5 classes (target: es2020 / Chrome 87 / Firefox 78 /
  Safari 14, which every supported CMS browser meets), and the Bootstrap licence notices are kept
  inside `simpler-modal.js` instead of a separate `simpler-modal.js.LICENSE.txt`.
- `client/dist/mix-manifest.json` is gone (nothing read it). `yarn run dev` is now one unminified
  build; watch mode is `yarn run watch`.

## 0.3.8 (2026-12-10, `v0` line, Silverstripe 4 and 5)

The same build move (Laravel Mix to Vite, same `client/dist` files) and the same Vue update
(3.5.26 to 3.5.46, GHSA-g2v6-rqmx-r4w6, including the shipped `vue.esm-browser*.js`) as 1.0.6.

## 1.0.5 (2026-11-09)

### Fixed

- **Two modal button labels were Dutch in every CMS language** (#24, also reported as #9): the
  cancel button of `GridFieldToolbarModalAction`'s form modal (`Annuleren`) and the default close
  button text of `GridFieldModalButton` (`Sluiten`). They now go through `_t()` with English
  defaults, `Cancel` and `Close`, and the new `lang/nl.yml` keeps the Dutch for a Dutch CMS
  (`lang/en.yml` added alongside). Entities: `Restruct\Silverstripe\Simpler\GridFieldToolbarModalAction.CANCEL`
  and `Restruct\Silverstripe\Simpler\GridFieldModalButton.CLOSE`.

### Changed

- **English (and any non-Dutch) admins now see `Close`** on a `GridFieldModalButton` modal that
  never called `setCloseButtonText()`, where they saw `Sluiten`. Call `setCloseButtonText()` to
  keep a fixed text. New `getCloseButtonText()` returns the text in use. The protected
  `$closeButtonText` defaults to `''` (meaning: the translated default) instead of `'Sluiten'`.

## 1.0.4 (2026-11-02)

### Removed

- **The Entwine handler of the old `EditProtectedTextField`** (#26). The field has been a Vue module
  for a while, but the core bundle (`simpler-silverstripe.js`) still matched its
  `.edit-protected-field` class and bound an `input` listener that toggled classes on a cancel button
  the Vue template does not have. It did nothing, but it ran on every such field and would have started
  interfering had the Vue template ever used a `.cancel-btn` class. The core bundle is about 0.8 KB
  smaller. The unused Entwine template `bak_EditProtectedTextField_Entwine.ss` is gone from
  `templates/` as well (it was in the template manifest). The field works as before.

## 1.0.3 (2026-10-08)

### Fixed

- **Static modal options were ignored on Silverstripe 5** (#8). The Bootstrap 4 jQuery plugin reads
  its options only when it creates the modal instance, and the module never recreated it: a modal
  opened with `static: true` still closed on Escape and on a backdrop click if any modal had been
  opened before, and even on its first opening when `bodyHtml` was set before `show` (the `bodyHtml`
  watcher's `handleUpdate` created the instance with the default options). This included
  `data-simpler-modal` buttons with `static: true`. The Bootstrap 4 adapter now applies each
  opening's options to the instance, and no longer calls `handleUpdate` before the modal was first
  shown. Silverstripe 6 (Bootstrap 5) was not affected.
- **`EditProtectedTextField`'s buttons did not join the input on Silverstripe 6** (#10). The template
  wraps them in `.input-group-append`, which Bootstrap 5 dropped, so on SS6 the button kept its rounded
  left corners and did not stretch to the input's height. The module stylesheet now styles the wrapper
  on both majors (same markup); on SS5 it also stops the cancel button sitting 1px further over the
  input than the edit button.
- **`Session` helpers kept the first request's session for the rest of the process** (#7). In a
  long-running process (queue runner, worker, worker-mode runtime, a test making several requests)
  every later request read and wrote that first session. The session is now resolved from the current
  request on every call.
  Without a current controller (a shutdown function, a queued job run after the request, middleware
  after the delegate) the helpers keep working as before: they use the request registered with the
  Injector if it has a session, and otherwise the session they used last. On Silverstripe 5 that
  check raises no "No current controller available" warning.

## 1.0.2 (2026-10-07)

### Fixed

- **`SimplerModalAction` failed on Silverstripe 5 when the edit form had a dropdown without an empty
  option** (#18). The modal posts only its own fields to the edit form's URL, so the edit form was
  validated against data that lacked all of its fields: an `Enum` dropdown failed ("(none) is not a
  valid option") and the record method never ran. A `RequiredFields` validator on the record failed the
  same way on Silverstripe 5 and 6. The action now adds a hidden, validation-exempt stand-in button
  (`SimplerModalExemptAction`, which renders nothing) to the edit form, so a submit from the modal skips
  the edit form's validation. The record method gets the modal's data only and the edit form is not
  saved, as before. Other `doCustomAction` buttons, and the regular save, are validated as before.

## 1.0.1 (2026-10-07)

### Fixed

- **`GridFieldToggleFieldButton::setConfirmMessage()` never asked for confirmation** (#14). The message
  only reached a `data-confirm` attribute that nothing read, so every toggle with a confirm message
  (including `GridFieldToggleIsActiveButton`'s default "Are you sure?") ran straight away. The core
  bundle now asks with `confirm()` and stops the click when it is declined, for the plain column
  button and for the item in the row's action menu.
- **`GridFieldToolbarModalAction` fataled without `lekoala/silverstripe-pure-modal`** (#13). It loaded
  its requirements through `SimplerModalField`, which only exists when pure-modal (a suggest) is
  installed, so any GridField carrying a toolbar action returned a 500 ("Class SimplerModalField not
  found"). It now calls `AdminExtension` directly, like `GridFieldModalButton`.
- **`EditProtectedTextField` broke on Silverstripe 6 when the value was empty (null)** (#16). The template
  wrote the value as `$Value.JSON.RAW`, which renders nothing for null on Silverstripe 6, so the inline
  module (`const originalValue = ;`) did not parse and the field showed raw Vue attributes. The value
  now comes from `EditProtectedTextField::getValueJSON()`, always a JSON string (null becomes `""`,
  which on Silverstripe 5 used to render as `null`).
- **The GridField toolbar form modal stayed on "Processing..." after a fast response** (#17). The progress
  indicator started 50 ms after the request was sent, so a response within those 50 ms was lost: the
  modal never closed and the GridField never reloaded (the action itself had run). The indicator now
  starts before the request; only attaching the progress bar waits for the modal body to render.
- **The modal did not work when the CMS screen was reached through CMS navigation** (#15). The modal
  module arrived through the AJAX response's `X-Include-JS` header, which the admin evaluates as a
  classic script ("Cannot use import statement outside a module"), and it only built itself on
  `DOMContentLoaded`, long gone by then. During an AJAX request `AdminExtension::requireModal()` now
  adds `simpler-modal-loader.js`, a classic script that `import()`s the module, and the module builds
  itself at once when the page has already loaded. Full page loads are unchanged. Projects that load
  the module with their own `Requirements::javascript(..., ['type' => 'module'])` should call
  `AdminExtension::requireModal()` instead (README section 3).

## 1.0.0 (2026-09-25)

**One release line for Silverstripe 5 and 6.** Until now the Silverstripe 5 work lived on the `ss5`
branch (tags `0.3.x`, `silverstripe/framework ^4 || ^5`) and an untagged Silverstripe 6 port on
`main`. The two lines are merged: `1.x` requires `silverstripe/framework ^5 || ^6` and PHP `^8.1`.
Silverstripe 4 is no longer supported; projects on it can stay on the `0.x` tags.
Upgrade guide: [UPGRADING.md](UPGRADING.md).

**Waiting on this release:** `restruct/silverstripe-shortcodable` (5.1.0, Silverstripe 5 and 6)
requires `restruct/silverstripe-simpler ~0.2 || ^1`. The `0.x` tags only allow Silverstripe 4 and 5,
so on Silverstripe 6 shortcodable cannot be installed until this 1.0.0 is tagged. Tag simpler first,
then shortcodable.

### Changed

- **The modal bundle carries both Bootstrap majors.** The CMS ships Bootstrap 4 CSS on Silverstripe 5
  and Bootstrap 5 CSS on Silverstripe 6, and the modal JS has to match. `simpler-modal.js` now bundles
  the Bootstrap 4 jQuery plugin (exactly as in `0.3.x`) and the Bootstrap 5 modal, and picks one at
  runtime from the page's CSS. On Silverstripe 5, `$.fn.modal` is the Bootstrap 4 plugin as before.
  The bundle grew from ~22kb to ~42kb (compared with `0.3.7`).
- `simpler-modal.js` **requires jQuery** (as a global), and now says so. It carried a "no jQuery, fall
  back to Bootstrap 5" guard that could never run: the bundle's top-level Bootstrap 4 import throws
  without jQuery before it is reached. The guard is removed (kept commented out in the source); both
  admins ship jQuery, so nothing changes on Silverstripe 5 or 6.
- **Dismissing the modal** goes through a `data-simpler-dismiss` attribute, and Bootstrap's own
  `data-dismiss="modal"` / `data-bs-dismiss="modal"` are honoured on both majors. Before, HTML written
  for one major did not close the modal on the other (the GridField toolbar form's cancel button used
  `data-dismiss`, which the Silverstripe 6 port did not handle).
- The modal's header close button follows the CSS: `.close` with `&times;` on Bootstrap 4,
  `.btn-close` on Bootstrap 5.
- **`GridFieldModalButton` markup:** the row button no longer carries the `action` class and is wrapped
  in `<span class="action">` (see Fixed, #5). The module's own stylesheet follows
  (`.grid-field td > .action > .btn[data-simpler-modal]`); project CSS or JS that targeted
  `.action.btn[data-simpler-modal]` must be updated.
- Bootstrap-version-specific utility classes are emitted in both spellings where the module renders
  them: `mr-2 me-2` (GridFieldToolbarModalAction cancel button), `rounded-right rounded-end`
  (EditProtectedTextField).
- **Yarn only:** `package-lock.json` is removed; `yarn.lock` is the one lockfile (CI and the README
  already build with yarn). Rebuild the client bundles with `yarn install --frozen-lockfile` and
  `yarn production`.
- `SimplerModalField::setButtonIcon(?string $buttonIcon = null, ...)`: explicit nullable type (the
  implicit form is deprecated in PHP 8.4). Same accepted values.

### Fixed

- **Security: `SimplerModalAction` output its button title unescaped** (`$ButtonTitle.RAW`). A title
  built from record data (e.g. `'Translate ' . $record->Title`) could inject markup or script into
  the CMS. The title is now escaped (`$ButtonTitle.XML`). Titles that contained HTML on purpose now
  show it as text; see [UPGRADING.md](UPGRADING.md).
- **`GridFieldModalButton` reloaded the whole GridField on every click** (#5). silverstripe/admin binds
  `.grid-field .action:button` to an AJAX GridField reload, and the default button classes included
  `action`, so each click reloaded the grid before the modal opened.
- README documented `Session::clearAll()`; the method is `Session::clear_all()`.
- The `AdminExtension` docblock named the config key `simpler_skip_import_map_check`; the key that is
  read is `skip_import_map_check` on `AdminExtension`.

### Added (from the 0.3.x line, now also on Silverstripe 6)

- `GridFieldToolbarModalAction`, `GridFieldModalButton`, `GridFieldToggleFieldButton`,
  `GridFieldToggleIsActiveButton`; `setModalTitle()` and icon prefixes (`'ss'`, `'bs'`, `false`) on
  `SimplerModalField` / `SimplerModalAction`; the progress indicator and AJAX submit for GridField
  modal forms, including error display and the `X-Reload` header.

### Tests and CI

- Behavioural PHPUnit tests (85 tests) run on Silverstripe 5 (PHPUnit 9) and 6 (PHPUnit 11): a real CMS
  request proves the import map, the core bundle and the opt-in modal load; the modal field/action
  config and rendered buttons; the GridField components against real records; HeadRequirements and
  the Session helpers.
- `phpunit.xml.dist` is now a template for a host project (copy it to the host root; the header says
  how to run it on each major). The old file pointed at SQLite3, which is not required, and could not
  run from the module root anyway.
- `tests/js/modal-smoke.mjs` (`yarn test`) checks the modal's Bootstrap 4 and Bootstrap 5 paths in
  jsdom.
- GitHub Actions: one job per supported Silverstripe major, a PHP lint job (fails on compile-time
  deprecations too), and a client job that rebuilds `client/dist` and fails if it is out of date.

## 0.3.7 and earlier

Released from the `ss5` branch for Silverstripe 4 and 5; see the git history of that branch.

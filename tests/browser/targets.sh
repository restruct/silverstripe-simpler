# Browser-test targets for this module, sourced by the shared runner
# (~/Sites/0_ss-mods-maintenance/tools/browser/run.sh) and by .github/workflows/browser-tests.yml.
# Plain bash assignments only. CI tests only the targets with an empty SS<n>_SRC_REF (= this
# checkout).
# Ports are assigned in ~/Sites/0_ss-mods-maintenance/tools/browser/PORTS.md; take new ones there.

BROWSER_PACKAGE="restruct/silverstripe-simpler"

# This branch (v0, 0.3.x) requires framework ^4 || ^5. SS5 only: Silverstripe 4 is end of life and
# not installable with Composer's advisory blocking on (a standing rule), so it is not a target.
# main (1.x) tests its own SS5 and SS6 code with its own copy of these specs; this copy tests the
# 0.3.x code on SS5. Same package and target as main, so the same port.
BROWSER_TARGETS="ss5"

# Specs: main's core.spec.ts only, as it is (core bundle, DOM events, the Vue import map), as a smoke
# test. main's edit-protected, modal, puremodal, toggle and toolbar specs were run against this line
# on 2026-12-10 and fail here on 1.x fixes and markup this line does not have (#5, #8, #10, #14, #15,
# #17); they fail the same way on 0.3.7, before the Vite build, so they are not a regression of it.

SS5_RECIPE="^5"
SS5_PHP="8.3"
SS5_PORT="8901"
SS5_SRC_REF=""

# SimplerModalField / SimplerModalAction extend lekoala/silverstripe-pure-modal, which the module only
# suggests, and SimplerModalAction posts through lekoala/silverstripe-cms-actions (doCustomAction),
# which pure-modal only suggests. The fixture's "puremodal" tab needs both.
SS5_EXTRA_REQUIRE="lekoala/silverstripe-pure-modal:^1.2 lekoala/silverstripe-cms-actions:^1.7"

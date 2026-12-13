<?php

namespace Restruct\Silverstripe\Simpler\Tests;

use Restruct\Silverstripe\Simpler\SimplerModalExemptAction;
use SilverStripe\Control\Controller;
use SilverStripe\Control\HTTPRequest;
use SilverStripe\Control\Session;
use SilverStripe\Dev\SapphireTest;

/**
 * Issue #32: SimplerModalExemptAction::getCurrentRequest() falls back to the current controller when
 * the form's request handler holds no request. That fallback called Controller::has_curr(), which is
 * gone on Silverstripe 6, so it fataled there. These tests reach the fallback with a stand-in that has
 * no form at all, which needs neither pure-modal nor cms-actions.
 */
class SimplerModalExemptActionTest extends SapphireTest
{
    public function testFallbackReadsTheCurrentControllersRequest(): void
    {
        $request = new HTTPRequest('POST', 'admin/x', [], ['action_doCustomAction' => ['doThing' => '1']]);
        $request->setSession(new Session([]));
        $controller = Controller::create();
        $controller->setRequest($request);
        $controller->pushCurrent();
        try {
            $this->assertTrue(SimplerModalExemptAction::create('doThing')->getValidationExempt());
            $this->assertFalse(SimplerModalExemptAction::create('doOther')->getValidationExempt());
        } finally {
            $controller->popCurrent();
        }
    }

    public function testFallbackWithoutAnyControllerIsNotExempt(): void
    {
        # No controller pushed by this test; pop any the test runner left so the stack is empty.
        $popped = [];
        while ($current = $this->currentControllerOrNull()) {
            $current->popCurrent();
            $popped[] = $current;
        }
        try {
            $this->assertFalse(SimplerModalExemptAction::create('doThing')->getValidationExempt());
        } finally {
            # Restore the stack in its original order.
            foreach (array_reverse($popped) as $controller) {
                $controller->pushCurrent();
            }
        }
    }

    /**
     * The current controller without SS5's "No current controller available" warning.
     */
    private function currentControllerOrNull(): ?Controller
    {
        if (method_exists(Controller::class, 'has_curr') && !Controller::has_curr()) {
            return null;
        }
        return Controller::curr();
    }
}

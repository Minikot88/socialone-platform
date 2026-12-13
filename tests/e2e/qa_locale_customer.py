"""Read-only locale checks for the signed-in QA customer dashboard."""

from playwright.sync_api import Page, expect


def inspect_customer(page: Page, messages: dict[str, dict[str, str]]) -> dict[str, bool]:
    customer = messages['customer']
    dashboard = page.locator('main .customer-dashboard')
    metrics = dashboard.locator('.customer-metrics')
    checks = {
        'dashboard': dashboard.get_by_role('heading', name=customer['dashboard'], level=1, exact=True),
        'orders': metrics.get_by_text(customer['orders'], exact=True),
        'unread': metrics.get_by_text(customer['unread'], exact=True),
        'announcements': dashboard.get_by_role('heading', name=customer['announcements'], level=2, exact=True),
    }
    results = dict.fromkeys(checks, False)
    try:
        expect(dashboard).to_be_visible(timeout=10_000)
    except AssertionError:
        return results

    for key, locator in checks.items():
        try:
            expect(locator).to_be_visible(timeout=1_000)
        except AssertionError:
            continue
        results[key] = True
    return results

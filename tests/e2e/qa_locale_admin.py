"""Read-only locale checks for the signed-in QA Admin Center."""

from playwright.sync_api import Page, expect


def inspect_admin(page: Page, messages: dict) -> dict[str, bool]:
    """Check the default dashboard using the selected locale's messages."""
    admin = messages['adminCenter']
    header = page.locator('header.admin-title')
    panel = page.locator('.business-admin-panel')
    checks = {
        'admin_title': header.get_by_role('heading', level=1, name=admin['title'], exact=True),
        'admin_subtitle': header.get_by_text(admin['subtitle'], exact=True),
        'admin_dashboard_heading': panel.get_by_role(
            'heading', level=2, name=admin['menu']['dashboard'], exact=True,
        ),
        'admin_catalog_metric_label': panel.locator('.admin-metrics').get_by_text(
            admin['metrics']['catalog'], exact=True,
        ),
    }
    for locator in checks.values():
        expect(locator).to_be_visible(timeout=10_000)
    return dict.fromkeys(checks, True)

"""Business settings, provider operations and analytics UI checks for isolated QA."""

import re

from sqlalchemy import text

from scripts.qa_runtime import ORIGIN

ADMIN = ORIGIN + "/v4/en/admin"


def _read_settings(engine):
    with engine.connect() as db:
        row = (
            db.execute(
                text("SELECT settings,revision FROM business_settings WHERE id=1")
            )
            .mappings()
            .one()
        )
        return dict(row)


def _read_update_audit(engine, revision, actor_id):
    with engine.connect() as db:
        row = (
            db.execute(
                text("""SELECT id,actor_id,previous_revision,revision,action,
            previous_settings,next_settings FROM business_settings_audit
            WHERE revision=:revision AND actor_id=CAST(:actor AS bigint) AND action='update'"""),
                {"revision": revision, "actor": str(actor_id)},
            )
            .mappings()
            .first()
        )
        return dict(row) if row else None


def _read_rollback_audit(engine, rollback_of, revision, actor_id):
    with engine.connect() as db:
        row = (
            db.execute(
                text("""SELECT id,actor_id,previous_revision,revision,action,rollback_of
            FROM business_settings_audit WHERE rollback_of=:audit AND revision=:revision
            AND actor_id=CAST(:actor AS bigint) AND action='rollback'"""),
                {"audit": rollback_of, "revision": revision, "actor": str(actor_id)},
            )
            .mappings()
            .first()
        )
        return dict(row) if row else None


def run(ctx, engine, admin_id):
    """Exercise read-only admin views and a guarded, audited QA settings round trip.

    `ctx` must be the authenticated, isolated QA Playwright context supplied by the
    coordinator. This function performs no provider operations or order actions.
    """
    result = {
        "provider_operations": {"status": "NOT_VERIFIED"},
        "analytics_reports": {"status": "NOT_VERIFIED"},
        "business_settings": {"status": "NOT_VERIFIED"},
    }
    page = ctx.new_page()
    initial = None
    update_audit = None
    changed_revision = None
    change_attempted = False
    try:
        # Provider state and history are rendered by the Admin Center control.
        page.goto(ADMIN + "?section=operations", wait_until="domcontentloaded")
        provider_panel = page.locator(
            'section[aria-labelledby="provider-operations-title"]'
        )
        provider_panel.wait_for(state="visible", timeout=15000)
        page.get_by_text(
            "ข้อมูลนี้อ่านจากระบบในเครื่อง ไม่มีการเรียก Provider สด", exact=True
        ).wait_for(timeout=15000)
        providers = provider_panel.locator("article").filter(has_text="Credential")
        provider_count = providers.count()
        history_items = provider_panel.locator("article ul").evaluate_all(
            "lists => lists.reduce((sum, list) => sum + list.querySelectorAll('li').length, 0)"
        )
        result["provider_operations"] = {
            "status": "PASS" if provider_count >= 2 else "PARTIAL",
            "providers_rendered": provider_count,
            "history_rows_rendered": history_items,
            "local_read_only_notice": True,
            "live_calls": False,
        }

        # Analytics reports are read-only. The specialized center shows source
        # class, supported aggregates, unavailable metrics, and CSV export; the
        # detailed filter/comparison/download interaction is checked by the
        # coordinator's dedicated Playwright case.
        page.goto(ADMIN + "?section=reports", wait_until="domcontentloaded")
        report_panel = page.locator(".analytics-center")
        report_panel.wait_for(state="visible", timeout=15000)
        page.wait_for_function(
            """() => {
          const panel = document.querySelector('.analytics-center');
          return panel && panel.getAttribute('aria-busy') !== 'true';
        }""",
            timeout=15000,
        )
        row_count = report_panel.locator("tbody tr").count()
        empty = report_panel.get_by_role("status").count() > 0
        source_class = report_panel.locator('[data-testid="source-class"]').inner_text()
        export_ready = report_panel.locator('[data-testid="export-csv"]').is_visible()
        unavailable = report_panel.locator("#analytics-unavailable-heading").is_visible()
        result["analytics_reports"] = {
            "status": "PASS" if "QA_FIXTURE" in source_class and export_ready and unavailable else "PARTIAL",
            "rows_rendered": row_count,
            "empty_state": empty,
            "csv_download": "covered by dedicated Browser case" if export_ready else False,
            "source_class": "QA_FIXTURE" if "QA_FIXTURE" in source_class else "unexpected",
            "unavailable_metrics_visible": unavailable,
            "data_values_recorded": False,
        }

        # Guard against overwriting concurrent settings edits. Only perform the
        # explicitly authorized non-cash change from 1 to 2, with rollback in finally.
        initial = _read_settings(engine)
        current_settings = initial["settings"]
        result["business_settings"] = {
            "status": "NOT_VERIFIED",
            "initial_revision": int(initial["revision"]),
            "initial_checkin_points": current_settings.get("checkin_points"),
        }
        if int(initial["revision"]) < 1 or current_settings.get("checkin_points") != 1:
            result["business_settings"].update(
                status="SKIPPED",
                reason="Initial value/revision did not match the guarded QA precondition.",
            )
            return result

        page.goto(ADMIN + "?section=business", wait_until="domcontentloaded")
        panel = page.locator("section.business-settings")
        panel.wait_for(state="visible", timeout=15000)
        panel.locator("header p").filter(
            has_text="Revision " + str(initial["revision"]) + " ·"
        ).wait_for()
        revision_text = panel.locator("header p").inner_text()
        revision_match = re.search(r"\bRevision\s+(\d+)\b", revision_text)
        if not revision_match or int(revision_match.group(1)) != int(
            initial["revision"]
        ):
            result["business_settings"].update(
                status="SKIPPED",
                reason="UI revision changed after the guarded baseline read.",
            )
            return result
        point_input = page.get_by_label("Points per completed check-in")
        page.wait_for_function(
            """() => {
          const input = [...document.querySelectorAll('input')].find(el => el.closest('label')?.textContent.includes('Points per completed check-in'));
          return input && input.value === '1';
        }""",
            timeout=15000,
        )
        point_input.fill("2")
        panel.get_by_role("button", name="Preview changes").click()
        preview = page.get_by_role("region", name="Business settings preview")
        preview.wait_for(state="visible", timeout=10000)
        preview_text = preview.inner_text()
        if "checkin_points: 1 → 2" not in preview_text:
            result["business_settings"].update(status="FAIL", preview_confirmed=False)
            return result
        preview.get_by_role("checkbox").check()
        change_attempted = True
        preview.get_by_role("button", name="Confirm and save").click()
        panel.get_by_role("status").filter(
            has_text="Settings saved and audit recorded."
        ).wait_for(timeout=15000)

        after_update = _read_settings(engine)
        changed_revision = int(after_update["revision"])
        update_audit = _read_update_audit(engine, changed_revision, admin_id)
        update_valid = (
            changed_revision == int(initial["revision"]) + 1
            and after_update["settings"].get("checkin_points") == 2
            and update_audit is not None
            and update_audit["previous_revision"] == int(initial["revision"])
            and update_audit["previous_settings"].get("checkin_points") == 1
            and update_audit["next_settings"].get("checkin_points") == 2
        )
        result["business_settings"].update(
            {
                "update_verified": bool(update_valid),
                "updated_revision": changed_revision,
                "audit_recorded": update_audit is not None,
            }
        )
        if not update_valid:
            result["business_settings"]["status"] = "FAIL"
            return result

        # Roll back only the exact revision written by this actor; the finally block
        # repeats this guarded check if an intermediate UI or verification step fails.
        result["business_settings"]["status"] = "PASS"
        return result
    except Exception as exc:  # noqa: BLE001 - persist only sanitized evidence and continue independent cases
        # Do not serialize exception text because browser/API errors can include URLs
        # or other environment-specific details. The parent gets a stable failure code.
        import traceback

        result["diagnostic"] = {
            "status": "FAIL",
            "exception": type(exc).__name__,
            "lines": [
                f.lineno
                for f in traceback.extract_tb(exc.__traceback__)
                if f.filename.endswith("control_business.py")
            ],
        }
        return result
    finally:
        if initial is not None and change_attempted:
            try:
                current = _read_settings(engine)
                if changed_revision is None:
                    changed_revision = int(current["revision"])
                if (
                    update_audit is None
                    and changed_revision == int(initial["revision"]) + 1
                ):
                    update_audit = _read_update_audit(
                        engine, changed_revision, admin_id
                    )
                safe_to_rollback = (
                    update_audit is not None
                    and int(current["revision"]) == changed_revision
                    and current["settings"].get("checkin_points") == 2
                    and str(update_audit["actor_id"]) == str(admin_id)
                    and update_audit["previous_revision"] == int(initial["revision"])
                    and update_audit["previous_settings"] == initial["settings"]
                    and update_audit["next_settings"].get("checkin_points") == 2
                )
                if safe_to_rollback:
                    page.goto(
                        ADMIN + "?section=business", wait_until="domcontentloaded"
                    )
                    panel = page.locator("section.business-settings")
                    panel.wait_for(state="visible", timeout=15000)
                    select = panel.get_by_label("Restore a previous revision")
                    select.select_option(str(update_audit["id"]))
                    panel.get_by_label("Confirm restoration", exact=False).check()
                    panel.get_by_role(
                        "button", name="Restore selected settings"
                    ).click()
                    panel.get_by_role("status").filter(
                        has_text="Previous settings restored as a new audited revision."
                    ).wait_for(timeout=15000)
                    restored = _read_settings(engine)
                    rollback_audit = _read_rollback_audit(
                        engine, update_audit["id"], int(restored["revision"]), admin_id
                    )
                    rollback_valid = (
                        restored["settings"] == initial["settings"]
                        and int(restored["revision"]) == changed_revision + 1
                        and rollback_audit is not None
                    )
                    result["business_settings"].update(
                        {
                            "rollback_verified": bool(rollback_valid),
                            "final_revision": int(restored["revision"]),
                            "status": "PASS"
                            if rollback_valid
                            and result["business_settings"].get("update_verified")
                            else "FAIL",
                        }
                    )
                else:
                    result["business_settings"].update(
                        status="PARTIAL",
                        rollback_verified=False,
                        rollback_skipped="Current revision/value/actor changed; preserving the concurrent state.",
                    )
            except Exception as rollback_error:  # noqa: BLE001 - report failed restoration without secret-bearing output
                result["business_settings"].update(
                    status="FAIL",
                    rollback_verified=False,
                    rollback_error=type(rollback_error).__name__,
                )
        page.close()

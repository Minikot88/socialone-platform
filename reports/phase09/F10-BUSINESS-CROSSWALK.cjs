// Curated operations group related evidence cases; they do not assert a complete action denominator.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const actions = JSON.parse(fs.readFileSync(path.join(__dirname, 'V49-ACTION-ACCEPTANCE.json'))).actions;
const rules = [
  [/STATUS-RETRY|RETRY-VERIFY|CONSUMED-CONTINUE/, 'status-or-challenge-recovery'],
  [/STATUS-DETAIL|STATUS-HELP/, 'inspect-owned-order-status'],
  [/SIGN-IN|LOCAL-RETURN|ACCOUNT-FALLBACK|STORE-RETURN/, 'authenticate-and-return'],
  [/WALLET-RETRY/, 'read-wallet-retry'], [/CONTACT-RETRY/, 'read-listing-contact'],
  [/REPORT-DRAFT-RETRY/, 'submit-listing-report'], [/OWNER-HISTORY|ORDER-SEARCH|LOCALIZED-TRACKING/, 'read-owned-history'],
  [/SETTING-VERSION|SETTING-DENIED/, 'edit-settings-with-version-and-grant'],
  [/F08-37-.*RESET/, 'reset-profile-drafts'], [/F08-37-INVALID-PHONE/, 'validate-profile'],
  [/STOREFRONT-24-/, 'compare-gear'], [/STOREFRONT-22-/, 'browse-and-filter-gear'], [/F08-06-.*(SEARCH-SORT|RESET)/, 'filter-and-reset-catalog'], [/SERVER-VALIDATION|SERVER-REGION/, 'validate-game-server'],
  [/SAME-SEARCH-RETRY/, 'retry-owned-history-search'], [/CATEGORY-RECOVERY/, 'recover-catalog-categories'],
  [/OFFER-RETRY/, 'read-gear-offers'], [/EN-MFA-HANDOFF/, 'sign-in-mfa-handoff'],
  [/LOCALE-RETRY|PUBLISHED-FALLBACK/, 'read-localized-policy'],
  [/F08-50-/, 'manage-order-history-query'], [/F08-37-.*PROFILE/, 'edit-profile'],
  [/F08-37-.*PREFERENCES/, 'edit-preferences'], [/RECEIPT/, 'access-owned-receipt'],
  [/STOREFRONT-31|^STOREFRONT-31/, 'request-password-recovery'],
  [/SERVER-ORDER|CARRY-FILTERS|COMPARE-SELECTION/, 'browse-and-compare-gear'],
  [/SOCIAL-13|SOCIAL-14/, 'browse-social-catalog'], [/SOCIAL-15/, 'inspect-social-package'],
  [/ACCOUNT-39/, 'clear-recently-viewed'], [/UTILITY-107|UTILITY-108/, 'search-utility-catalog'],
  [/STATUS-105/, 'recover-offline-navigation'], [/PUBLIC-03/, 'filter-activities'],
  [/PUBLIC-01/, 'search-storefront'], [/PUBLIC-04/, 'read-activity-detail'],
  [/PUBLIC-55|PUBLIC-57|PUBLIC-59/, 'read-published-detail'],
  [/REFUND-53/, 'inspect-owned-refund-history'], [/PUBLIC-54|PUBLIC-56|PUBLIC-58/, 'browse-published-content'],
  [/ADMIN-77/, 'read-provider-balance-with-grants'], [/PRICING|88-STATUS/, 'change-pricing-rule-status'],
];
const csv = rows => rows.map(r => r.map(v => '"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')+'\n';
const rows = [['business_key','action_id','screen_id','role','state','classification','historical_result','receipt','receipt_sha256','test','current_verification']];
const keys = new Set(); let unclassified = 0;
for (const a of actions) {
  const operation = rules.find(([pattern]) => pattern.test(a.actionId))?.[1];
  if (!operation) unclassified++;
  const key = operation ? `${a.screenId}:${operation}` : '';
  if (key) keys.add(key);
  rows.push([key,a.actionId,a.screenId,a.role,a.preconditions,operation?'CURATED_WORKFLOW_GROUP':'UNCLASSIFIED',a.result,
    a.evidence?.receipt,a.evidence?.receiptSha256,a.evidence?.test,'HISTORICAL_SCOPE_ONLY']);
}
// Current source tests are references, not new execution results.
const supplemental = [
  [37,'edit-profile','Customer','edit/reset/invalid telephone/expired session','phase09-profile-actions.spec.ts'],
  [50,'manage-order-history-query','Customer','search/filter/pagination/retry/expired session','phase09-order-history-filter.spec.ts'],
  [89,'read-financial-overview','Finance authorized/denied','currency totals/denied/read retry','phase09-admin-financial-overview.spec.ts'],
  [96,'edit-seo-locale','Admin','active/deactivated locale and default','phase09-admin-seo-locales.spec.ts'],
  [82,'review-social-service','Admin authorized/denied','review/publish/version conflict/uncertain write','phase09-qa-social-service-approval.spec.ts'],
];
for (const [screen, operation, role, state, file] of supplemental) {
  const source = 'tests/e2e/' + file;
  const digest = createHash('sha256').update(fs.readFileSync(path.join(root,source))).digest('hex');
  const key = `${screen}:${operation}`;
  keys.add(key);
  rows.push([key, 'SOURCE-'+screen, screen, role, state, 'SOURCE_TEST_REFERENCE', 'NOT_EXECUTED_BY_GENERATOR',
    source, digest, '', 'SOURCE_PRESENT_EXECUTION_NOT_ASSERTED']);
}
fs.writeFileSync(path.join(__dirname,'F10-BUSINESS-CROSSWALK.csv'),csv(rows));
console.log(JSON.stringify({ retainedCases:actions.length, curatedScreenWorkflowGroups:keys.size, unclassifiedCases:unclassified }));

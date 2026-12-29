// Legacy checkpoints only know when the snapshot began. Use that lower bound
// rather than claiming resumed details were fetched again at persistence time.
export function rexzyObservation(detail, startedAt, now = Date.now()) {
  const observed = detail.observedAtMs ?? startedAt;
  if (!Number.isSafeInteger(startedAt) || !Number.isSafeInteger(observed) ||
      startedAt <= 0 || observed < startedAt || observed > now || now - observed > 86_400_000) {
    throw new Error('Invalid or expired Rexzy detail observation');
  }
  return new Date(observed);
}

export function shouldRecordRexzyPrice(current, observedAt, changed, stagedReplay) {
  if (stagedReplay) {
    if (!current || changed) throw new Error('Staged Rexzy price lacks a verified matching observation');
    return false;
  }
  if (!(observedAt instanceof Date) || !Number.isFinite(observedAt.getTime())) throw new Error('Missing Rexzy observation');
  if (!current) return true;
  const delta = observedAt.getTime() - current.observed_at.getTime();
  if (delta < 0 || (delta === 0 && changed)) {
    throw new Error('Rexzy price conflicts with an existing observation');
  }
  return delta > 0;
}

export function finalizeStagedRexzy(prisma, accountId, apply) {
  return prisma.$transaction(async tx => {
    // Read committed takes the first snapshot of the staged rows after the
    // account lock has been acquired, including a writer we just waited for.
    await tx.$executeRawUnsafe('SELECT pg_advisory_xact_lock(hashtext($1))', `socialone-provider-catalog:rexzy:${accountId}`);
    const lastRun = await tx.integrationProviderSyncRuns.findFirst({
      where: { provider_account_id: accountId, sync_type: 'catalog', status: 'succeeded', complete_snapshot: true },
      orderBy: { finished_at: 'desc' }, select: { id: true, finished_at: true, items_seen: true },
    });
    if (!lastRun?.finished_at) throw new Error('No successful Rexzy catalog snapshot is available to finalize');
    const staged = await tx.integrationProviderProducts.findMany({
      where: { provider_account_id: accountId, last_seen_run_id: lastRun.id },
      orderBy: { external_product_id: 'asc' }, select: { external_product_id: true, name: true, source_payload_redacted: true },
    });
    if (!staged.length || staged.length !== lastRun.items_seen) throw new Error('Incomplete staged Rexzy snapshot');
    const snapshot = staged.map(item => ({ external_product_id: item.external_product_id, name: item.name, payload: item.source_payload_redacted }));
    const result = await apply(tx, accountId, lastRun.id, snapshot, true);
    return { source_sync_run_id: lastRun.id, provider_products: snapshot.length, source_finished_at: lastRun.finished_at, ...result };
  }, { isolationLevel: 'ReadCommitted', maxWait: 5000, timeout: 120000 });
}

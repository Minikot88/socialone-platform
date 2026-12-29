export function isTransactionWriteConflict(error: unknown) {
  const prismaError = error as { code?: string; meta?: { driverAdapterError?: { cause?: { kind?: string } } } } | null | undefined;
  return prismaError?.code === 'P2034' || (
    prismaError?.code === 'P2010' && prismaError.meta?.driverAdapterError?.cause?.kind === 'TransactionWriteConflict'
  );
}

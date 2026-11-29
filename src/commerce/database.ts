import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { Payload, PayloadRequest } from "payload";

type Transaction = Pick<PostgresAdapter["drizzle"], "execute">;

export function transactionDatabase(payload: Payload, transactionID: string | number) {
  const session = payload.db.sessions?.[String(transactionID)];
  if (!session) throw new Error("A PostgreSQL transaction is required");
  return session.db as Transaction;
}

export async function withCommerceTransaction<T>(
  payload: Payload,
  operation: (db: Transaction, req: Partial<PayloadRequest>) => Promise<T>,
) {
  const transactionID = await payload.db.beginTransaction();
  if (transactionID == null) throw new Error("A PostgreSQL transaction is required");

  try {
    const result = await operation(transactionDatabase(payload, transactionID), { transactionID });
    await payload.db.commitTransaction(transactionID);
    return result;
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID);
    throw error;
  }
}

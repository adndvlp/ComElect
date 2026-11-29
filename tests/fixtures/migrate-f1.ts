import { getPayload } from "payload";
import config from "../../payload.config";
import { migrations } from "../../src/migrations";

try {
  const last = migrations.findIndex(({ name }) => name === "20261129_comelect_checkout");
  if (last < 0) throw new Error("The historical F1 migration is missing.");
  const payload = await getPayload({ config });
  type Input = NonNullable<Parameters<typeof payload.db.migrate>[0]>;
  await payload.db.migrate({ migrations: migrations.slice(0, last + 1) as Input["migrations"] });
  // The adapter retains a connection for the lifetime of this isolated subprocess.
  process.exit(0);
} catch (error) {
  console.error(error);
  process.exit(1);
}

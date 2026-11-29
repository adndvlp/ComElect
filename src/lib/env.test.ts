import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("example environment", () => {
  const example = readFileSync(".env.example", "utf8");

  it("documents the default catalog mode and leaves secrets empty", () => {
    expect(example).toMatch(/^STORAGE_DRIVER=local$/m);
    expect(example).toMatch(/^PAYMENT_PROVIDER=none$/m);
    for (const key of ["PAYLOAD_SECRET", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "SMTP_URL", "S3_SECRET_ACCESS_KEY", "POSTGRES_PASSWORD"]) {
      expect(example).toMatch(new RegExp(`^${key}=$`, "m"));
    }
  });
});

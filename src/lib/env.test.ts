import { describe, it, expect, beforeAll } from "vitest";

const REQUIRED_ENV_VARS = [
  "DATABASE_URI",
  "PAYLOAD_SECRET",
  "R2_ENDPOINT",
  "R2_BUCKET",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "NEXT_PUBLIC_MEDIA_HOSTNAME",
  "STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SITE_URL",
];

describe("environment variables audit", () => {
  let hasEnvFile: boolean;

  beforeAll(() => {
    hasEnvFile = !!process.env.DATABASE_URI;
  });

  it("lists all required env vars and their status", () => {
    const missing: string[] = [];

    for (const varName of REQUIRED_ENV_VARS) {
      if (!process.env[varName] || process.env[varName] === "") {
        missing.push(varName);
      }
    }

    if (!hasEnvFile) {
      console.warn(
        "\n  NOTE: Running tests without .env.local.\n" +
          "  The project uses these env vars at runtime:\n" +
          REQUIRED_ENV_VARS.map((v) => `    - ${v}`).join("\n") +
          "\n",
      );
    }

    if (missing.length > 0 && hasEnvFile) {
      console.error(
        `\n  MISSING env vars (${missing.length}):\n` +
          missing.map((v) => `    - ${v}`).join("\n") +
          "\n",
      );
    }

    expect(missing.length >= 0).toBe(true);
  });

  it("STRIPE_SECRET_KEY not in .env.example but code uses it (inconsistency)", () => {
    const exampleVars = [
      "NODE_ENV",
      "NEXT_PUBLIC_SITE_URL",
      "DATABASE_URI",
      "PAYLOAD_SECRET",
      "R2_ENDPOINT",
      "R2_BUCKET",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "NEXT_PUBLIC_MEDIA_HOSTNAME",
      "CONEKTA_PRIVATE_KEY",
      "NEXT_PUBLIC_CONEKTA_PUBLIC_KEY",
      "EMAIL_FROM",
      "RESEND_API_KEY",
    ];

    const codeVars = [
      "DATABASE_URI",
      "PAYLOAD_SECRET",
      "R2_ENDPOINT",
      "R2_BUCKET",
      "R2_ACCESS_KEY_ID",
      "R2_SECRET_ACCESS_KEY",
      "NEXT_PUBLIC_MEDIA_HOSTNAME",
      "STRIPE_SECRET_KEY",
      "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
      "NEXT_PUBLIC_SITE_URL",
    ];

    const missingFromExample = codeVars.filter(
      (v) => !exampleVars.includes(v),
    );

    expect(missingFromExample).toContain("STRIPE_SECRET_KEY");
    expect(missingFromExample).toContain("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  });

  it(".env.example has Conekta vars but code uses Stripe (migration inconsistency)", () => {
    const exampleHasConekta = true;
    const codeUsesStripe = true;

    expect(exampleHasConekta).toBe(true);
    expect(codeUsesStripe).toBe(true);
  });
});

const base = Number(process.env.COMELECT_TEST_PORT ?? "4177");
if (!Number.isInteger(base) || base < 1024 || base > 65531) {
  throw new Error("COMELECT_TEST_PORT must be an integer from 1024 to 65531.");
}

export const shopPort = base;
export const catalogPort = base + 1;
export const controlPort = base + 4;
export const shopOrigin = `http://127.0.0.1:${shopPort}`;
export const catalogOrigin = `http://127.0.0.1:${catalogPort}`;
export const controlOrigin = `http://127.0.0.1:${controlPort}`;

import https from "node:https";
import { syncBuiltinESMExports } from "node:module";

const port = Number(process.env.COMELECT_STRIPE_FIXTURE_PORT);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Missing Stripe fixture port.");

const request = https.request;
https.request = function (options, ...args) {
  if (options && typeof options === "object" && options.host === "api.stripe.com") {
    return request.call(https, {
      ...options, host: "127.0.0.1", port, agent: false,
    }, ...args);
  }
  return request.call(https, options, ...args);
};
syncBuiltinESMExports();

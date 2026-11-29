import { getPayload } from "payload";
import config from "@/payload.config";
import { readJSON, respond } from "@/src/commerce/http";
import { findTrackedOrder, trackingInput } from "@/src/commerce/tracking";

export async function POST(request: Request) {
  return respond(async () => {
    const { token } = await readJSON(request, trackingInput, 2048);
    return Response.json(await findTrackedOrder(await getPayload({ config }), token));
  });
}

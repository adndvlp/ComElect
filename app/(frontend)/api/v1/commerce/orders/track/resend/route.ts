import { getPayload } from "payload";
import config from "@/payload.config";
import { readJSON, respond } from "@/src/commerce/http";
import { requestTracking, resendInput } from "@/src/commerce/tracking";

export async function POST(request: Request) {
  return respond(async () => {
    const data = await readJSON(request, resendInput, 2048);
    await requestTracking(await getPayload({ config }), data);
    return Response.json({ accepted: true }, { status: 202 });
  });
}

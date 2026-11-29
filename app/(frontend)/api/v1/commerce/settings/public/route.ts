import { respond } from "@/src/commerce/http";
import { getStoreSettings } from "@/src/storefront/server";

export async function GET() {
  return respond(async () => Response.json(await getStoreSettings()));
}

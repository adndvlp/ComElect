/* THIS IS A NEXT.JS FILE - DO NOT RENAME OR MOVE */
import config from "@payload-config";
import {
  REST_DELETE,
  REST_GET,
  REST_PATCH,
  REST_POST,
} from "@payloadcms/next/routes";

export const GET = REST_GET(config);
export const DELETE = REST_DELETE(config);
export const PATCH = REST_PATCH(config);

const payloadPost = REST_POST(config);
const cookieAuthRoutes = new Set(["first-register", "refresh-token", "reset-password"]);

export async function POST(request: Request, context: { params: Promise<{ slug: string[] }> }) {
  const [collection, action] = (await context.params).slug;
  const response = await payloadPost(request, context);
  if (collection !== "users" || !cookieAuthRoutes.has(action) || !response.ok) return response;

  const data = await response.json();
  delete data.token;
  delete data.refreshedToken;
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  headers.set("Cache-Control", "no-store");
  return Response.json(data, { status: response.status, headers });
}

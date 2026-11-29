import { getPayload } from "payload";
import config from "@/payload.config";
import { PUBLIC_REGISTRATION } from "@/src/commerce/bootstrap";
import { CommerceError, readJSON, respond } from "@/src/commerce/http";
import { registrationInput } from "@/src/commerce/inputs";

export async function POST(request: Request) {
  return respond(async () => {
    const data = await readJSON(request, registrationInput, 4096);
    const payload = await getPayload({ config });
    const admins = await payload.count({ collection: "users", where: { role: { equals: "admin" } } });
    if (!admins.totalDocs) throw new CommerceError(503, "store_setup_required", "La tienda está en instalación.");

    const accounts = await payload.count({ collection: "users", where: { email: { equals: data.email } } });
    if (accounts.totalDocs) throw new CommerceError(409, "account_exists", "Este email ya está registrado.");

    const user = await payload.create({
      collection: "users", context: { [PUBLIC_REGISTRATION]: true }, overrideAccess: true,
      data: { ...data, role: "customer" },
      select: { email: true, firstName: true, lastName: true },
    });
    return Response.json({ success: true, user }, { status: 201 });
  });
}

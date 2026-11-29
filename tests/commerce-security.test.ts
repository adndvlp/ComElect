import type { PayloadRequest } from "payload";
import { describe, expect, it } from "vitest";
import { Orders } from "@/src/payload/collections/Orders";
import { Products } from "@/src/payload/collections/Products";
import { Users } from "@/src/payload/collections/Users";
import { SiteSettings } from "@/src/payload/globals/SiteSettings";
import { registrationInput } from "@/src/commerce/inputs";

function request(role?: string) {
  return { user: role ? { id: 7, role, collection: "users" } : null } as PayloadRequest;
}

describe("commerce authorization", () => {
  it("only accepts the public fields of a customer registration", () => {
    expect(registrationInput.parse({
      firstName: "Ana", lastName: "López", email: "ANA@example.com",
      password: "safe-password", role: "admin", stripeCustomerId: "cus_example",
    })).toEqual({
      firstName: "Ana", lastName: "López", email: "ana@example.com", password: "safe-password",
    });
  });

  it("reserves generated user creation and role changes for administrators", async () => {
    expect(await Users.access?.create?.({ req: request() })).toBe(false);
    expect(await Users.access?.create?.({ req: request("customer") })).toBe(false);
    expect(await Users.access?.create?.({ req: request("admin") })).toBe(true);
    const role = Users.fields.find((field) => "name" in field && field.name === "role");
    if (!role || !("access" in role)) throw new Error("Role access is missing");
    expect(await role.access?.update?.({ req: request("customer") })).toBe(false);
    expect(await role.access?.update?.({ req: request("admin") })).toBe(true);
  });

  it("keeps payment status out of direct updates and order creation server-only", async () => {
    expect(await Orders.access?.create?.({ req: request("admin") })).toBe(false);
    const status = Orders.fields.find((field) => "name" in field && field.name === "paymentStatus");
    if (!status || !("access" in status)) throw new Error("Payment status access is missing");
    expect(await status.access?.update?.({ req: request("admin") })).toBe(false);
  });

  it("lets customers see only active products and keeps settings writes admin-only", async () => {
    expect(await Products.access?.read?.({ req: request() })).toEqual({ isActive: { equals: true } });
    expect(await Products.access?.read?.({ req: request("editor") })).toBe(true);
    expect(await SiteSettings.access?.update?.({ req: request("customer") })).toBe(false);
    expect(await SiteSettings.access?.update?.({ req: request("admin") })).toBe(true);
  });
});

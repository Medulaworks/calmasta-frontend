import { afterEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/upload-client";
import { purchaseKeyStore, type CatalogItem } from "@/lib/commerce-client";
import { proCheckoutErrorMessage, proCheckoutState, runProCheckout } from "./plan-view";

afterEach(() => vi.unstubAllGlobals());

const pro: CatalogItem = {
  sku: "calmasta-plan-pro",
  plan: "plan_pro",
  amount_cents: 2900,
  currency: "usd",
  credits_seconds: 7200,
  is_subscription: true,
  checkoutEnabled: true,
  customerProvisioningAvailable: true,
  reason: null,
};

const json = (body: unknown, status = 201) => new Response(JSON.stringify(body), { status });

it("enables only a ready monthly Pro checkout and explains disabled availability", () => {
  expect(proCheckoutState(pro, "monthly", false, false)).toMatchObject({ disabled: false, label: "Upgrade to Pro" });
  expect(proCheckoutState(pro, "annual", false, false)).toMatchObject({ disabled: true, label: "Choose monthly to upgrade to Pro" });
  expect(proCheckoutState({ ...pro, checkoutEnabled: false, reason: "subscription_gateway_unverified" }, "monthly", false, false)).toMatchObject({
    disabled: true,
    detail: expect.stringMatching(/subscription/i),
  });
  expect(proCheckoutState(undefined, "monthly", true, false).disabled).toBe(true);
});

it("posts an explicit Pro checkout and redirects only to the approved HTTPS store", async () => {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => { void init; return url === "/api/commerce/checkout"
    ? json({ id: "intent", checkout_url: "https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", checkoutOrigins: ["https://shop.example.test"] })
    : json({ checkout_url: "https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", token: "signed-token", expires_at: new Date(Date.now() + 60_000).toISOString() }); });
  vi.stubGlobal("fetch", fetch);
  const navigate = vi.fn();
  const result = await runProCheckout(purchaseKeyStore(), ["https://shop.example.test"], navigate);
  expect(result).toMatchObject({ redirected: true });
  expect(navigate).toHaveBeenCalledWith("https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", "signed-token");
  expect(fetch).toHaveBeenCalledWith("/api/commerce/checkout", expect.objectContaining({ method: "POST" }));
  expect(fetch).toHaveBeenCalledWith("/api/commerce/checkout/intent/handoff", expect.objectContaining({ method: "POST", body: "{}" }));
});

it("reuses the same idempotency key when the same checkout attempt is retried", async () => {
  const fetch = vi.fn(async (url: string, init?: RequestInit) => { void url; void init; return json({ id: "intent", checkout_url: null, reason: "woo_customer_provisioning_pending" }); });
  vi.stubGlobal("fetch", fetch);
  const keys = purchaseKeyStore();
  await runProCheckout(keys, ["https://shop.example.test"], vi.fn());
  await runProCheckout(keys, ["https://shop.example.test"], vi.fn());
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[0][1]?.headers).toEqual(fetch.mock.calls[1][1]?.headers);
});

it("stays on the page when the checkout URL is missing or untrusted", async () => {
  const missing = vi.fn(async (url: string, init?: RequestInit) => { void url; void init; return json({ id: "intent", checkout_url: null, reason: "woo_customer_provisioning_pending" }); });
  vi.stubGlobal("fetch", missing);
  const navigate = vi.fn();
  const result = await runProCheckout(purchaseKeyStore(), ["https://shop.example.test"], navigate);
  expect(result).toMatchObject({ redirected: false, message: expect.stringMatching(/support/i) });
  expect(navigate).not.toHaveBeenCalled();

  const untrusted = vi.fn(async (url: string, init?: RequestInit) => { void url; void init; return json({ id: "intent", checkout_url: "https://attacker.example/checkout", checkoutOrigins: ["https://shop.example.test"] }); });
  vi.stubGlobal("fetch", untrusted);
  const unsafe = await runProCheckout(purchaseKeyStore(), ["https://shop.example.test"], navigate);
  expect(unsafe).toMatchObject({ redirected: false, message: expect.stringMatching(/unapproved/i) });
  expect(navigate).not.toHaveBeenCalled();
});

it("posts the signed token in a same-tab form and rejects handoff URLs with extra parameters", async () => {
  const form = { method: "", action: "", target: "", hidden: false, children: [] as Array<{ name: string; value: string; type: string }>, appendChild(child: { name: string; value: string; type: string }) { this.children.push(child); }, submit: vi.fn() };
  const input = { name: "", value: "", type: "" };
  const doc = { createElement: vi.fn((tag: string) => tag === "form" ? form : input), body: { appendChild: vi.fn() } } as unknown as Document;
  const { submitCheckoutHandoff, isTrustedCheckoutHandoffUrl } = await import("@/lib/commerce-client");
  expect(isTrustedCheckoutHandoffUrl("https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", ["https://shop.example.test"])).toBe(true);
  expect(isTrustedCheckoutHandoffUrl("https://shop.example.test/wordpress/wp-admin/admin-post.php?action=calmasta_checkout_handoff", ["https://shop.example.test"])).toBe(true);
  expect(isTrustedCheckoutHandoffUrl("https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff&next=https://evil.test", ["https://shop.example.test"])).toBe(false);
  submitCheckoutHandoff("https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", "secret-token", doc);
  expect(form).toMatchObject({ method: "POST", action: "https://shop.example.test/wp-admin/admin-post.php?action=calmasta_checkout_handoff", target: "_self" });
  expect(form.children).toEqual([{ name: "token", value: "secret-token", type: "hidden" }]);
  expect(form.submit).toHaveBeenCalledOnce();
});

it("gives the owner a support path and the correlation reference for a manual link repair", () => {
  const message = proCheckoutErrorMessage(new ApiError(409, "Failed", "woo_customer_identity_conflict", "a1b2c3d4-1111-4111-8111-111111111111"));
  expect(message).toContain("Please contact support");
  expect(message).toContain("a1b2c3d4-1111-4111-8111-111111111111");
  expect(message).toContain("verify your account and link it");
});

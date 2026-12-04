import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it } from "vitest";
import { setCapabilities, clearCapabilities } from "@/lib/admin-capabilities";
import { qk } from "@/lib/queries";
import { BillingPlans } from "./billing-plans";

afterEach(() => clearCapabilities());

it("shows plan configuration as separate from checkout and labels the Woo mapping scope", () => {
  setCapabilities({ capabilities: { settings_edit: { allowed: true, reason: null } } as never, permissionVersion: "test", scope: "test" });
  const client = new QueryClient();
  client.setQueryData(qk.admin("/api/admin/billing/plans"), { plans: [{ id: "team", name: "Team", description: "For a team", status: "active", rank: 2, version: 3, priceCents: 5000, currency: "USD", billingCycle: "monthly", durationDays: 30, minutesAllowance: 600, rollover: false, features: [], limits: {}, trialDays: 0, maxUsageMinutes: null, activeUsers: 0, updatedAt: null }] });
  client.setQueryData(qk.admin("/api/admin/billing/woo-plan-mappings"), { scope: { environment: "staging", storeHost: "shop.example.test", configured: true }, mappings: [{ planId: "team", productId: 44, variationId: 0 }] });
  client.setQueryData(qk.admin("/api/admin/billing/promo-codes"), { items: [] });
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(BillingPlans)));
  expect(html).toContain("Plan features and included minutes show on the customer plan page.");
  expect(html).toContain("Woo product mappings don’t change checkout.");
  expect(html).toContain("staging · shop.example.test");
  expect(html).toContain("product 44, variation 0");
  expect(html).toContain("a separate checkout rollout is required");
});

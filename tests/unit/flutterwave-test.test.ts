import { afterEach, describe, expect, it, vi } from "vitest";
import { POST as startPaymentPost } from "@/app/api/test-payment/start/route";
import { fromSmallestUnit, getPublicPaymentPlans, toSmallestUnit } from "@/server/payments/plans";
import {
  deriveTxRef,
  readTestSecretKey,
  signTxRefCookie,
  startTestPayment,
  verifyTestPayment,
  verifyTxRefCookie,
  verifyTxRefCookieData,
} from "@/server/payments/flutterwave-test";

const TEST_KEY = "FLWSECK_TEST-fake-key-for-unit-tests";

function makeJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("currency smallest-unit conversion", () => {
  it("converts Naira to kobo and Dollars to cents safely", () => {
    expect(toSmallestUnit(2000, "NGN")).toBe(200_000);
    expect(fromSmallestUnit(200_000, "NGN")).toBe(2000);
    expect(toSmallestUnit(19.99, "USD")).toBe(1999);
    expect(fromSmallestUnit(1999, "USD")).toBe(19.99);
  });

  it("omits numeric billing amounts from public UI plans", () => {
    for (const plan of getPublicPaymentPlans()) {
      expect("amountMinor" in plan).toBe(false);
    }
  });

  it("derives deterministic tx_ref from idempotencyKey", () => {
    const first = deriveTxRef("attempt-key-12345");
    const retry = deriveTxRef("attempt-key-12345");
    const other = deriveTxRef("attempt-key-67890");
    expect(first).toBe(retry);
    expect(first).not.toBe(other);
    expect(first.startsWith("cl-idem-")).toBe(true);
  });
});

describe("Flutterwave test payment guardrails", () => {
  afterEach(() => {
    delete process.env.PAYMENTS_TEST_MODE;
    delete process.env.FLW_SECRET_KEY;
  });

  it("refuses live keys that do not start with FLWSECK_TEST", () => {
    expect(() => readTestSecretKey("FLWSECK-live-key")).toThrow("Live payment keys are blocked");
    expect(() => readTestSecretKey("")).toThrow("FLW_SECRET_KEY is not configured");
    expect(readTestSecretKey(TEST_KEY)).toBe(TEST_KEY);
  });

  it("returns 404 when PAYMENTS_TEST_MODE is not true", async () => {
    process.env.PAYMENTS_TEST_MODE = "false";
    const response = await startPaymentPost(
      new Request("http://localhost:3000/api/test-payment/start", { method: "POST" }),
    );
    expect(response.status).toBe(404);
  });

  it("signs and verifies tx_ref and planId cookie safely", () => {
    const cookie = signTxRefCookie("cl-test-123", TEST_KEY, "pro");
    expect(verifyTxRefCookie(cookie, TEST_KEY)).toBe("cl-test-123");
    expect(verifyTxRefCookieData(cookie, TEST_KEY)).toEqual({
      txRef: "cl-test-123",
      planId: "pro",
    });
    expect(verifyTxRefCookie(`${cookie}tampered`, TEST_KEY)).toBeNull();
    expect(verifyTxRefCookie(undefined, TEST_KEY)).toBeNull();
  });

  it("sends major Naira to Flutterwave while returning kobo for DB storage", async () => {
    const fakeFetch = vi.fn(async () =>
      makeJsonResponse({
        status: "success",
        data: { link: "https://checkout.flutterwave.com/v3/hosted/pay/test" },
      }),
    );

    const started = await startTestPayment({
      appUrl: "http://localhost:3000",
      planId: "pro",
      secretKey: TEST_KEY,
      fetchFn: fakeFetch,
    });

    expect(started.txRef.startsWith("cl-test-")).toBe(true);
    expect(started.planId).toBe("pro");
    expect(started.amountMinor).toBe(500_000);
    const callBody = JSON.parse(
      String((fakeFetch.mock.calls[0] as unknown as [string, RequestInit])[1].body),
    );
    expect(callBody.amount).toBe(5000);
    expect(callBody.currency).toBe("NGN");
    expect(callBody.customer.email).toBe("test-buyer@example.com");
  });
});

describe("Flutterwave verifyTestPayment", () => {
  it("confirms in smallest units when status, amount, currency, and tx_ref match", async () => {
    const fakeFetch = vi.fn(async () =>
      makeJsonResponse({
        status: "success",
        data: { status: "successful", amount: 5000, currency: "NGN", tx_ref: "cl-test-abc" },
      }),
    );
    const result = await verifyTestPayment(
      {
        transactionId: "12345",
        expectedTxRef: "cl-test-abc",
        expectedAmountMinor: 500_000,
        expectedCurrency: "NGN",
        fetchFn: fakeFetch,
      },
      TEST_KEY,
    );
    expect(result.confirmed).toBe(true);
    expect(result.amountMinor).toBe(500_000);
  });

  it("rejects failed, wrong amount, wrong currency, wrong tx_ref, and cancelled", async () => {
    const cases = [
      { status: "failed", amount: 2000, currency: "NGN", tx_ref: "cl-test-abc" },
      { status: "successful", amount: 1000, currency: "NGN", tx_ref: "cl-test-abc" },
      { status: "successful", amount: 2000, currency: "USD", tx_ref: "cl-test-abc" },
      { status: "successful", amount: 2000, currency: "NGN", tx_ref: "cl-test-wrong" },
      { status: "cancelled", amount: 2000, currency: "NGN", tx_ref: "cl-test-abc" },
    ];
    for (const data of cases) {
      const fakeFetch = vi.fn(async () => makeJsonResponse({ status: "success", data }));
      const result = await verifyTestPayment(
        { transactionId: "12345", expectedTxRef: "cl-test-abc", fetchFn: fakeFetch },
        TEST_KEY,
      );
      expect(result.confirmed).toBe(false);
    }
  });
});

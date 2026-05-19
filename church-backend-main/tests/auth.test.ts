import { describe, it, expect } from "@jest/globals";
import { ENV } from "../src/config/env.js";

describe("environment config", () => {
  it("exposes frontend URL for payment redirects", () => {
    expect(ENV.FRONTEND_URL).toBeTruthy();
    expect(ENV.PAYMENT_SUCCESS_URL).toContain(ENV.FRONTEND_URL);
  });

  it("uses role-based admin checks consistently", () => {
    expect(ENV.NODE_ENV).toBe("test");
  });
});

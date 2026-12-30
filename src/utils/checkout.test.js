import { webcrypto } from "crypto";
import {
  normalizePhone,
  oncePerOrder,
  orderIdFor,
  readCheckout,
  saveCheckout,
  validateContactField,
} from "./checkout";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
  Object.defineProperty(window, "crypto", { value: webcrypto, configurable: true });
});

test.each([
  ["20 123 456", "+21620123456"],
  ["+216 20-123-456", "+21620123456"],
  ["00216 20 123 456", "+21620123456"],
  ["+33 6 12 34 56 78", "+33612345678"],
  ["+216 20 123", null],
  ["0612345678", null],
  ["appelle-moi", null],
])("phone %s → %s", (raw, expected) => {
  expect(normalizePhone(raw)).toBe(expected);
});

test("contact fields", () => {
  expect(validateContactField("fullName", "  ")).toBe("error.required");
  expect(validateContactField("email", "lina@mail")).toBe("error.email_invalid");
  expect(validateContactField("email", " lina@mail.com ")).toBeNull();
  expect(validateContactField("phone", "12")).toBe("error.phone_invalid");
});

test("same content keeps the order ID, a change gives a new one", () => {
  saveCheckout({ slug: "celestial", extraIds: [] });
  const first = orderIdFor({ total: 99 });
  expect(first).toMatch(UUID);
  expect(orderIdFor({ total: 99 })).toBe(first);
  expect(orderIdFor({ total: 134 })).not.toBe(first);
  expect(readCheckout().slug).toBe("celestial");
});

test("order ID without randomUUID (http on a local network)", () => {
  Object.defineProperty(window, "crypto", {
    value: { getRandomValues: (a) => webcrypto.getRandomValues(a) },
    configurable: true,
  });
  expect(orderIdFor({ total: 1 })).toMatch(UUID);
});

test("milestones run once per order", () => {
  const run = jest.fn();
  oncePerOrder("a", "paid", run);
  oncePerOrder("a", "paid", run);
  oncePerOrder("b", "paid", run);
  expect(run).toHaveBeenCalledTimes(2);
});

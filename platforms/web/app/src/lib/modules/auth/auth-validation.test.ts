import { describe, expect, test } from "vitest";
import {
  AuthFieldSchemas,
  LoginFormSchema,
  SignupFormSchema,
  decodeForm,
  validateField,
} from "./auth-validation";

describe("auth validation", () => {
  test("validates host email with Effect Schema messages", () => {
    expect(validateField(AuthFieldSchemas.email, "")).toBe("Email is required");
    expect(validateField(AuthFieldSchemas.email, "not-an-email")).toBe(
      "Enter a valid email address",
    );
    expect(validateField(AuthFieldSchemas.email, "host@example.com")).toBeUndefined();
  });

  test("validates signup field rules", () => {
    expect(validateField(AuthFieldSchemas.hostName, " ")).toBe("Name is required");
    expect(validateField(AuthFieldSchemas.hostName, "A")).toBe(
      "Name must be at least 2 characters",
    );
    expect(validateField(AuthFieldSchemas.signupPassword, "")).toBe("Password is required");
    expect(validateField(AuthFieldSchemas.signupPassword, "123")).toBe(
      "Password must be at least 6 characters",
    );
  });

  test("decodes login values and trims the email", () => {
    expect(
      decodeForm(LoginFormSchema, {
        email: " host@example.com ",
        password: "password123",
      }),
    ).toEqual({
      email: "host@example.com",
      password: "password123",
    });
  });

  test("decodes signup values and trims name and email", () => {
    expect(
      decodeForm(SignupFormSchema, {
        name: " Mikita ",
        email: " host@example.com ",
        password: "password123",
      }),
    ).toEqual({
      name: "Mikita",
      email: "host@example.com",
      password: "password123",
    });
  });
});

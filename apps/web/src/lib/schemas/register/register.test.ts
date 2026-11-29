import { AUTH_VALIDATION } from "@ludora/contracts/auth";
import { describe, expect, it } from "vitest";

import esMessages from '@/messages/es.json';

import { createRegisterSchema } from "./register";

const registerSchema = createRegisterSchema(
    (key) => esMessages.Register.validation[key],
);

const validData = {
    nickname: "Juanito123",
    email: "juan@example.com",
    password: "contraseña123",
    confirmPassword: "contraseña123",
};

describe("registerSchema", () => {
    it("accepts with all valid fields", () => {
        const result = registerSchema.safeParse(validData);
        expect(result.success).toBe(true);
    });

    it("accepts a nickname with exactly two characters", () => {
        const result = registerSchema.safeParse({
            ...validData,
            nickname: "AB",
        });
        expect(result.success).toBe(true);
    });

    it("accepts a password with exactly eight characters", () => {
        const result = registerSchema.safeParse({
            ...validData,
            password: "clave123",
            confirmPassword: "clave123",
        });
        expect(result.success).toBe(true);
    });

    it("rejects with a short nickname field", () => {
        const result = registerSchema.safeParse({
            ...validData,
            nickname: "A",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe(esMessages.Register.validation.nicknameMin);
    });

    it("rejects with an invalid email", () => {
        const result = registerSchema.safeParse({
            ...validData,
            email: "not-an-email",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe(esMessages.Register.validation.emailInvalid);
    });

    it("rejects with a short password", () => {
        const result = registerSchema.safeParse({
            ...validData,
            password: "short",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe(esMessages.Register.validation.passwordMin);
    });

    it("rejects when the password confirmation is empty", () => {
        const result = registerSchema.safeParse({
            ...validData,
            confirmPassword: "",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe(esMessages.Register.validation.confirmPasswordRequired);
    });

    it("rejects when the passwords do not match", () => {
        const result = registerSchema.safeParse({
            ...validData,
            confirmPassword: "otraContraseña123",
        });
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].message).toBe(esMessages.Register.validation.passwordMismatch);
        expect(result.error?.issues[0].path).toEqual(["confirmPassword"]);
    });

    it("rejects when a required field is missing", () => {
        const { email: _email, ...withoutEmail } = validData;
        const result = registerSchema.safeParse(withoutEmail);
        expect(result.success).toBe(false);
        expect(result.error?.issues[0].path).toEqual(["email"]);
    });
});

describe("registerSchema nickname and password limits", () => {
    const { nicknameMaxLength, passwordMaxLength } = AUTH_VALIDATION;
    const messages = esMessages.Register.validation;

    function firstMessage(overrides: Partial<typeof validData>) {
        const result = registerSchema.safeParse({ ...validData, ...overrides });
        return result.success ? undefined : result.error.issues[0].message;
    }

    it("accepts a nickname at the maximum length", () => {
        expect(firstMessage({ nickname: "a".repeat(nicknameMaxLength) })).toBeUndefined();
    });

    it("normalizes the nickname before validating it", () => {
        const result = registerSchema.parse({ ...validData, nickname: "  Ｊｕａｎ   Pérez " });
        expect(result.nickname).toBe("Juan Pérez");
    });

    it.each([
        ["too long", "a".repeat(nicknameMaxLength + 1), messages.nicknameMax],
        ["with symbols", "Juan<3", messages.nicknameInvalid],
        ["with an invisible character", "Juan\u200B", messages.nicknameInvalid],
        ["mixing Latin and Cyrillic lookalikes", "Ign\u0430cio", messages.nicknameMixedScripts],
    ])("rejects a nickname %s", (_case, nickname, message) => {
        expect(firstMessage({ nickname })).toBe(message);
    });

    it("accepts a nickname written in a single non-Latin alphabet", () => {
        expect(firstMessage({ nickname: "Иван" })).toBeUndefined();
    });

    it("rejects a password longer than the maximum", () => {
        const password = "p".repeat(passwordMaxLength + 1);
        expect(firstMessage({ password, confirmPassword: password })).toBe(messages.passwordMax);
    });
});

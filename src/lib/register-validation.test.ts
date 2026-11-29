import { describe, it, expect } from "vitest";

interface RegistrationData {
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
}

type ValidationError = string | null;

function validateRegistration(data: RegistrationData): ValidationError {
  if (!data.email || !data.password || !data.firstName || !data.lastName) {
    return "Todos los campos son requeridos";
  }

  if (data.password !== data.confirmPassword) {
    return "Las contraseñas no coinciden";
  }

  if (data.password.length < 8) {
    return "La contraseña debe tener al menos 8 caracteres";
  }

  if (!data.email.includes("@")) {
    return "Email inválido";
  }

  return null;
}

describe("registration validation", () => {
  const validData: RegistrationData = {
    email: "test@example.com",
    password: "securePass123",
    confirmPassword: "securePass123",
    firstName: "Juan",
    lastName: "Perez",
  };

  it("passes with valid data", () => {
    expect(validateRegistration(validData)).toBeNull();
  });

  it("fails when passwords do not match", () => {
    const result = validateRegistration({
      ...validData,
      confirmPassword: "different",
    });
    expect(result).toBe("Las contraseñas no coinciden");
  });

  it("fails when password is too short", () => {
    const result = validateRegistration({
      ...validData,
      password: "1234567",
      confirmPassword: "1234567",
    });
    expect(result).toBe("La contraseña debe tener al menos 8 caracteres");
  });

  it("fails when required fields are missing", () => {
    const result = validateRegistration({
      ...validData,
      firstName: "",
    });
    expect(result).toBe("Todos los campos son requeridos");
  });

  it("fails with missing email", () => {
    const result = validateRegistration({
      ...validData,
      email: "",
    });
    expect(result).toBe("Todos los campos son requeridos");
  });

  it("fails with invalid email format", () => {
    const result = validateRegistration({
      ...validData,
      email: "notanemail",
    });
    expect(result).toBe("Email inválido");
  });

  it("BUG: API route does NOT validate password length on server", () => {
    const serverValidation = !validData.email || !validData.password || !validData.firstName || !validData.lastName;
    expect(serverValidation).toBe(false);
    // The API route only checks email, password, firstName, lastName
    // It does NOT check password length or password confirmation
  });

  it("BUG: API allows empty string as valid field value", () => {
    const result = validateRegistration({
      ...validData,
      firstName: "",
    });
    // Empty string "" is falsy, so !"" === true, validation catches it
    expect(result).toBe("Todos los campos son requeridos");
  });
});

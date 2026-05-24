export class ValidationError extends Error {
  readonly code = "VALIDATION_ERROR";
  readonly status = 400;
  readonly details: string[];

  constructor(details: string | string[]) {
    super(Array.isArray(details) ? details[0] : details);
    this.name = "ValidationError";
    this.details = Array.isArray(details) ? details : [details];
  }
}

type Validator<T> = (value: unknown, fieldName: string) => T;
type ObjectSchema<T extends Record<string, unknown>> = {
  [Key in keyof T]: Validator<T[Key]>;
};

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function label(fieldName: string) {
  return fieldName.replaceAll("_", " ");
}

function sanitizeText(value: string) {
  return value
    .normalize("NFKC")
    .replace(CONTROL_CHARS, "")
    .replace(/\s+/g, " ")
    .trim();
}

function assertString(value: unknown, fieldName: string) {
  if (typeof value !== "string") {
    throw new ValidationError(`${label(fieldName)} precisa ser texto.`);
  }

  return sanitizeText(value);
}

function assertNumber(value: unknown, fieldName: string) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ValidationError(`${label(fieldName)} precisa ser um numero valido.`);
  }

  return value;
}

function assertInteger(value: unknown, fieldName: string) {
  const number = assertNumber(value, fieldName);
  if (!Number.isInteger(number)) {
    throw new ValidationError(`${label(fieldName)} precisa ser um numero inteiro.`);
  }

  return number;
}

function assertBoolean(value: unknown, fieldName: string) {
  if (typeof value !== "boolean") {
    throw new ValidationError(`${label(fieldName)} precisa ser verdadeiro ou falso.`);
  }

  return value;
}

function assertRange(value: number, fieldName: string, min?: number, max?: number) {
  if (min !== undefined && value < min) {
    throw new ValidationError(`${label(fieldName)} precisa ser maior ou igual a ${min}.`);
  }

  if (max !== undefined && value > max) {
    throw new ValidationError(`${label(fieldName)} precisa ser menor ou igual a ${max}.`);
  }
}

function assertMaxDecimals(value: number, fieldName: string, maxDecimals?: number) {
  if (maxDecimals === undefined) {
    return;
  }

  const [, decimals = ""] = String(value).split(".");
  if (decimals.length > maxDecimals) {
    throw new ValidationError(`${label(fieldName)} aceita no maximo ${maxDecimals} casas decimais.`);
  }
}

export function validateObject<T extends Record<string, unknown>>(
  value: unknown,
  schema: ObjectSchema<T>,
  schemaName = "payload",
) {
  if (!isPlainObject(value)) {
    throw new ValidationError(`${schemaName} precisa ser um objeto JSON.`);
  }

  const allowedFields = Object.keys(schema);
  const unexpectedFields = Object.keys(value).filter((field) => !allowedFields.includes(field));
  if (unexpectedFields.length > 0) {
    throw new ValidationError(`Campos inesperados em ${schemaName}: ${unexpectedFields.join(", ")}.`);
  }

  const parsed: Partial<T> = {};
  for (const field of allowedFields as Array<keyof T>) {
    parsed[field] = schema[field](value[field as string], String(field));
  }

  return parsed as T;
}

export function unknownField<T = unknown>() {
  return (value: unknown) => value as T;
}

export function stringField(options: {
  min?: number;
  max: number;
  pattern?: RegExp;
  required?: boolean;
}): Validator<string | null> {
  return (value, fieldName) => {
    if (value === undefined || value === null || value === "") {
      if (options.required) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    const text = assertString(value, fieldName);
    if (text.length === 0) {
      if (options.required) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    if (options.min !== undefined && text.length < options.min) {
      throw new ValidationError(`${label(fieldName)} precisa ter pelo menos ${options.min} caracteres.`);
    }

    if (text.length > options.max) {
      throw new ValidationError(`${label(fieldName)} precisa ter no maximo ${options.max} caracteres.`);
    }

    if (options.pattern && !options.pattern.test(text)) {
      throw new ValidationError(`${label(fieldName)} tem formato invalido.`);
    }

    return text;
  };
}

export function requiredStringField(options: {
  min?: number;
  max: number;
  pattern?: RegExp;
}): Validator<string> {
  const validator = stringField({ ...options, required: true });
  return (value, fieldName) => validator(value, fieldName) ?? "";
}

export function numberField(options: {
  min?: number;
  max?: number;
  maxDecimals?: number;
  required?: boolean;
} = {}): Validator<number | null> {
  return (value, fieldName) => {
    if (value === undefined || value === null) {
      if (options.required) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    const number = assertNumber(value, fieldName);
    assertRange(number, fieldName, options.min, options.max);
    assertMaxDecimals(number, fieldName, options.maxDecimals);
    return number;
  };
}

export function requiredNumberField(options: {
  min?: number;
  max?: number;
  maxDecimals?: number;
} = {}): Validator<number> {
  const validator = numberField({ ...options, required: true });
  return (value, fieldName) => validator(value, fieldName) ?? 0;
}

export function integerField(options: {
  min?: number;
  max?: number;
  required?: boolean;
} = {}): Validator<number | null> {
  return (value, fieldName) => {
    if (value === undefined || value === null) {
      if (options.required) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    const integer = assertInteger(value, fieldName);
    assertRange(integer, fieldName, options.min, options.max);
    return integer;
  };
}

export function requiredIntegerField(options: {
  min?: number;
  max?: number;
} = {}): Validator<number> {
  const validator = integerField({ ...options, required: true });
  return (value, fieldName) => validator(value, fieldName) ?? 0;
}

export function booleanField(): Validator<boolean> {
  return assertBoolean;
}

export function uuidField(options: { required?: boolean } = {}): Validator<string | null> {
  return (value, fieldName) => {
    if (value === undefined || value === null || value === "") {
      if (options.required) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    const text = assertString(value, fieldName).toLowerCase();
    if (!UUID_PATTERN.test(text)) {
      throw new ValidationError(`${label(fieldName)} precisa ser um UUID valido.`);
    }

    return text;
  };
}

export function requiredUuidField(): Validator<string> {
  const validator = uuidField({ required: true });
  return (value, fieldName) => validator(value, fieldName) ?? "";
}

export function dateField(): Validator<string> {
  return (value, fieldName) => {
    const text = assertString(value, fieldName);
    if (!DATE_PATTERN.test(text)) {
      throw new ValidationError(`${label(fieldName)} precisa estar no formato YYYY-MM-DD.`);
    }

    const parsed = new Date(`${text}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== text) {
      throw new ValidationError(`${label(fieldName)} precisa ser uma data valida.`);
    }

    return text;
  };
}

export function enumField<const Values extends readonly string[]>(
  values: Values,
  options: { required?: boolean } = { required: true },
): Validator<Values[number] | null> {
  return (value, fieldName) => {
    if (value === undefined || value === null || value === "") {
      if (options.required !== false) {
        throw new ValidationError(`${label(fieldName)} e obrigatorio.`);
      }
      return null;
    }

    const text = assertString(value, fieldName);
    if (!values.includes(text)) {
      throw new ValidationError(`${label(fieldName)} tem valor nao permitido.`);
    }

    return text;
  };
}

export function emailField(): Validator<string> {
  return (value, fieldName) => {
    const email = requiredStringField({
      max: 254,
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    })(value, fieldName).toLowerCase();

    return email;
  };
}

export function passwordField(): Validator<string> {
  return requiredStringField({ min: 6, max: 128 });
}

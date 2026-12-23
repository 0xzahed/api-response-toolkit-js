import { ValidationError } from "./errors";

/** One failed field, in the same shape for schema libraries and Fastify's own validation. */
export interface FieldError {
  /** Path of the field, e.g. "address.city". Empty when the whole value is wrong. */
  field: string;
  message: string;
}

/**
 * The part of the Standard Schema interface (https://standardschema.dev) that is needed here.
 * Zod 3.24+, Valibot 1+ and ArkType 2+ implement it.
 */
export interface StandardSchema<Output = unknown> {
  readonly "~standard": {
    readonly validate: (value: unknown) => SchemaResult<Output> | Promise<SchemaResult<Output>>;
    readonly types?: { readonly input: unknown; readonly output: Output } | undefined;
  };
}

type SchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<{ readonly message: string; readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }> | undefined }> };

/**
 * Checks a value with a Zod, Valibot or ArkType schema and returns the parsed output.
 * Throws a ValidationError (400) whose `details` list every wrong field.
 *
 * @example const body = await validate(userSchema, req.body);
 */
export async function validate<Output>(schema: StandardSchema<Output>, value: unknown, message?: string): Promise<Output> {
  const result = await schema["~standard"].validate(value);
  if (!result.issues) return result.value;
  const details: FieldError[] = result.issues.map((issue) => ({
    field: (issue.path ?? []).map((part) => String(typeof part === "object" ? part.key : part)).join("."),
    message: issue.message,
  }));
  throw new ValidationError(message, details);
}

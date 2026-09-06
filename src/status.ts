export function isErrorStatus(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 400 && value <= 599;
}

export function assertErrorStatus(value: number): void {
  if (!isErrorStatus(value)) {
    throw new RangeError("statusCode must be an integer between 400 and 599");
  }
}

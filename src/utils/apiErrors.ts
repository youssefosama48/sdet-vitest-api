// Custom error classes give our tests something specific to check for,
// instead of a generic "Error" with a vague message.

// Thrown when the server answered, but with an unsuccessful status (404, 500, ...).
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly url: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Thrown when we never got an answer at all (no internet, DNS failure, ...).
export class NetworkError extends Error {
  constructor(
    message: string,
    public readonly url: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "NetworkError";
  }
}

// Thrown when the server returns a successful response,
// but its body contains invalid JSON.
export class ResponseParseError extends Error {
  constructor(
    message: string,
    public readonly url: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = "ResponseParseError";
  }
}

export class HttpError extends Error {
  statusCode: number;
  /** Codigo estavel para o frontend reagir sem depender do texto (ex.: PASSWORD_REQUIRED). */
  code?: string;

  constructor(statusCode: number, message: string, code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}


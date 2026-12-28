export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}
export const badRequest = (m = "Invalid input") => new HttpError(400, m);
export const unauthorized = (m = "Authentication required") => new HttpError(401, m);
export const forbidden = (m = "You do not have permission") => new HttpError(403, m);
export const notFound = (m = "Resource not found") => new HttpError(404, m);
export const conflict = (m = "Resource already exists") => new HttpError(409, m);

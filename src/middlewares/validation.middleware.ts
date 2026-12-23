import type { NextFunction, Request, Response } from "express";
import type { ZodError, ZodType } from "zod";
import { BadRequestError } from "../utils/response/error.response";

// types
type RequestType = keyof Request;
type schemaType = Partial<Record<RequestType, ZodType>>;
type validationErrorType = {
  key: RequestType;
  issues: {
    // path: string | number | Symbol | undefined;
    message: string;
  }[];
}[];

// middleware function
export const validationMiddleware = (schema: schemaType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const validationErrors: validationErrorType = [];

    for (const key of Object.keys(schema) as RequestType[]) {
      if (!schema[key]) continue;

      const validationResult = schema[key].safeParse(req[key]);

      if (!validationResult.success) {
        const zodErrors = validationResult.error as ZodError;
        validationErrors.push({
          key,
          issues: zodErrors.issues.map((issue) => ({
            message: issue.message + " at " + issue.path[0]?.toString(),
          })),
        });
      }
    }

    // throw error if validation errors are present
    if (validationErrors.length > 0) {
      throw new BadRequestError("Validation error", {
        validationErrors,
      });
    }

    return next();
  };
};

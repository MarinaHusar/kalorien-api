import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

// Anfrage mit der Benutzer-ID aus dem Token
export interface AuthRequest extends Request {
  userId?: number;
}

// Lässt nur Anfragen mit gültigem Token durch
export function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    res.status(401).json({ error: "Nicht angemeldet" });
    return;
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET as string) as {
      userId: number;
    };
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "Token ungültig oder abgelaufen" });
  }
}

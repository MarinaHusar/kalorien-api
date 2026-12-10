import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "./db";
import jwt from "jsonwebtoken";
import { requireAuth, AuthRequest } from "./middleware";

export const authRouter = Router();

// Registrierung: legt einen neuen Benutzer an
authRouter.post("/register", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password || password.length < 8) {
    res
      .status(400)
      .json({ error: "E-Mail und Passwort (mind. 8 Zeichen) erforderlich" });
    return;
  }

  try {
    // Das Passwort wird nie gespeichert, nur sein Hash
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email.toLowerCase(), passwordHash],
    );
    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    // 23505 = E-Mail existiert schon (UNIQUE-Regel der Tabelle)
    if (error.code === "23505") {
      res.status(409).json({ error: "E-Mail ist bereits registriert" });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "Registrierung fehlgeschlagen" });
  }
});
// Anmeldung: prüft E-Mail und Passwort und gibt ein Token zurück
authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    res.status(400).json({ error: "E-Mail und Passwort erforderlich" });
    return;
  }

  try {
    const result = await pool.query(
      "SELECT id, email, password_hash FROM users WHERE email = $1",
      [email.toLowerCase()],
    );
    const user = result.rows[0];
    // Vergleicht das eingegebene Passwort mit dem gespeicherten Hash
    const valid = user && (await bcrypt.compare(password, user.password_hash));

    if (!valid) {
      // Absichtlich dieselbe Meldung für beide Fälle
      res.status(401).json({ error: "E-Mail oder Passwort falsch" });
      return;
    }

    const token = jwt.sign(
      { userId: user.id },
      process.env.JWT_SECRET as string,
      { expiresIn: "7d" },
    );
    res.json({ token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Anmeldung fehlgeschlagen" });
  }
});
// Geschützte Route: gibt den angemeldeten Benutzer zurück
authRouter.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const result = await pool.query("SELECT id, email FROM users WHERE id = $1", [
    req.userId,
  ]);
  res.json(result.rows[0]);
});

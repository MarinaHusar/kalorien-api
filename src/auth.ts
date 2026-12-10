import { Router } from "express";
import bcrypt from "bcryptjs";
import { pool } from "./db";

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

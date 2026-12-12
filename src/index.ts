import express from "express";
import cors from "cors";
import { pool } from "./db";
import { authRouter } from "./auth";
import { diaryRouter } from "./diary";

const app = express();

// Erlaubt Anfragen von der Angular-App (anderer Port)
app.use(cors());
// Liest JSON aus dem Body der Anfragen
app.use(express.json());
app.use("/api/auth", authRouter);
app.use("/api/diary", diaryRouter);

// Einfacher Test, ob der Server läuft
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});
// Temporärer Test: fragt die Uhrzeit der Datenbank ab
app.get("/api/db-test", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW() AS time");
    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Datenbank nicht erreichbar" });
  }
});
const port = 3000;
app.listen(port, () => {
  console.log(`Server läuft auf http://localhost:${port}`);
});

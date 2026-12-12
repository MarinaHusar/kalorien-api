import { Router } from "express";
import { pool } from "./db";
import { requireAuth, AuthRequest } from "./middleware";

export const diaryRouter = Router();

// Alle Routen in dieser Datei brauchen eine Anmeldung
diaryRouter.use(requireAuth);

const MEALS = ["breakfast", "lunch", "dinner", "snack"];

// Prüft, ob der Wert ein Datum im Format JJJJ-MM-TT ist
function isValidDate(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

// Einträge eines Tages lesen: GET /api/diary?date=2026-12-12
diaryRouter.get("/", async (req: AuthRequest, res) => {
  const date = req.query.date;
  if (!isValidDate(date)) {
    res.status(400).json({ error: "Datum (date=JJJJ-MM-TT) erforderlich" });
    return;
  }

  try {
    const result = await pool.query(
      `SELECT id, name, meal, grams, calories, protein, fat, carbs
       FROM food_entries
       WHERE user_id = $1 AND date = $2
       ORDER BY id`,
      [req.userId, date],
    );
    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Einträge konnten nicht geladen werden" });
  }
});

// Neuen Eintrag speichern: POST /api/diary
diaryRouter.post("/", async (req: AuthRequest, res) => {
  const { date, name, meal, grams, calories, protein, fat, carbs } =
    req.body ?? {};
  const numbers = [grams, calories, protein, fat, carbs];

  if (
    !isValidDate(date) ||
    !name ||
    !MEALS.includes(meal) ||
    numbers.some((value) => typeof value !== "number")
  ) {
    res.status(400).json({ error: "Ungültige Eingabe" });
    return;
  }

  try {
    const result = await pool.query(
      `INSERT INTO food_entries
         (user_id, date, name, meal, grams, calories, protein, fat, carbs)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING id, name, meal, grams, calories, protein, fat, carbs`,
      [req.userId, date, name, meal, grams, calories, protein, fat, carbs],
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Eintrag konnte nicht gespeichert werden" });
  }
});

// Eintrag löschen: DELETE /api/diary/5
diaryRouter.delete("/:id", async (req: AuthRequest, res) => {
  try {
    // user_id wird mitgeprüft: man kann nur eigene Einträge löschen
    const result = await pool.query(
      "DELETE FROM food_entries WHERE id = $1 AND user_id = $2",
      [req.params.id, req.userId],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Eintrag nicht gefunden" });
      return;
    }
    res.status(204).send();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Eintrag konnte nicht gelöscht werden" });
  }
});

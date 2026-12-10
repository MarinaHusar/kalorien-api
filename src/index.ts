import express from "express";
import cors from "cors";

const app = express();

// Erlaubt Anfragen von der Angular-App (anderer Port)
app.use(cors());
// Liest JSON aus dem Body der Anfragen
app.use(express.json());

// Einfacher Test, ob der Server läuft
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

const port = 3000;
app.listen(port, () => {
  console.log(`Server läuft auf http://localhost:${port}`);
});

import "dotenv/config";
import { Pool } from "pg";

// Verbindung zur Datenbank, Adresse kommt aus der .env-Datei
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

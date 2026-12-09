import fs from "node:fs";
import path from "node:path";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { env } from "../lib/env.js";
import { runMigrations } from "./migrations.js";

export const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const resolveDatabasePath = (): string => {
  const configured = env.DATABASE_PATH?.trim();

  if (configured === ":memory:") {
    return configured;
  }

  if (configured) {
    return path.isAbsolute(configured) ? configured : path.resolve(packageRoot, configured);
  }

  return path.join(packageRoot, "data", "app.db");
};

let connection: DatabaseSync | null = null;

/**
 * Retorna a conexao SQLite unica do processo, abrindo e migrando na primeira chamada.
 * `node:sqlite` e sincrono: cada query roda inteira antes de liberar o event loop,
 * entao nao ha corrida entre requisicoes dentro de uma transacao.
 */
export const getDb = (): DatabaseSync => {
  if (connection) {
    return connection;
  }

  const dbPath = resolveDatabasePath();

  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  runMigrations(db);
  connection = db;
  return db;
};

export const getDatabasePath = resolveDatabasePath;

export const closeDb = (): void => {
  connection?.close();
  connection = null;
};

export const transaction = <T>(work: (db: DatabaseSync) => T): T => {
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");

  try {
    const result = work(db);
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
};

export const queryOne = <T>(sql: string, ...params: SQLInputValue[]): T | null => {
  return (getDb().prepare(sql).get(...params) as T | undefined) ?? null;
};

export const queryAll = <T>(sql: string, ...params: SQLInputValue[]): T[] => {
  return getDb().prepare(sql).all(...params) as T[];
};

export const execute = (sql: string, ...params: SQLInputValue[]): number => {
  return Number(getDb().prepare(sql).run(...params).changes);
};

export const nowIso = (): string => new Date().toISOString();

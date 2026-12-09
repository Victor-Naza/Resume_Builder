/**
 * `true` (padrao): login e curriculos sao persistidos pela API (SQLite).
 * `false`: modo offline, tudo fica no localStorage do navegador (sem exportar PDF nem IA).
 */
export const USE_API = import.meta.env.VITE_USE_API !== "false";

export const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3333";

/**
 * Limite simples em memoria (janela fixa). Suficiente para uma instancia so; com varias instancias,
 * troque por um armazenamento compartilhado.
 */
export const createRateLimiter = ({ limit, windowMs }: { limit: number; windowMs: number }) => {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    /** Registra uma tentativa. Devolve os segundos de espera se passou do limite, ou 0. */
    hit(key: string): number {
      const now = Date.now();
      if (hits.size > 10_000) {
        for (const [entryKey, entry] of hits) {
          if (entry.resetAt <= now) {
            hits.delete(entryKey);
          }
        }
      }

      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return 0;
      }

      entry.count += 1;
      return entry.count > limit ? Math.ceil((entry.resetAt - now) / 1000) : 0;
    },
    reset(key: string): void {
      hits.delete(key);
    }
  };
};

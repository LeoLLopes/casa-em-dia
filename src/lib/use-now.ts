import { useEffect, useState } from "react";

/** Relógio que atualiza a cada `ms` (para esconder o "desfazer" quando a janela termina). */
export function useNow(ms: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

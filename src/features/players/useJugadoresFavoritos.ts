import { useCallback, useEffect, useState } from 'react';

const CLAVE_STORAGE = 'fivb-explorer:jugadores-favoritos';

export interface JugadorFavorito {
  no: string;
  nombre: string;
  federacion: string;
}

function leerFavoritos(): JugadorFavorito[] {
  try {
    const crudo = localStorage.getItem(CLAVE_STORAGE);
    if (!crudo) return [];
    const parsed = JSON.parse(crudo);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is JugadorFavorito =>
        typeof v === 'object' &&
        v !== null &&
        typeof v.no === 'string' &&
        typeof v.nombre === 'string' &&
        typeof v.federacion === 'string'
    );
  } catch {
    return [];
  }
}

function guardarFavoritos(lista: JugadorFavorito[]): void {
  try {
    localStorage.setItem(CLAVE_STORAGE, JSON.stringify(lista));
  } catch {
    // Modo privado o almacenamiento bloqueado.
  }
}

export function useJugadoresFavoritos() {
  const [favoritos, setFavoritos] = useState<JugadorFavorito[]>(() => leerFavoritos());

  useEffect(() => {
    function alCambiarStorage(evento: StorageEvent) {
      if (evento.key === CLAVE_STORAGE) setFavoritos(leerFavoritos());
    }
    window.addEventListener('storage', alCambiarStorage);
    return () => window.removeEventListener('storage', alCambiarStorage);
  }, []);

  const alternarFavorito = useCallback((jugador: JugadorFavorito) => {
    setFavoritos((actual) => {
      const existe = actual.some((f) => f.no === jugador.no);
      const siguiente = existe ? actual.filter((f) => f.no !== jugador.no) : [jugador, ...actual];
      guardarFavoritos(siguiente);
      return siguiente;
    });
  }, []);

  const esFavorito = useCallback(
    (no: string) => favoritos.some((f) => f.no === no),
    [favoritos]
  );

  return { favoritos, esFavorito, alternarFavorito };
}

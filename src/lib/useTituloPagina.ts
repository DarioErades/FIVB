import { useEffect } from 'react';

const TITULO_BASE = 'FivbBeach';

export function useTituloPagina(titulo?: string) {
  useEffect(() => {
    document.title = titulo ? `${titulo} · ${TITULO_BASE}` : `${TITULO_BASE} · Explorador de vóley playa`;
  }, [titulo]);
}

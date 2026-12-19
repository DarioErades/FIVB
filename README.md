# 🏐 FivbBeach — FIVB Tournament Explorer

> 🌐 **Web en producción disponible en [fivb.darioerades.es](https://fivb.darioerades.es)**

[![Web en directo](https://img.shields.io/badge/Web%20en%20directo-fivb.darioerades.es-d946ef?style=for-the-badge)](https://fivb.darioerades.es)
[![React 19](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-114%20passing-22c55e?style=flat-square&logo=vitest&logoColor=white)](https://vitest.dev/)

Aplicación web estática para explorar **torneos, partidos en directo, cuadros, jugadores y clasificaciones de vóley playa**, conectada directamente a la API pública VIS de la **FIVB** y al Ranking Nacional de Vóley Playa (**RNVP**) de la **RFEVB**, sin necesidad de backend propio.

> 🤖 **Nota sobre el desarrollo:** Este proyecto está hecho **con gran ayuda de la IA**, desde el diseño inicial y la arquitectura hasta la implementación de vistas, adaptadores de datos, tests y despliegue.

---

## ✨ Funcionalidades principales

- **🏆 Torneos y partidos en directo**
  - Listado completo de torneos de la FIVB con filtros por temporada, categoría (`Elite16`, `Challenge`, `Future`, `CEV`, `Snow`), género, estado y búsqueda por texto.
  - Los torneos en juego aparecen siempre primero (priorizando España y las categorías principales) junto con un panel superior de **partidos en directo** que se actualiza automáticamente.
  - Sistema de **torneos favoritos** persistido en el navegador.

- **📊 Detalle completo de cada torneo**
  - Cambio rápido entre **Fase previa** y **Cuadro principal**, además de enlace directo a la categoría opuesta (masculino/femenino) del mismo evento.
  - Separación entre **Fase de grupos** (con tablas de clasificación por grupo), **Cuadro eliminatorio** (con vista en lista o en árbol/bracket y visualización de posibles rivales) y **Rondas de ranking**.
  - Pestañas de **Resultados**, **Clasificación final** y **Equipos inscritos**.

- **👤 Buscador y perfiles de jugadores (FIVB + RFEVB)**
  - Búsqueda instantánea sobre toda la base de datos de jugadores FIVB combinada con el buscador de la RFEVB.
  - Ficha de jugador con foto, datos biográficos, enlaces sociales, estadísticas, **parejas habituales**, historial completo de torneos internacionales y datos nacionales de la RFEVB cuando existen.

- **📈 Clasificación de puntos FIVB**
  - Ranking calculado en cliente con tres modos de cálculo:
    - **Global (histórico):** suma total de puntos en todos los torneos.
    - **Ranking (12 meses):** suma de puntos en los últimos 365 días.
    - **Entry (8 mejores):** suma de los 8 mejores resultados de los últimos 12 meses, replicando el criterio del World Ranking oficial de la FIVB.

- **🇪🇸 RNVP (Ranking Nacional de Vóley Playa)**
  - Consulta del ranking nacional oficial de la RFEVB (masculino y femenino) con búsqueda por nombre y enlace cruzado al perfil internacional de cada jugador si tiene ficha FIVB.

---

## 🛠️ Stack tecnológico

| Capa | Tecnologías |
| --- | --- |
| **UI & Routing** | React 19, TypeScript, React Router 7, Tailwind CSS 4 |
| **Datos & Caché** | TanStack React Query 5, IndexedDB (caché local de índices grandes) |
| **Build & Calidad** | Vite 8, Vitest, Testing Library, fake-indexeddb, Oxlint |
| **Despliegue** | Docker multi-stage (Node 20 + Nginx Alpine) en [fivb.darioerades.es](https://fivb.darioerades.es) |

---

## 📡 Fuentes de datos y rendimiento

- **FIVB VIS API:** todos los torneos, partidos, equipos y jugadores provienen de `https://www.fivb.org/Vis2009/XmlRequest.asmx` (API pública XML con CORS habilitado).
- **RFEVB:** el ranking nacional RNVP y el historial de torneos nacionales se obtienen desde los servicios web públicos de vóley playa de `intranet.rfevb.com`.
- **Caché en IndexedDB:** el registro completo de jugadores y el roster histórico de equipos son listados grandes que se descargan **una sola vez por navegador** y se guardan en IndexedDB, haciendo que las visitas posteriores y el cálculo de rankings sean instantáneos.
- **Categorías inferidas:** las etiquetas `Elite16`, `Challenge`, `Future`, `CEV` y `Snow` se infieren a partir de los títulos de los torneos, ya que la API VIS no expone un campo dedicado para ellas.

---

## 🚀 Desarrollo local

Requisitos: **Node.js 20+** y `npm`.

```bash
# Instalar dependencias
npm install

# Arrancar el servidor de desarrollo
npm run dev
```

### Otros comandos útiles

```bash
# Ejecutar la batería de tests (Vitest)
npm test

# Tests en modo watch
npm run test:watch

# Comprobar lint (Oxlint)
npm run lint

# Compilar para producción (genera dist/)
npm run build

# Previsualizar la build de producción
npm run preview
```

### Despliegue con Docker

```bash
docker build -t fivb-beach .
docker run -p 8080:80 fivb-beach
```

La imagen compila el proyecto en una primera fase con Node y sirve el contenido estático desde `nginx:stable-alpine` con soporte de fallback SPA (`try_files`).

---

## 📁 Estructura del proyecto

```text
├── docs/                  # Especificación y plan de diseño inicial
├── public/                # Favicon e iconos estáticos
├── scripts/               # Script de despliegue al VPS
├── src/
│   ├── api/               # Clientes VIS (FIVB), RFEVB, tipos y caché IndexedDB
│   ├── assets/            # Insignias de categorías e imágenes
│   ├── components/        # Layout principal y componentes UI reutilizables
│   ├── features/
│   │   ├── matches/       # Adaptadores, fase de grupos, bracket y posibles rivales
│   │   ├── players/       # Buscador, perfiles FIVB/RFEVB, carrera y RNVP
│   │   ├── rankings/      # Clasificación mundial y reglas de puntuación
│   │   ├── teams/         # Listado de equipos y clasificación por torneo
│   │   ├── tournamentDetail/ # Página de detalle de torneo
│   │   └── tournaments/   # Portada, filtros, favoritos y partidos en directo
│   └── lib/               # Banderas por federación, formato de horarios y nombres
├── tests/                 # Configuración global de Vitest
├── Dockerfile             # Build multi-stage + Nginx
└── nginx.conf             # Configuración SPA para producción
```

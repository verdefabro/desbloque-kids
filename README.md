# desbloque.kids

**Explorá, aprendé y desbloqueá aventuras.** El universo infantil de Bloqui, Rumbi y Firu. Producto **independiente** del ecosistema [desbloque.ar](https://desbloque.ar): repositorio, despliegue, datos y panel administrativo propios. Se conectan por una integración mínima y segura (ver [docs/INTEGRACION-DESBLOQUE-AR.md](docs/INTEGRACION-DESBLOQUE-AR.md)).

## Qué incluye (MVP)
Landing · cuentas familiares (adulto con su cuenta de desbloque.ar) · perfiles infantiles · avatar con 56 accesorios · Bloqui, Rumbi y Firu · mundo explorable de 8 lugares · 10 minijuegos · Mystery Eggs con confeti · colección · 8 misiones (animales, naturaleza, comunidad) con aprobación del adulto · panel de adultos · panel administrativo básico · diseño responsive.

## Estructura
```
shared/        Tipos, catálogo, reglas de juego y validación de contenido (puro, lo usan web y api)
api/           Funciones de Vercel: POST /api/<operación> (toda la lógica sensible vive acá)
  _lib/lib/    store (memoria/Firestore), auth (token de adulto y sesión infantil), utilidades
  _lib/handlers/ guardian · kid · admin · publicApi
web/           React + TypeScript + Vite (pages, games, art, components)
tests/ shared/*.test.ts   Vitest
docs/          Arquitectura, integración, seguridad, legal, configuración
```

## Desarrollo local (sin credenciales)
```bash
npm install
npm run api:dev          # API local en :3101 (datos en memoria, tokens "dev:<usuario>")
VITE_DEV_AUTH=true npm run dev   # web en http://127.0.0.1:5174
```
Entrá a `/padres` con cualquier usuario de prueba, aceptá el consentimiento, creá un perfil y usá «Entrar como…».
Administración: `KIDS_ADMIN_UIDS=<usuario> npm run api:dev` y `/admin`.

## Pruebas
`npm test` (65 pruebas: reglas, contenido, minijuegos, API completa, verificación real de tokens, retención) · `npm run typecheck` · `npm run build`.

Documentación completa en [docs/](docs/). Configuración y despliegue: [docs/CONFIGURACION.md](docs/CONFIGURACION.md).

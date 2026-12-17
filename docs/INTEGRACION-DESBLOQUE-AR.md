# Integración con desbloque.ar

## Contratos vigentes
| # | Contrato | Dirección | Estado |
|---|---|---|---|
| C1 | ID token de Firebase del adulto → kids (solo `uid`) | ar → kids | **Implementado y probado** (verificación con claves públicas). Requiere configuración, ver abajo. |
| C2 | `POST {DESBLOQUE_AR_PUBLIC_API}/huellaDirectory` `{data:{}}` → `{result:{shops:[…]}}` | kids lee de ar | **Implementado**; probado con respuesta simulada. **No se pudo ejecutar contra producción desde el entorno de desarrollo** (sin salida a esa red): hay que verificarlo en el primer despliegue. |
| C3 | Recursos de marca (SVG de Bloqui, Rumbi, Firu) | copia manual | Copiados de `web/public/identidad/personajes/` |

Campos de C2 que kids usa: `name`, `locality`, `province`, `commitments{id→declared|pending|verified}`. Kids **descarta** dirección, horarios, ubicación y notas, y solo muestra compromisos `verified`.

## Configuración externa necesaria (no se hizo ni se simuló)
1. **Firebase (proyecto de desbloque.ar):** Authentication → Settings → *Authorized domains* → agregar `kids.desbloque.ar` (y `localhost` para desarrollo). Sin esto, el inicio de sesión del adulto en kids falla.
2. **Variables de kids:** `DESBLOQUE_AR_FIREBASE_PROJECT_ID` (id del proyecto de Firebase de desbloque.ar, visible en su `.firebaserc`), `VITE_FIREBASE_*` (config web pública del mismo proyecto).
3. **Proyecto de Firebase nuevo para kids** (Firestore, modo producción, reglas de `firestore.rules`) y su cuenta de servicio en `KIDS_FIREBASE_SERVICE_ACCOUNT`.
4. **DNS:** `kids` CNAME → Vercel (`cname.vercel-dns.com`); agregar el dominio en el proyecto de Vercel de kids (HTTPS automático).

## Cambios propuestos en desbloque.ar (OPCIONALES, no aplicados)
El repo principal **no se tocó**. Para una integración más cómoda se proponen, como PR independientes y compatibles hacia atrás:
- **P1 — Acceso desde la app:** un enlace «Mundo kids» en el menú de la cuenta (`https://kids.desbloque.ar/padres`). Solo UI.
- **P2 — Mejor endpoint comunitario:** `kidsCommunity` público que ya devuelva los datos filtrados para chicos (hoy kids filtra del lado propio). Reduce el acoplamiento al formato de `huellaDirectory`.
- **P3 — Campañas con comercios (futuro):** un endpoint público de campañas «aptas para chicos» que un administrador de desbloque.ar marque explícitamente. Los comercios **nunca** reciben datos de chicos ni contactan; solo aportan contenido y recompensas virtuales vía campañas gestionadas por adultos.
- **P4 — CSP/CORS:** no hace falta CORS en desbloque.ar porque kids llama a sus datos públicos **desde su servidor**, no desde el navegador.

## Pendiente (no incluido en el MVP, declarado)
Catálogo de iniciativas comunitarias y campañas/eventos más allá de Huella; recompensas virtuales provistas por comercios; vinculación explícita «adulto en desbloque.ar ↔ espacio familiar» visible desde desbloque.ar (hoy el vínculo es el `uid` de Firebase); revocación de tokens de Firebase (kids no consulta el estado «revocado» de la cuenta del adulto, solo vigencia y firma).

# Arquitectura de desbloque.kids

## 1. Qué encontramos en desbloque.ar (análisis del repo `verdefabro/promo`, rama `main`)
- **Stack:** React + TypeScript + Vite (`web/`), funciones de servidor en Vercel (`api/[fn].ts`, `POST /api/<operación>` con cuerpo `{data}` y respuesta `{result}`), Firebase Auth + Firestore (proyecto `juegodeloslocales`), reglas de Firestore, plan gratuito (Spark + Vercel Hobby).
- **Autenticación:** una sola cuenta por persona (Google o correo/contraseña). El servidor verifica el **ID token de Firebase** y toma los roles de *custom claims* (`superadmin`, `business_admin`, `customer`, `merchant`, `pro`). Modos Cliente/Comercio/Profesional con la misma cuenta (`docs/CUENTA-UNICA.md` del repo principal).
- **Endpoints públicos** (sin sesión, solo lectura, con caché): `publicDirectory`, `publicBusiness`, `huellaDirectory`, `huellaOrgs`, `huellaFeed`.
- **Personajes:** Bloqui, Rumbi y Firu existen como SVG oficial (`web/public/identidad/personajes/*.svg`, estilo plano con contorno `#17152B`) y el repo documenta reglas de uso (no inventar poses nuevas; Rumbi solo tiene «saludo»).
- **No existe** ningún concepto de menores, cuentas familiares ni consentimiento parental. Tampoco hay API de servicio a servicio ni CORS para otros orígenes.

## 2. Principio: dos productos, un ecosistema
| | desbloque.ar | desbloque.kids |
|---|---|---|
| Repo / despliegue | `verdefabro/promo` (Vercel `desbloque.ar`) | `desbloque-kids` (Vercel `kids.desbloque.ar`) |
| Base de datos | Firestore `juegodeloslocales` | Firestore **propio** (proyecto Firebase distinto) |
| Quién entra | Clientes, comercios, profesionales, equipo | Adultos responsables y, mediante ellos, los chicos |
| Identidad | Firebase Auth | Reutiliza la identidad del adulto; los chicos no tienen cuenta |
| Administración | Superadmin de desbloque.ar | Panel propio, permisos propios (`KIDS_ADMIN_UIDS` / `staff/`) |

## 3. Qué se comparte y qué no
**Se comparte (por contrato, nunca por código copiado ni por base común):**
1. **Identidad del adulto** — su ID token de Firebase (solo se usa el `uid`; kids ignora los roles de desbloque.ar).
2. **Marca y personajes** — los tres SVG oficiales se copian como recursos de marca en `web/public/brand/` (origen: `identidad/personajes/` del repo principal). Si cambian, se actualizan a mano a propósito.
3. **Información pública de comercios** — `POST https://desbloque.ar/api/huellaDirectory` (endpoint ya público), filtrado a nombre, zona y compromisos *verificados*.

**No se comparte (separado a propósito):** base de datos, sesiones, inventarios y recompensas (los de kids son virtuales y no valen dinero), panel administrativo, permisos, código de interfaz, ciclo de despliegue, pruebas.

## 4. Autenticación entre aplicaciones
No se asume que compartir dominio comparta sesión: `desbloque.ar` y `kids.desbloque.ar` son orígenes distintos, la autenticación va **siempre por encabezado `Authorization`** (nunca cookies; `credentials: 'omit'`).
- **Adulto:** inicia sesión en kids con Firebase Auth (mismo proyecto de desbloque.ar, con `kids.desbloque.ar` agregado a *dominios autorizados*). Kids verifica el token **sin ningún secreto**: firma RS256 con las claves públicas de Google, `iss`/`aud` = proyecto de desbloque.ar, vigente, correo verificado (`api/_lib/lib/auth.ts`, probado con claves reales generadas en las pruebas). La sesión del adulto vive en `sessionStorage` y se cierra al cerrar el navegador.
- **Acciones sensibles** (eliminar perfil, revocar sesiones, borrar todo) exigen `auth_time` de menos de 10 minutos; si no, la web pide re-autenticación.
- **Niño:** sesión propia de kids (JWT HS256, 8 h, `aud=kids-child`, `sub=perfil`, versión de sesión). Se obtiene por (a) «Entrar como…» del adulto en el mismo dispositivo (el adulto cierra su sesión al hacerlo) o (b) **código de 8 caracteres de un solo uso, 10 minutos**, con límite de intentos. El adulto puede revocar todas las sesiones (sube `sessionVersion`).
- Un token de niño no sirve como adulto ni al revés (audiencias y algoritmos distintos; hay pruebas).

## 5. Aislamiento de fallas
- Kids solo **lee** de desbloque.ar un endpoint público, con timeout de 5 s y caché de 10 min. Si desbloque.ar cae, kids sigue funcionando (muestra «no disponible»).
- Desbloque.ar no necesita saber que kids existe: **no hay cambios obligatorios en el repo principal** (ver `INTEGRACION-DESBLOQUE-AR.md`).
- Contenido (misiones, accesorios, huevos…) con un registro inválido se ignora sin romper el sitio.

## 6. Modelo de datos (Firestore propio, solo escribe el servidor)
`guardians/{uid}` (consentimiento) · `children/{id}` (apodo, franja de edad, avatar, inventario, progreso, uso diario) · `linkCodes/{hash}` · `audit/*` · `content/*` (cambios del panel) · `config/flags` · `staff/{uid}` · `stats/global` (contadores) · `rateLimits/*` · `adminAudit/*`. Reglas de Firestore: **todo denegado** al navegador.

## 7. Escalabilidad
- Mundo, lugares, juegos, misiones, huevos, accesorios y personajes son **datos** (`shared/catalog.ts` + panel). Agregar un lugar = un registro + una escena; un accesorio = un registro que reutiliza un dibujo (o un dibujo nuevo en `avatarArt.tsx`); una misión o un huevo = JSON desde el panel; un personaje = su arte oficial + un registro.
- Cada perfil es un solo documento (lecturas/escrituras baratas, transaccionales). Límite conocido: `stats/global` es un único documento de contadores (≈1 escritura/s sostenida en Firestore); si crece, pasar a contadores fragmentados.
- Todo funciona en planes gratuitos (Vercel Hobby + Firebase Spark).

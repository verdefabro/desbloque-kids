# Configuración y despliegue

## Entornos
| | Desarrollo | Producción |
|---|---|---|
| Web | `npm run dev` (127.0.0.1:5174) | `https://kids.desbloque.ar` (Vercel, rama `main`) |
| API | `npm run api:dev` (memoria, `KIDS_DEV_AUTH=1`) | `/api/*` en Vercel |
| Datos | Memoria (se pierden al reiniciar) | Firestore **propio** de kids |
| Adultos | `VITE_DEV_AUTH=true` (usuario de prueba) | Firebase Auth de desbloque.ar |

Los modos de desarrollo (`dev:` tokens, memoria) **se rechazan en producción** (`VERCEL_ENV=production`): sin base de datos configurada el servidor responde 503 en lugar de usar memoria.

## Pasos de publicación
1. Crear el proyecto de Firebase de kids (Firestore en modo producción) y publicar `firestore.rules` (todo denegado). Generar una cuenta de servicio.
2. Crear el proyecto de Vercel desde este repo. Dominio `kids.desbloque.ar` (CNAME `cname.vercel-dns.com`). HTTPS lo emite Vercel.
3. Variables (ver `.env.example`): `DESBLOQUE_AR_FIREBASE_PROJECT_ID`, `KIDS_SESSION_SECRET` (≥32 caracteres aleatorios), `KIDS_FIREBASE_SERVICE_ACCOUNT`, `KIDS_ADMIN_UIDS`, `KIDS_IP_SALT`, `KIDS_ALLOWED_ORIGINS`, `DESBLOQUE_AR_PUBLIC_API`, y las `VITE_FIREBASE_*` públicas.
4. En Firebase de **desbloque.ar**: agregar `kids.desbloque.ar` a *Authorized domains*.
5. Secreto de GitHub `KIDS_FIREBASE_SERVICE_ACCOUNT` para el workflow mensual de retención.
6. Probar de punta a punta: login de adulto → consentimiento → perfil → código → sesión del niño → misión con aprobación → huevo → panel admin.

## CORS
Solo `KIDS_ALLOWED_ORIGINS` (por defecto `https://kids.desbloque.ar`); sin comodines ni cookies.

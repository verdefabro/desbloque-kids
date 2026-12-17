# Seguridad y privacidad infantil (privacidad desde el diseño)

| Requisito | Cómo se cumple | Dónde |
|---|---|---|
| Datos mínimos | Solo apodo (validado, sin símbolos), franja de edad (nunca fecha de nacimiento) y progreso. Del adulto solo `uid` y la fecha/versión del consentimiento (sin correo). | `domain/child.ts`, `guardian.ts`; prueba «guarda solo el apodo…» |
| Sin chat / mensajes / perfiles públicos / publicaciones | No existe ninguna función ni endpoint de ese tipo. El dibujo del taller no se guarda ni se envía. | — |
| Sin ubicación ni fotos | No se piden; `Permissions-Policy` bloquea cámara, micrófono y geolocalización. | `vercel.json` |
| Sin publicidad, rastreadores ni compras | Sin scripts de terceros (CSP restringida), sin analítica externa, sin precios ni pagos. Recompensas virtuales; sin conversión a dinero. | `vercel.json`, `shared/catalog.ts` |
| Nada a comercios | Los comercios no tienen endpoint, rol ni dato de kids. La información comunitaria es solo hacia el niño y se filtra a nombre/zona/ayuda. | `publicApi.ts`; prueba `toKidShops` |
| Control en backend | Cada operación valida la identidad y la propiedad del perfil en el servidor; el cliente nunca decide recompensas, tiempo ni inventario. | `handlers/*`; pruebas de propiedad ajena |
| Sesiones y credenciales | Tokens por encabezado (sin cookies), adulto en `sessionStorage`, niño con JWT de 8 h revocable, código de un solo uso con límite de intentos, re-autenticación en acciones sensibles. | `lib/auth.ts` |
| APIs de integración protegidas | Verificación criptográfica de `iss`/`aud`/firma/vigencia; CORS solo para orígenes de kids; errores internos sin detalles; solo POST y operaciones registradas. | `dispatch.ts`, `api/[fn].ts` |
| Retención y eliminación | El adulto elimina un perfil o todo su espacio; descarga de datos; borrado automático a los 18 meses de inactividad, auditoría a los 12 meses. | `retention.ts`, workflow mensual |
| Registro de acciones | Consentimiento, altas/bajas, ajustes, códigos, sesiones, aprobaciones. Visible para el adulto. | `audit/*` |
| Administración sin datos privados | El panel solo recibe contadores y contenido; no hay endpoint que devuelva datos de un niño a un administrador. Permisos propios, no heredados de desbloque.ar. | `admin.ts`; pruebas |
| Seguridad de las misiones | Toda actividad del mundo real exige un adulto, lleva un aviso de seguridad obligatorio (validado también para contenido nuevo) y **no da recompensa hasta que el adulto la aprueba**. Ningún texto invita a acercarse o tocar animales desconocidos. | `content.ts`, `kid.ts`, `guardian.ts` |
| Contenido del panel | Sin HTML ni SVG libre; sin enlaces, correos ni teléfonos en textos infantiles. | `validateContent` |

## Límites honestos
- Las estrellas de un juego las **informa el navegador**: no se puede verificar el desempeño real. Por eso hay topes diarios (5 partidas premiadas por juego, 3 huevos por juegos) y todo es virtual.
- El límite de tiempo cuenta lo que informa el navegador cada 30 s (máx. 70 s por aviso): frena el uso normal, no a un cliente adulto-hostil.
- `Entrar como…` en el mismo dispositivo cierra la sesión del adulto; un chico con acceso físico al dispositivo no llega al panel, pero un código impreso o anotado puede usarse hasta 10 minutos si el adulto lo deja a la vista.
- Los datos se guardan sin cifrado a nivel de campo (solo el cifrado en reposo de Firebase).

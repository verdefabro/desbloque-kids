# Requisitos legales y de consentimiento a revisar antes del lanzamiento

> Este documento **no es asesoramiento legal**. Lista lo que debe revisar un abogado o abogada especializado en datos personales y derechos de niñez en Argentina **antes** del lanzamiento público. El texto de consentimiento del producto es un borrador (`web/src/lib/consent.ts`, versión `2026-12-v1`).

## Marco a revisar
- Ley 25.326 de Protección de los Datos Personales y su decreto reglamentario; criterios de la Agencia de Acceso a la Información Pública (AAIP) y estado de la reforma en trámite.
- Ley 26.061 de Protección Integral de los Derechos de Niñas, Niños y Adolescentes (interés superior, derecho a la intimidad) y el Código Civil y Comercial (capacidad y representación).
- Convención sobre los Derechos del Niño. Normativa de defensa del consumidor para la parte comercial de desbloque.ar.
- Si hubiera usuarios en otros países: reglas locales (por ejemplo COPPA/GDPR-K) — hoy el producto apunta solo a Argentina.

## Puntos a definir con el profesional
1. **Consentimiento parental:** texto definitivo, forma de verificación de que quien consiente es adulto responsable (hoy: cuenta verificada de desbloque.ar + declaración + registro con versión y fecha) y si se requiere un mecanismo más fuerte.
2. **Edad de los usuarios:** el producto define 4–12 años. Definir qué pasa a los 13+ y si el adulto puede mantener el perfil.
3. **Política de privacidad y términos** públicos, con identificación del responsable de la base de datos y su domicilio.
4. **Registro de la base de datos** ante la AAIP (Registro Nacional de Bases de Datos), si corresponde.
5. **Finalidad y conservación:** validar los plazos (18 meses de inactividad; 12 meses de auditoría).
6. **Derechos ARCO:** acceso (descarga disponible), rectificación (el adulto edita apodo/edad), supresión (eliminación disponible). Definir el canal de reclamos.
7. **Proveedores:** Vercel y Google/Firebase como encargados de tratamiento; transferencia internacional de datos y cláusulas aplicables.
8. **Contenido educativo y de bienestar animal:** revisar con especialistas (veterinaria, educación) los textos de las misiones.
9. **Comercios con Huella:** confirmar que mostrar a comercios verificados a menores no constituye publicidad dirigida; mantener la regla de no contacto.
10. **Brecha de seguridad:** procedimiento de notificación.

## Hecho en el producto (verificable en el código)
Consentimiento versionado y registrado · sin datos de contacto de chicos · sin publicidad/compras/chat · eliminación y descarga · retención automática · aprobación del adulto para lo presencial.

# Trama

Sistema para subir piezas de Instagram, revisarlas y programarlas. Publicado en [isomkt.vercel.app](https://isomkt.vercel.app).

## Inicio

Con Node.js 24, ejecutá `npm install` y después `npm start`, y abrí [Trama](http://127.0.0.1:4317).

Los datos viven en **Supabase**: tablas en Postgres (esquema `trama`) y archivos en Storage (bucket privado `trama`). El servidor crea las tablas, el bucket y los datos de prueba la primera vez. Necesita estas variables en `.env.local` (no se sube a git) y en Vercel:

- `DATABASE_URL`: cadena del pooler de Supabase en **modo sesión** (puerto 5432). El modo transacción (6543) deja consultas colgadas.
- `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`: solo las usa el servidor.
- Opcionales: `TRAMA_SCHEMA` (por defecto `trama`), `TRAMA_BUCKET` (`trama`) y `PORT` (4317).

Los archivos se suben desde el navegador directo a Storage con una URL firmada, hasta 50 MB. El servidor verifica el permiso antes de entregar la URL y revisa el tipo real del archivo antes de guardarlo. Para ver un archivo, el servidor comprueba el permiso y redirige a una URL firmada que dura una hora.

1. Abrí **Nueva pieza**, cargá una foto JPG, PNG o WebP, o un Reel MP4 de hasta 50 MB y enviá a revisión.
2. Abrí la pieza desde **Aprobaciones**. Elegí **Aprobar** o **Pedir cambios**. Un pedido de cambios permite enviar una nueva versión, conservando el historial.
3. Una vez aprobada, elegí fecha y hora de Buenos Aires en **Programar para IG**. Desde **Calendario**, navegá por bloques de 30 días y seleccioná un día para ver sus piezas o cancelar su programación.
4. En **Meta Ads**, creá un borrador con una pieza aprobada, objetivo, presupuesto total en ARS y fechas. Guardalo y elegí **Dejar en pausa**. Podés volver a borrador para editarlo. Los estados se guardan en Supabase y no generan gasto.

La programación es simulada. El prototipo funciona en la dirección local. Publicar en Instagram requiere conectar la cuenta profesional y habilitar los permisos de Meta.

## Usuarios del piloto

Cada botón de ingreso abre una sesión distinta. También podés ingresar manualmente con `diseno`, `ejecutivo` o `cliente` y la contraseña de prueba `Trama-demo-2026`. Usá **Cambiar de usuario** en el menú superior para cerrar esa sesión y probar otro perfil.

- **Diseño** ve sus piezas, trabaja con versiones antes de la aprobación y puede descargar fotos de la biblioteca o armar un flyer vertical con foto y texto.
- **Ejecutivo / CM** ve todo el espacio de campaña, puede cargar fotos, preparar piezas, programarlas después de la aprobación y gestionar los borradores de Meta Ads. Las métricas disponibles en el piloto se calculan con los datos locales.
- **Cliente** revisa el contenido del espacio, aprueba o pide cambios. El historial registra el perfil que hizo cada acción.

Los accesos de demostración son públicos dentro del prototipo. Para incorporar personas reales, reemplazá los accesos de muestra y configurá cuentas individuales y una instalación con HTTPS.

## Interfaz

- **Aprobaciones**: bandeja con tarjetas grandes (foto o primer cuadro del Reel), formato, versión y aviso de *Nueva versión*. Debajo, las piezas esperando una nueva versión y las decididas recientemente.
- **Revisión**: la pieza en un área amplia, con el texto de Instagram, estado, versión e historial plegable. Si hay varias versiones, se pueden comparar (v1, v2…). Con las flechas ← → se recorren las pendientes. Después de decidir aparece la confirmación y el acceso a la siguiente pieza. En celular, **Aprobar** y **Pedir cambios** quedan fijos abajo, sin tapar el formulario. Se conserva el manejo de conflictos de versión.
- **Contenido**: filtros por estado con contadores, búsqueda y vista de lista o galería. Diseño ve sus pedidos de cambios en la lista.
- **Agenda**: el día de hoy, el día elegido y los días con piezas se distinguen entre sí. A la derecha está el detalle del día y la lista de piezas aprobadas sin fecha. Cancelar una programación pide confirmación.
- **Estudio** (Diseño y Ejecutivo): editor de fotos en el navegador: formatos 4:5, cuadrado y 9:16, filtros, ajustes, textos, formas, logo, plantillas, capas y deshacer. Los videos, Reels e historias se editan afuera y se suben ya terminados.
- **Fechas y urgencia**: cada pieza puede tener una fecha de publicación prevista. Contenido y Aprobaciones se ordenan por fecha y marcan lo atrasado, lo de hoy, mañana o los próximos días.
- **Pedidos de contenido**: el CM crea un pedido (qué hacer, formato, fecha de publicación e indicaciones). Diseño lo ve en Contenido ordenado por fecha y sube el material ahí mismo; la pieza pasa a revisión del Cliente. El CM puede editar o borrar el pedido mientras no tenga material.
- **Cliente**: decide con ✓ (aprobar) o ✗ (no va, con comentario obligatorio) directamente desde cada tarjeta de Aprobaciones, sin abrir la pieza, o desde la vista grande. Tiene una Agenda de solo lectura con lo programado y lo que está en camino.
- **Formatos**: Foto, Reel (MP4) e Historia (foto o MP4).
- **Meta Ads**: presupuesto planificado separado entre borradores y campañas en pausa, estimación diaria y aviso de simulación.
- Tipografía Manrope local (`public/fonts/`), navegación lateral en escritorio y barra inferior según el rol en celular.

Para probar sin tocar los datos reales, usá otro esquema: `TRAMA_SCHEMA=trama_test PORT=4400 npm start`. Al terminar, borralo con `drop schema trama_test cascade`.

## Imágenes de prueba

Las imágenes [huerta](public/images/huerta.jpg), [barrio](public/images/barrio.jpg) y [agenda](public/images/agenda.jpg) se generaron con ImageGen integrado y se recortaron para sus vistas previas.

> Create one 1536x1024 landscape photographic contact sheet, three equal-sized vertical panels edge-to-edge with absolutely no margins, gaps or dividers, for splitting into three distinct thumbnail photographs for a fictional Argentine neighborhood community calendar app. Panel 1 left third: three volunteers in a civic community garden tending vegetable planters in bright clear daylight, cool turquoise shadows and green foliage. Panel 2 middle third: sunny pedestrian neighborhood street with leafy tree and corner café in Argentina, orange terracotta tones. Panel 3 right third: overhead editorial photograph of a stack of purple notebooks and lavender papers with generic geometric decorations on an ivory table. Contemporary editorial photography, tasteful and human, no legible words, no logos, no political messages, distinct full-bleed compositions. Each vertical panel must be independently croppable.

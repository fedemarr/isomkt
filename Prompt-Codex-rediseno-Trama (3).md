# Rediseñar Trama

Actuá como responsable de diseño de producto y desarrollo frontend. Trabajá sobre el repositorio actual de Trama y entregá una versión funcional en el mismo proyecto. Busco que la aplicación se vea más cuidada, fácil de recorrer y rápida. Empezá por **Aprobaciones**, que es donde el cliente toma decisiones y donde una mejora visual aporta más. Extendé el mismo lenguaje visual a las demás pantallas.

## Producto y alcance

Trama es un sistema de operación de redes para una campaña. Diseño carga o arma piezas, el cliente las revisa y el Ejecutivo o CM programa las que tienen aprobación. El equipo también usa una biblioteca de fotos, una agenda de 30 días y un módulo de pauta Meta Ads. El piloto corre localmente con datos de prueba.

Revisá primero `README.md`, `package.json`, `public/index.html`, `public/style.css`, `public/app.js`, `public/agenda.js` y las rutas correspondientes de `server.mjs`. Abrí la aplicación con `npm start` y recorré los tres perfiles. El proyecto usa Node.js, HTML, CSS, JavaScript y SQLite. Reutilizá los componentes y la lógica existentes que ya resuelven el flujo.

En esta entrega, el trabajo principal es diseño visual y usabilidad. Conservá las rutas, las sesiones, los permisos verificados en el servidor, los datos del piloto, las versiones de piezas y su historial. La publicación y la pauta siguen siendo simulaciones. Usá los perfiles de prueba del proyecto y las imágenes existentes de `public/images/`. Si necesitás probar escrituras, levantá una instancia con una base aislada mediante `TRAMA_DB` y otro puerto mediante `PORT`.

## Dirección visual

Diseñá una herramienta editorial contemporánea en español rioplatense. La identidad de Trama puede mantener el violeta, con una base clara cálida, tinta oscura y una paleta de estados sobria. Usá el violeta para las acciones principales y los estados activos. Busco jerarquía de tipografía, aire entre bloques, grillas alineadas y superficies con contraste. Una tipografía sans de pantalla, como Manrope o Instrument Sans, es una opción. Si sumás una fuente, mantenela local y usá una buena alternativa del sistema.

Dale protagonismo a las fotos y a los Reels. Que el contenido de cada pieza tenga más peso visual que los íconos y la decoración del panel. Usá bordes, sombras y color con moderación. Evitá los textos de relleno, títulos duplicados y badges que no expliquen un estado o una acción. Mantené las etiquetas de prueba donde ayudan a entender qué ocurre.

Rediseñá la navegación como parte del producto. En escritorio, debería ser fácil ubicar la sección activa y el perfil actual. En celular, las opciones visibles tienen que ajustarse al rol y ser fáciles de tocar. Dejá accesible **Cambiar de usuario**. Usá iconografía consistente y estados claros para foco, carga, error, vacío y acciones deshabilitadas.

## Pantallas

### Aprobaciones y revisión de una pieza

Esta es la pantalla de mayor prioridad. Quiero una bandeja visual con tarjetas de las piezas pendientes. Mostrá una miniatura reconocible, el título, el formato y la versión. Usá el espacio disponible para que el cliente pueda identificar el contenido antes de abrirlo.

Al abrir una pieza, presentá la foto o el video en un área amplia, con el texto de Instagram, el estado y la versión visibles. En escritorio, podés mostrar la pieza y los controles lado a lado. En celular, ordená la vista como un recorrido natural y mantené **Aprobar** y **Pedir cambios** al alcance sin cubrir contenido ni romper el teclado del formulario. El historial puede quedar plegado, con acceso visible.

El cliente debe poder aprobar o escribir el ajuste en esa misma pantalla. Mostrá una confirmación clara y actualizá la bandeja. Si la pieza cambió mientras estaba abierta, conservá el manejo de conflictos de versión. El CM puede ver la revisión y su estado con los permisos de su perfil. Las acciones de aprobación corresponden al Cliente.

### Contenido

Conservá la búsqueda, los filtros por estado y el acceso a cada pieza. Refiná la lista y los contadores para que la vista se pueda escanear rápido. Que el título, la miniatura, el estado y la fecha de programación se distingan a simple vista. En celular, convertí la información en una composición cómoda de leer sin desplazamiento horizontal.

Diseño debe poder subir una foto o un Reel, editar mediante una nueva versión y ver sus propios pedidos de cambios. El CM ve el contenido del espacio y agenda piezas aprobadas. El Cliente ve el contenido de su campaña y el estado de cada pieza.

### Fotos de campaña y flyer

Presentá la biblioteca como una galería con fotos amplias, nombres legibles y acciones concretas. El CM puede subir material. Diseño y CM pueden descargarlo o abrir la plantilla de flyer.

En el editor de flyer, mantené visibles la vista previa vertical y los campos de título, texto secundario y color. Actualizá la vista previa usando el editor existente y conservá **Usar como pieza**, que lleva el resultado al mismo flujo de revisión.

### Agenda

Conservá la navegación de **30 días** y el botón **Hoy**. Diferenciá con claridad el día de hoy, el día seleccionado y los días con piezas programadas. En escritorio, mostrá hora y título abreviado cuando entren. En celular, alcanza con un indicador por día y el detalle de las piezas debajo de la grilla. Mostrá que las horas corresponden a Buenos Aires y conservá la acción de cancelar una programación.

### Meta Ads

Busco una pantalla de trabajo para Ejecutivo o CM, con una vista legible de la pauta planificada. Mostrá nombre, pieza, objetivo, estado, fechas y presupuesto en ARS. Usá los datos locales para distinguir el presupuesto planificado y los borradores o campañas de prueba en pausa. Conservá el formulario y las transiciones actuales. Presentá claramente el carácter simulado de estas campañas.

### Ingreso y cambio de perfil

Aplicá la identidad del sistema a la pantalla de ingreso. Los tres accesos de prueba tienen que explicar en una línea qué puede hacer cada perfil. El perfil activo debe ser reconocible a lo largo de la navegación.

## Verificación y entrega

1. Implementá el rediseño en el proyecto. Revisá el resultado en un navegador a unos 1440 px y a unos 390 px de ancho. Comprobá contraste, foco por teclado, mensajes, formularios y que el contenido no desborde en celular.
2. Probá con sesiones separadas para Diseño, Cliente y Ejecutivo/CM. Cargá una foto como CM, armá un flyer o subí una pieza como Diseño, pedí cambios como Cliente, subí una segunda versión, aprobala y programala como CM. Revisá que el historial y la agenda reflejen las acciones y que los controles de cada perfil coincidan con sus permisos.
3. Creá un borrador de Meta Ads usando la pieza aprobada y probá el cambio a pausa. Confirmá que los datos se sigan viendo al recargar. El resultado sigue siendo una simulación local.
4. Entregá el enlace de la app local, una captura de Aprobaciones en escritorio, una captura de revisión en celular y un resumen breve de lo que implementaste y verificaste. Si alguna decisión visual queda abierta o alguna prueba falla, indicá cuál.

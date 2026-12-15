# SUBJECT-herramientas

App de Imperium v13 con **herramientas misceláneas** que van creciendo con el
tiempo. No se instala por defecto; otras apps pueden **requerirla**
(`dependsOn: ["subject-herramientas"]`) y **usar sus capacidades** sin abrirla
(ver *Uso desde otras apps*).

| | |
|--|--|
| Catalog id | `SUBJECT-herramientas` |
| Technical id | `subject-herramientas` |
| Image | `ghcr.io/opus-perpetuus/subject-herramientas:<versión>` |
| SQL schema | `subject_herramientas` |
| Repo | `Opus-Perpetuus/imperium-subject-herramientas` |

```bash
bun install
bun test                # conformance + specs de cada herramienta
bun run local           # contra el núcleo v13 en :3100 (yarn dev:modular:stack)
bun run manifest:emit   # regenera manifest.json tras tocar módulos o menús
```

## Herramientas

| Herramienta | Qué hace | Módulos (`resource`) |
|---|---|---|
| **Tablas personalizadas** | Bases de datos a medida sin programar: diseñador guiado (columnas escritas como texto, tipo adivinado por el nombre, cálculos y totales guiados, valores fijos), plantillas; fotos con miniatura en listas, opciones de enlaces e impresos; cada registro se edita desde «Ver tabla» y guarda su historial; cierres con nombre, fecha y datos propios que se comparan entre sí o contra lo actual; reportes en PDF o PNG con nombre. | `herr-tablas`, `herr-registros`, `herr-cierres` |
| **Reparto a domicilio** | Jornadas de reparto con vehículo (el registro es la app **Vehículos**, dependencia; aquí solo los ajustes de reparto: tanque, medidor, calibración), pedidos con precio automático desde un catálogo, directorio de domicilios con enlaces a mapas, gastos, caja y liquidación, recargas de combustible con calibración del medidor, rutas GPS con detección de paradas. | `herr-jornadas`, `herr-pedidos`, `herr-gastos`, `herr-caja`, `herr-vehiculos`, `herr-domicilios`, `herr-etiquetas`, `herr-recargas`, `herr-rutas`, `herr-menu-categorias`, `herr-menu-tamanos`, `herr-menu-productos`, `herr-menu-extras`, `herr-menu-complementos`, `herr-menu-promos` |
| **Teléfono** | Reglas del contestador automático (a quién contestar, rechazar o silenciar; locución), registro de llamadas. La ejecución (filtrar y contestar llamadas) es **solo de la app Android**. | `herr-telefono` |
| **Asistente de voz** | Interpreta órdenes en español (intención + datos) y las ejecuta sobre Reparto. Escuchar y hablar es **solo de la app Android**; el intérprete sirve también para una caja de texto. | `herr-voz` |
| **Agenda** | Eventos con recordatorio o alarma y una nota Markdown. Las alarmas las programa la app Android. | `herr-agenda` |
| **Utilidades** | Servicios sin tabla para otras apps: evaluar fórmulas, Markdown → HTML, geodesia, análisis de rutas. | `herr-utilidades` |

## Contrato de nombres

Los nombres de recurso de Imperium son **globales** (`pedidos`, `vehicle`,
`ruta`, `sync`… ya existen en otras apps), así que todo lo de esta app lleva
prefijo `herr-`.

- Módulo = una tabla: `src/modules/herr-<nombre>/herr-<nombre>.{routes,tables,pages}.ts`
  (+ `.flow.ts` para rutas propias). Tabla SQL = recurso con `_`
  (`herr-menu-tamanos` → `herr_menu_tamanos`).
- Lógica pura (sin `ctx`, sin HTTP) en `src/lib/<tema>/` con su `.spec.ts`.
- Página feature-shell de cada CRUD: id `herramientas.<recurso>`, path
  `<recurso>`. Páginas propias (descriptor `nox.*`): `herramientas.herr-<nombre>`.
- Permisos: `subject.herramientas.<recurso>.read|write` (los deriva el kit).
- Dos menús distintos:
  - **Lanzador de Imperium** (lo que ve el usuario): lo arma el núcleo desde
    `modular/catalog.json` → `menus[]` del monorepo. Root `herramientas-menu-root`;
    carpetas `herramientas-nav-<herramienta>`; hojas `herramientas-<segmento>` con
    path `/<segmento>`, que el front resuelve por `LEAVES` de
    `frontend/.../subject-home/launcher-leaf.ts`.
  - **Menú del manifiesto** (`menu` de cada `define_module`): ids
    `herramientas.<segmento>`, `pageId` y `path` sin barra. Solo describe las
    páginas de la app; el lanzador no lo lee.
- Columnas base de toda tabla: `id, name, description, is_active, ref,
  search_field, created_by, custom_data, payload, created_at, updated_at`.
- Todo texto de UI, comentarios y nombres de dominio en **español**.
- Fechas y horas en la zona del negocio (`HERRAMIENTAS_ZONA`, por defecto
  `America/Mexico_City`): `fecha_hoy`, `hora_ahora`, `sello_ahora` y `solo_dia`
  de `src/lib/comun.ts`; nunca `toISOString()` para «hoy».
- Imágenes (papelito, ticket, fotos): el formulario manda data URL;
  `subir_foto` / `guardar_imagen` las suben como adjunto (`nox.files`) y en la fila
  queda la URL (`/api/media/:id`). Si el núcleo no devuelve URL, falla (502): nunca
  se guarda un "undefined". Las fotos de un registro guardan además la miniatura que
  da el núcleo en `herr_registros.miniaturas` (clave → data URL): listas, opciones de
  datalist e impresos la pintan en línea, porque desde la APK un `<img>` a
  `/api/media` sale sin la cookie de sesión.

## Fórmulas de la columna «Cálculo»

Motor propio (`lib/formulas/motor.ts`): se parsea a un árbol y se evalúa; nunca se usa `eval`. Errores de sintaxis, funciones o tablas que no existen y anidación excesiva salen como `⚠ …` en la celda; el diseñador no deja guardar columnas o tablas inexistentes ni ciclos (`Ciclo de cálculo: A.x → B.y → A.x`, también entre tablas).

- Operadores `+ − × ÷ ^ = != > >= < <=`, `y`/`o`/`no()` anidados sin límite con paréntesis; `si(cond, a, b)` anidable y perezoso; `+` con texto concatena.
- Filas de la misma tabla: `sumasi`, `cuentasi`, `promediosi`, `minimosi`, `maximosi`, `buscarsi` (primer valor) y `unirsi` (textos unidos, separador opcional). Dentro, `{col}` es de cada fila y `{actual:col}` del registro que se calcula (`{actual:_id}` = su id).
- Otra tabla: `tabla_suma("Tabla", {col}, cond?)`, `tabla_cuenta("Tabla", cond?)`, `tabla_promedio`, `tabla_minimo`, `tabla_maximo`, `tabla_buscar`, `tabla_unir("Tabla", {col}, cond?, sep?)`. Se escribe con el nombre; se guarda con el id (renombrar la tabla no rompe la fórmula).
- Enlace: `{cliente.telefono}` lee la columna del registro enlazado (varios: suma números, une textos).

Ejemplos: `sumasi({monto}, {estado} = "pagado" y {moto} = {actual:moto})` · `tabla_suma("Inventario", {cantidad}, ({categoria} = "Vino" o {categoria} = "Cerveza") y {almacen} = {actual:almacen})` · `si({total} > 100, "Cliente: " + {cliente.nombre}, "")`.

En el diseñador (columna Cálculo → Editar), «Tomar de otra tabla o con condiciones» arma la fórmula eligiendo qué hacer, la tabla, la columna y hasta 4 condiciones (Todas/Al menos una) contra un valor o una columna de este registro; lo armado reemplaza la fórmula o entra en su `{?}`.

**Recalcular.** Nada se empuja al guardar la tabla origen: cada vista (lista, buscar, totales, imprimir, cierre, vista previa, escaneo) recalcula en vivo y lee cada tabla externa una vez por petición, así el cambio en el origen se ve en la siguiente vista. Lo que no depende del registro (`tabla_*` sin `{actual:…}`) se calcula una vez por vista. Si la tabla no lee otras no hay consultas extra. Las cadenas de tablas se recalculan hasta 3 de distancia (`MAX_CADENA_TABLAS`); más allá, o en un ciclo, se usan los calculados guardados. Los `calculados` guardados de un registro (y el índice de búsqueda) se refrescan al guardar ese registro.

## Rutas propias (además del CRUD de cada módulo)

| Ruta | Para qué |
|---|---|
| `GET /herr-tablas/plantillas` · `POST /herr-tablas/desde-plantilla` | Plantillas de tabla listas para usar |
| `POST /herr-tablas/nueva` `{name, columnas}` | Tabla nueva con las columnas escritas como texto (una por renglón; `Categoría: A, B` es una lista) |
| `POST /herr-tablas/:id/campos` · `PATCH\|DELETE /herr-tablas/:id/campos/:clave` | Diseñador: agregar (tipo `auto` = por el nombre), editar (incluye `posicion`, fórmula guiada `operacion`+`dato_a`+`dato_b` y `enlace` = id de la tabla enlazada; en una columna «Código (escáner)» `escaner_formatos` todos\|qr\|barras, `escaner_destino` otra columna donde copiar lo leído, `escaner_plantilla` URL con `{valor}` (http/https o ruta «/»), `escaner_abrir_url`, `escaner_buscar` en esta tabla, `escaner_continuo` y `escaner_mostrar` valor\|codigo\|ambos; la captura la pinta con `nox.input-scanner` del núcleo y manda la metadata de lo leído como `<clave>@codigo`, que se guarda en `codigos` del registro) y quitar columnas. Responden `{id, modo, campo, v}` para el `then` del formulario |
| `PATCH /herr-tablas/:id/campos/:clave/opcion` | Qué se ve de un enlace al elegirlo: por parte de la opción (`ref_leyenda`, `ref_leyenda_secundaria`, `ref_descripcion`, `ref_descripcion_secundaria`) una columna (`columna_<parte>`) o una plantilla con los nombres entre llaves (`plantilla_<parte>`: `{Nombre} · Tel. {Teléfono}`); `ref_escaner` elige el registro escaneando el código de sus columnas «Código» |
| `PATCH /herr-tablas/:id/escaneo` | «Al escanear» de la tabla (Diseñar → Ajustes): `escaneo_accion` (`ninguna`, `nuevo`, `abrir_o_nuevo`, `reglas`) y `escaneo_columna` (una columna «Código», de texto o un enlace). «Ver tabla» pone un escáner que abre `/internal/herr-registro?tabla=…&escaneo={valor}`: el código va a la columna o, en un enlace, se elige el registro de la otra tabla cuyo «Código» (o texto) coincide; con `abrir_o_nuevo` se abre el registro que ya lo tenga; con `reglas` el escáner aplica las reglas al escanear sin abrir registro. Nuevas acciones: `ACCIONES_ESCANEO` en `lib/formulas/escaneo.ts` y su caso en `herr-registros.escaneo.ts` |
| `POST /herr-tablas/:id/reglas` · `DELETE /herr-tablas/:id/reglas/:regla` | Reglas al escanear (Diseñar → Reglas al escanear; `lib/formulas/reglas.ts`): condición por patrón de código (`*` comodín) y/o tabla de origen del código → `sumar`/`restar`/`poner` una cantidad (opcionalmente × una columna numérica del registro del código) en el registro abierto, el registro padre (un enlace), un registro **nuevo** de la tabla padre (se enlaza al abierto si el enlace estaba vacío), un registro nuevo de otra tabla o el de otra tabla que ya tenga ese código. Las columnas llegan como `<tabla>.<clave>`. Hasta 30 por tabla. Al borrar una columna o una tabla se quitan las reglas (de esa y de otras tablas) que la usaban y el mensaje dice cuántas |
| `POST /herr-registros/escanear` | `{formulario?, tabla_id?, id?, codigo?}`: aplica en orden todas las reglas que coinciden (`herr-registros.reglas.ts`). Con `formulario` (el del registro abierto, enviado por el escáner `__reglas` que va **dentro** del formulario de captura con `on_scan`), lo que toca al registro abierto **no se guarda**: vuelve en `data.set` (columna → valor) y el lanzador lo pone en el formulario sin recargar, así no se pierde lo no guardado; lo de otros registros se guarda al momento. Con solo `id`, se escribe en el registro guardado. Sin ninguno («Ver tabla», acción `reglas`), solo reglas que no piden registro (`submit_on_scan`). 404 si ninguna coincide, 409 si coinciden pero ninguna se pudo aplicar |
| `POST /herr-registros/escanear-enlace` | `{formulario, campo: "__enlace_<clave>", codigo}`: en un enlace **de varios registros** con «elegir escaneando», el escáner que va bajo la lista (con `on_scan`) agrega el registro de la otra tabla cuyo «Código» (o texto) es el leído; vuelve la lista en `data.set` sin guardar ni repetir. 404 si ningún registro tiene ese código |
| `POST /herr-tablas/:id/constantes` · `PATCH\|DELETE …/constantes/:clave` · `POST /herr-tablas/:id/resumenes` · `DELETE …/resumenes/:clave` | Valores fijos y totales (guiados con `tipo`+`campo` o con fórmula escrita con los nombres visibles) |
| `GET /herr-tablas/:id/resumen` | Agregados y resúmenes de la tabla |
| `POST /herr-tablas/:id/cerrar` `{nombre, fecha, …datos}` | Cierre: archiva las filas en `herr-cierres` (con miniaturas y el título de cada enlace del momento) bajo un encabezado en `herr_cierres_encabezados` (nombre, fecha, datos de `campos_cierre`, totales) y vacía la tabla. Sin cuerpo: «Cierre del <hoy>». Responde `{id, cierre, cierre_id, filas}` |
| `PATCH /herr-tablas/:id/cierres/:cierre` | Cambiar nombre, fecha o datos de un cierre hecho |
| `POST /herr-tablas/:id/cierres/comparar` `{c_<id>, actual, agrupar, medir}` | Qué comparar (dos o más cierres, o cierres y lo actual); responde los parámetros de `herr-tabla?modo=comparar` |
| `POST /herr-tablas/:id/campos-cierre` · `DELETE …/campos-cierre/:clave` | Diseñador › Cierre: datos que pide el formulario del cierre (texto, número, dinero, entero, sí/no, fecha, hora, lista, nota) |
| `POST /herr-tablas/:id/buscar` `{q}` | Búsqueda por prefijos sobre los registros |
| `POST /herr-tablas/:id/imprimir` `{nombre, formato, q, fotos, completo, r_<id>}` | Pedido de impresión (PDF o PNG con fotos; los marcados, o todos los que encuentra `q`; `nombre` es el título y el nombre del archivo; `completo` —apagado por defecto— agrega las columnas calculadas que la lista no enseña y, después del total, los valores fijos y los totales (resúmenes) calculados sobre lo impreso). Responde `{id, t}`: la hoja `herr-tabla?modo=impreso&t=…` entrega el archivo como enlace `data:` con `download` (el lanzador no descarga lo que responde una acción). Fuente Montserrat empaquetada en `src/lib/impresion/fuentes/`. Las columnas «Código» salen como la tabla las enseña: texto (con la nota de cada código si la columna tiene notas), el código **redibujado** en su formato leído (QR, EAN, Code 128…, con `bwip-js`; si el formato no acepta el texto, QR) o ambos; hasta 300 códigos dibujados por impreso, los demás como texto con aviso |
| `POST /herr-registros/captura` | Alta/edición de un registro con campos planos (lo usa el formulario dinámico); deja asiento en el historial como el CRUD. `GET /herr-registros` agrega a cada fila la miniatura de su primera foto como `foto` |
| `GET /herr-jornadas/activa` · `POST /herr-jornadas/iniciar` · `POST /herr-jornadas/:id/terminar` · `POST /herr-jornadas/:id/cambiar-vehiculo` | Ciclo de la jornada. `terminar` además entrega los cobros (sin devolver el fondo de cambio) y responde `{data, liquidacion}` |
| `GET /herr-jornadas/:id/liquidacion` · `POST /herr-jornadas/:id/liquidar` | Vista previa y confirmación de la entrega de cobros |
| `POST /herr-pedidos/cotizar` · `POST /herr-pedidos/:id/surtir` · `POST /herr-pedidos/:id/en-ruta` · `POST /herr-pedidos/:id/entregar` | Precio automático y estados del pedido |
| `POST /herr-domicilios/emparejar` `{lat, lon}` · `POST /herr-domicilios/aqui-mismo` · `GET /herr-domicilios/:id/mapa` · `POST /herr-domicilios/:id/entrega` | Domicilio más cercano (o candidatos si es ambiguo); alta o reutilización desde el GPS; enlaces a mapas; contar una entrega |
| `GET /herr-vehiculos/tanques` · `GET /herr-vehiculos/por-vehiculo/:vehiculo_id` · `GET /herr-vehiculos/:id/combustible` | Catálogo de tanques; ajustes de reparto de un vehículo de la app Vehículos; rendimiento y estimación de litros |
| `POST /herr-rutas/iniciar` · `POST /herr-rutas/:id/puntos` · `GET /herr-rutas/:id/informe` · `POST /herr-rutas/:id/terminar` | Ruta GPS: ingesta de puntos (desde Android), paradas en vivo e informe |
| `GET /herr-telefono/activa` · `POST /herr-telefono/decidir` · `POST /herr-telefono/llamadas` | Contrato con la app Android |
| `POST /herr-voz/interpretar` · `POST /herr-voz/ejecutar` | Texto → intención → acción |
| `GET /herr-agenda/rango?desde&hasta` · `GET /herr-agenda/recordatorios?desde&hasta` · `POST /herr-agenda/:id/hecho` | Agenda, recordatorios pendientes (para las alarmas de Android) y marcar hecho |
| `POST /herr-utilidades/formula` · `POST /herr-utilidades/markdown` · `POST /herr-utilidades/geo/distancia` · `POST /herr-utilidades/geo/enlaces` · `POST /herr-utilidades/rutas/analizar` · `GET /herr-utilidades/capacidades` | Servicios para otras apps. Sin estado: los puede usar cualquier usuario interno con sesión aunque no tenga el menú de Herramientas |

## Asistente de voz

- Escuchar y hablar lo hace la **app Android**. En el navegador la orden se
  escribe, y lo que escribe datos primero se pregunta: se revisa la respuesta,
  se marca la casilla **«Confirmo»** y se vuelve a enviar.
- «Entregado» solo guarda lo recibido si se dice («entregado, recibí 250»);
  sin cantidad marca la entrega y el cobro queda pendiente.
- Los gastos por voz (también el de una carga de gasolina) salen de los
  cobros: exigen dinero de cobros disponible.
- «Entregar el cobro» liquida conservando el fondo de cambio; «…y devuelvo el
  cambio» salda también el fondo de cambio.

## Dependencias

`dependsOn: ["subject-vehiculos"]`: `herr_jornadas.vehiculo_id`, `herr_recargas.vehiculo_id` y
`herr_vehiculos.vehiculo_id` son ids del `vehicle` de esa app; el nombre se resuelve con
`call_subject("subject-vehiculos", "GET /vehicle/:id")` y, si el núcleo aún no admite la
llamada, con el snapshot guardado.

## Uso desde otras apps

- **Requerirla:** `define_subject({ dependsOn: ["subject-herramientas"] })` +
  `depends_on` en el catálogo. El núcleo la instala en cascada.
- **Desde el navegador** (descriptores o Angular): `api://m/subject-herramientas/<ruta>`.
- **Desde el servidor de otra app:** `call_subject("subject-herramientas", "POST /herr-utilidades/formula", { body })`
  del kit. El núcleo verifica el secreto derivado de la app llamante y firma
  hacia Herramientas un principal de servicio (`subject:<app>`) con permiso
  sobre sus recursos. Solo realm interno; ambas apps deben estar instaladas.

## Kit

`vendor/kit` es el submódulo [`Opus-Perpetuus/imperium-core-kit`](https://github.com/Opus-Perpetuus/imperium-core-kit) (rama `dev-yael`), no una copia del código. Clona con `git clone --recurse-submodules`; si falta, `git submodule update --init --recursive`. Para actualizar el kit: `git -C vendor/kit pull origin dev-yael`, pruebas, y commit del puntero.

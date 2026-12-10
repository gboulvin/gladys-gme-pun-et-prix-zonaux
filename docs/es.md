# GME – PUN et prix zonaux

Precios horarios de la electricidad italiana (PUN y zonas de mercado) del GME, para tarifas indexadas.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **GME – PUN et prix zonaux** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**. No hace falta cuenta; los datos son los precios del mercado diario (MGP) publicados por el GME, en EUR/MWh y mostrados en EUR/kWh.

- **Zona de mercado**: zona que alimenta el sensor «Precio de zona» (NORD, CNOR, CSUD, SUD, CALA, SICI, SARD, o solo PUN).
- **Umbral de precio bajo**: EUR/kWh por debajo del cual se activa el disparador «PUN bajo el umbral» (0 lo desactiva).
- **Intervalo de actualización**: frecuencia de actualización de los precios (60 a 3600 s).
- **Dirección de la fuente de precios**: dirección HTTPS del archivo diario, `{date}` se sustituye por AAAAMMDD. Cámbiela solo si el GME mueve el archivo. El botón **Probar la fuente de precios** la comprueba.

## Uso

Añada el dispositivo **GME – PUN** desde la pestaña de descubrimiento. Tiene cuatro sensores en EUR/kWh: PUN actual, precio de zona, media del día y PUN de la hora siguiente. Las horas siguen la hora italiana. Los precios de mañana suelen publicarse hacia las 13:00, hora italiana.

## Escenas y paneles

- **Disparador «PUN bajo el umbral»**: se activa cuando el PUN actual baja del umbral; filtro noche (23-7 h) o día. Variables: `period`, `price`, `hour`.
- **Disparador «Precios de mañana publicados»**: se activa una vez cuando aparecen los precios de mañana. Variables: `min_price`, `max_price`, `average_price`.
- **Acción «Actualizar y leer el precio»**: actualiza los precios y devuelve `pun_price`, `zone_price` y `hour` a las acciones siguientes.
- **Widget «Precios PUN»**: PUN y precio de zona en vivo, curva del día, horas más baratas y más caras, estado de mañana y botón de actualización.

## Límites

Tras un reinicio, el disparador «bajo el umbral» puede activarse una vez más. Los días de 23 o 25 horas no reciben un trato especial.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/issues).

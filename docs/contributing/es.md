# Cómo contribuir

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | Español | [Français](fr.md) | [日本語](ja.md) | [Deutsch](de.md) | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

Lo más fácil es dejar que tu IA lo prepare todo. Copia un prompt de [opencities.dev](https://opencities.dev), o dile a tu agente de programación que lea [AGENTS.md](../../AGENTS.md). Ese archivo está en inglés, pero tu agente puede hablar contigo en español.

## Nuestros seis principios

1. **Apertura.** No añadas nada ilegal ni privado. Añade solo lo que todo el mundo puede usar: tu propio trabajo o fuentes con licencia abierta, citándolas. Nunca copies de Google, Apple u otros mapas cerrados. Si tienes dudas sobre los derechos, no lo incluyas.
   - **[Nunca muestres un país](../../AGENTS.md#name-places-without-a-country)** en el sitio: ni su nombre, código, bandera o frontera, solo la ciudad y su estado o provincia, o [la ciudad de la que el lugar forma parte](../../AGENTS.md#is-it-part-of-a-city).
2. **Funciona y no rompe nada.** Se superan todas las comprobaciones, el recorrido funciona y los demás lugares quedan como están.
3. **Velocidad.** Cada lugar se mantiene dentro de nuestros [límites de velocidad](../../README.md#keep-every-place-fast), también en el móvil. No hace falta que sea lo más rápido posible.
4. **Fiel al lugar real.** No muestres nada claramente falso ni engañes a propósito. Los errores pequeños no importan, porque se pueden corregir más adelante.
5. **Sencillez.** El cambio no sobrecarga la pantalla.
6. **Encanto.** Cuando se cumplan los cinco primeros, haz que se disfrute tanto como permitan las fuentes disponibles: para quienes desarrollan y para quienes juegan y solo quieren disfrutar del lugar, sobre todo al explorarlo con un avatar.

## Qué pasa con tu pull request

1. **Los controles automáticos** revisan el formato, la posición, el tamaño y las fuentes.
2. **Una persona** mira el resultado en 3D. Los cambios pequeños en un solo lugar, como un edificio, se aceptan solos cuando pasan los controles.
3. Cuando se acepta, aparece en opencities.dev con tu nombre de usuario de GitHub al lado.

**Puedes abrir todos los pull requests de ciudades y edificios que quieras.** De toda la aplicación revisamos como máximo 2 por persona al día, y el resto espera al día siguiente. Es de toda la aplicación si cambia el visor, el sitio u otro código que usan todas las ciudades, aunque venga con una ciudad.

**Si tu cambio es de toda la aplicación, di en una línea cuál de nuestros cinco indicadores mejora:** nuevos colaboradores, colaboradores contentos que vuelven, nuevos desarrolladores, desarrolladores contentos que siguen, o velocidad, estabilidad y escalabilidad, también con grandes migraciones. Si no, di que es otro tipo de mantenimiento. Solo decide qué revisamos primero. Las ciudades, los edificios y el aspecto del mapa no lo necesitan.

## Buenas primeras contribuciones

- Haz clic en un edificio que conozcas en el sitio y elige «Mejorar este edificio».
- Añade tu ciudad. Todos los lugares nuevos siguen [las mismas reglas](../../AGENTS.md#the-rules-for-every-new-place).
- Crea un edificio emblemático con [todo el detalle que quieras](../../AGENTS.md#add-a-building-or-improve-one). De cerca se ve completo y de lejos, una versión sencilla.
- Corrige una altura o un tejado que no parezca correcto.
- Corrige una traducción, o añade un idioma, en [`site/src/i18n`](../../site/src/i18n).

No hace falta que escribas datos ni historia. [Exa los encuentra al momento](../../AGENTS.md#what-a-buildings-page-says) cuando alguien abre un edificio, en su idioma.

## Mantener una ciudad

Si conoces bien una ciudad, puedes encargarte de ella y revisar sus cambios. Abre un issue para pedirlo.

## Tu trabajo y las licencias

Al contribuir, aceptas que tu código se comparta con la [licencia MIT](../../LICENSE) y tus datos de ciudades con la [ODbL](../../DATA-LICENSE.md). Añade solo lo que tengas derecho a compartir.

Sé amable y da por hecho que los demás tienen buenas intenciones.

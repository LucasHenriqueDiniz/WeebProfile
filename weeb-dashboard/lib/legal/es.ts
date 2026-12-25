import type { LegalTexts } from "./types"

export const es: LegalTexts = {
  terms: {
    title: "Términos de servicio",
    intro:
      "WeebProfile es un proyecto gratuito y de código abierto, mantenido por una persona, Lucas Diniz (LucasHenriqueDiniz en GitHub). Al crear una cuenta, aceptas estos términos.",
    sections: [
      {
        heading: "Qué hace el sitio",
        body: [
          "Eliges servicios como GitHub, MyAnimeList o Steam, y el sitio crea tarjetas en imagen para tu README. Cada noche vuelve a leer esos servicios para mantener las tarjetas al día.",
        ],
      },
      {
        heading: "Tu cuenta y tus claves",
        body: [
          [
            "Necesitas una cuenta para guardar tarjetas. Cuida tu acceso: lo que se haga con él es responsabilidad tuya.",
            "Usa solo claves y tokens que sean tuyos, sin más permisos de los que la tarjeta necesita.",
            "Cada servicio tiene sus propias reglas, y siguen valiendo para ti cuando una tarjeta lee tus datos allí.",
            "Puedes quitar una clave o eliminar tu cuenta en Configuración, cuando quieras.",
          ],
        ],
      },
      {
        heading: "Qué no está permitido",
        body: [
          [
            "Publicar algo ilegal, algo que no tienes derecho a usar o algo que ataque o exponga a otra persona.",
            "Intentar sobrecargar el sitio, saltarte sus límites o entrar en la cuenta de otra persona.",
          ],
          "Una tarjeta, plantilla o cuenta que haga esto puede ser eliminada.",
        ],
      },
      {
        heading: "Las tarjetas son públicas",
        body: [
          "Cualquiera que tenga la dirección de una tarjeta ve la imagen, con o sin cuenta. Deja fuera lo que no pondrías en un README público.",
        ],
      },
      {
        heading: "Sin garantías",
        body: [
          "El sitio es gratuito y se ofrece tal como está. Puede dejar de funcionar, cambiar o cerrar. Los servicios que lee también pueden fallar, cambiar sus reglas o empezar a cobrar, y entonces la tarjeta deja de actualizarse.",
          "Hasta donde la ley lo permite, nadie responde por los daños que cause el uso del sitio.",
        ],
      },
      {
        heading: "Código y marcas",
        body: [
          "El código es abierto, bajo la licencia Apache 2.0. Los nombres, logos e imágenes de los servicios son de sus dueños, y WeebProfile no está afiliado a ninguno.",
        ],
      },
      {
        heading: "Cambios en estos términos",
        body: ["Cuando los términos cambian, la fecha al principio de esta página cambia también."],
      },
    ],
  },
  privacy: {
    title: "Política de privacidad",
    intro:
      "Qué guarda el sitio sobre ti, para qué, quién más lo recibe y cómo borrarlo. El responsable de estos datos es Lucas Diniz, que mantiene WeebProfile.",
    sections: [
      {
        heading: "Qué se guarda",
        body: [
          [
            "Cuenta: tu correo y los datos de acceso. Si entras con GitHub o Google, también lo que ese servicio envía, como se explica más abajo.",
            "Nombres de usuario, ID, claves y tokens de los servicios que conectas. Las claves y los tokens se guardan cifrados, y el sitio nunca los vuelve a mostrar.",
            "Tus tarjetas: opciones, textos, enlaces, las imágenes que subes, las fechas y el último error.",
            "Las plantillas que guardas y las que te gustan.",
            "Si tu cuenta es anterior al cambio de acceso, en diciembre de 2026: el número que tenía y el día en que pasó al nuevo. Tu acceso antiguo también sigue en Clerk. Las dos cosas se borran cuando eliminas la cuenta.",
            "La hora en que generaste una tarjeta a mano por última vez, para limitar la frecuencia.",
            "Errores del servidor: la dirección que se pidió y el mensaje de error. Se borran después de 30 días.",
            "Un registro técnico de cada tarjeta generada: un código calculado a partir de tu cuenta, los sitios fotografiados y los mensajes de error de los servicios, que pueden citar tu nombre de usuario. Se borra después de 7 días.",
            "Si pruebas una vista previa en la página de inicio: un código calculado a partir de tu dirección IP, para limitar el uso. Se borra en un plazo de dos días.",
          ],
          "Todo esto sirve para crear tus tarjetas, mantener el sitio funcionando y evitar abusos. El sitio no tiene anuncios, no pone en tu navegador ninguna herramienta de medición o rastreo y no vende datos.",
        ],
      },
      {
        heading: "Entrar con Google o GitHub",
        body: [
          [
            "Google envía solo tu nombre, tu correo y tu foto. El sitio no pide nada más, y no puede ver tu Gmail, tus contactos, tus archivos ni el resto de tu cuenta de Google.",
            "GitHub envía tu perfil y tus direcciones de correo. Con eso, el sitio no puede ver repositorios privados ni cambiar nada en GitHub.",
          ],
          "Estos datos sirven para reconocer tu cuenta y mostrarte tu nombre y tu foto en el panel. Los guarda Clerk, el servicio de acceso. No se usan para anuncios ni se pasan a nadie más.",
        ],
      },
      {
        heading: "Qué pueden ver otras personas",
        body: [
          [
            "La imagen de cada tarjeta, para quien tenga su dirección, con los datos que elegiste mostrar en ella.",
            "Las plantillas que haces públicas: el nombre, la descripción, las secciones, el aspecto y una imagen de la tarjeta de origen. Tu nombre de usuario y tus textos no van en las opciones que otros copian, pero aparecen si están en esa imagen.",
          ],
        ],
      },
      {
        heading: "Quién más recibe datos",
        body: [
          [
            "Clerk, que se encarga de las cuentas y del acceso. También registra cada entrada, con el navegador y la dirección IP.",
            "Cloudflare, que aloja el sitio, la base de datos y las imágenes. Como cualquier alojamiento, ve la dirección IP de quien visita. También comprueba, en el registro, que no eres un robot.",
            "Los servicios de tus tarjetas, como GitHub o Steam: el sitio les envía tu nombre de usuario y, cuando la necesitan, tu clave. Una vista previa en la página de inicio envía el nombre de usuario escrito en ella.",
            "GitHub, cuando abres la página de una tarjeta: tu navegador le pregunta por el README de tu perfil, así que GitHub ve tu nombre de usuario y tu dirección IP.",
            "Los sitios que pones en una tarjeta: el servidor visita cada uno para obtener una imagen.",
            "Los sitios que alojan las imágenes de ejemplo del editor, como Last.fm, MyAnimeList y GitHub: tu navegador las descarga, así que esos sitios ven tu dirección IP.",
            "Google, que ofrece el icono de cada sitio que pones en una tarjeta, así que recibe el dominio de ese sitio.",
          ],
          "Estas empresas pueden tratar los datos fuera de tu país.",
        ],
      },
      {
        heading: "Qué queda en tu navegador",
        body: [
          "Las cookies de Clerk, que mantienen tu sesión abierta. El almacenamiento del navegador también guarda el idioma, el tema, cómo dejaste los paneles, tu lista de tarjetas, la tarjeta que estás editando, con lo que aún no guardaste, y las descripciones de imagen y el nombre de usuario de GitHub que escribiste para copiar una tarjeta. Eliminar la cuenta borra lo que es sobre ti.",
        ],
      },
      {
        heading: "Cuánto tiempo, y cómo borrarlo",
        body: [
          [
            "Tus datos se guardan mientras exista la cuenta, aunque dejes de usarla.",
            "Eliminar una tarjeta borra sus imágenes. Quitar una clave, en Configuración, borra la clave.",
            "Eliminar la cuenta, en Configuración, borra tus tarjetas, imágenes, plantillas, claves y el acceso. No se puede deshacer.",
            "Cloudflare mantiene puntos de restauración de la base de datos hasta 30 días, así que un dato borrado puede seguir en uno de ellos hasta entonces.",
            "Las capturas de los sitios usados en tarjetas se guardan por la dirección del sitio, sin nada que las relacione contigo, y no se borran con la cuenta.",
            "GitHub y otros sitios pueden conservar una copia de una imagen que ya mostraron.",
          ],
        ],
      },
      {
        heading: "Tus derechos",
        body: [
          "Puedes ver, corregir y borrar tus datos en el propio sitio. Para cualquier otra cosa, usa el contacto de abajo.",
        ],
      },
    ],
  },
}

/**
 * Textos legales de AccessPath (ES / RGPD).
 *
 * BORRADOR pendiente de revisión legal. Describen lo que hace el código hoy.
 * Todo dato que no se conoce va como `[PENDIENTE: …]`; no se inventa ninguno.
 * Al cambiar cualquier texto, sube `LEGAL_VERSION`.
 */
export interface LegalSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export interface LegalDoc {
  readonly slug: string;
  readonly title: string;
  readonly summary: string;
  readonly sections: readonly LegalSection[];
}

const RESPONSABLE =
  '[PENDIENTE: titular/responsable del tratamiento, NIF/CIF, domicilio y correo de contacto]';
const CONTACTO_PRIVACIDAD =
  '[PENDIENTE: correo de contacto para privacidad y ejercicio de derechos]';

export const LEGAL_DOCS: readonly LegalDoc[] = [
  {
    slug: 'privacidad',
    title: 'Política de privacidad',
    summary: 'Qué datos tratamos, para qué, durante cuánto tiempo y qué derechos tienes.',
    sections: [
      {
        heading: 'Responsable del tratamiento',
        paragraphs: [
          `Responsable: ${RESPONSABLE}.`,
          `Contacto para privacidad y derechos: ${CONTACTO_PRIVACIDAD}.`,
          '[PENDIENTE: datos del delegado de protección de datos, si procede]',
        ],
      },
      {
        heading: 'Qué datos tratamos y para qué',
        paragraphs: [
          'Cuenta: correo electrónico, contraseña (solo guardamos un hash, nunca la contraseña), alias público, fecha de alta, versión de los términos aceptados y declaración de tener 14 años o más. Finalidad: crear y mantener tu cuenta y permitirte iniciar sesión. Base jurídica: ejecución del servicio que solicitas (art. 6.1.b RGPD).',
          'Sesiones y seguridad: guardamos de forma cifrada (hash) los identificadores de tus sesiones y los enlaces de un solo uso para confirmar el correo o recuperar la contraseña. Registramos la red del dispositivo con la IP reducida (IPv4 a /24, IPv6 a /48) para limitar abusos. Base jurídica: interés legítimo en la seguridad del servicio (art. 6.1.f).',
          'Contenido que aportas: tus respuestas sobre la accesibilidad de un lugar, comentarios y fotos, los lugares que añades y los sitios que guardas. Los comentarios, las fotos y tu alias son públicos. Base jurídica: ejecución del servicio (art. 6.1.b).',
          'Perfil de accesibilidad (opcional): las necesidades funcionales que eliges (por ejemplo, silla de ruedas, baja visión). Pueden revelar información sobre tu salud, por lo que las tratamos como datos de categoría especial (art. 9 RGPD) y solo con tu consentimiento explícito, que puedes retirar en cualquier momento. Las usamos únicamente para elegir qué preguntas te hacemos y, en su caso, personalizar resultados para ti. Nunca se muestran a otras personas. Guardamos la fecha y la versión del texto que aceptaste.',
          'Ubicación: si lo permites en el navegador o en el móvil, usamos tu ubicación para mostrar lugares cercanos. Se envía al servidor únicamente para esa consulta; no la guardamos ni la incluimos en los registros.',
          'Búsquedas: el texto que escribes se usa para buscar y no se guarda en los registros.',
        ],
      },
      {
        heading: 'Qué no hacemos',
        paragraphs: [
          'No vendemos tus datos, no hacemos perfiles publicitarios y no usamos analítica ni cookies de terceros. Las necesidades de tu perfil no aparecen en direcciones web, registros ni enlaces compartidos.',
        ],
      },
      {
        heading: 'Fotos',
        paragraphs: [
          'Al subir una foto eliminamos sus metadatos (EXIF y GPS). Te pedimos que no incluyas caras, matrículas ni datos personales. Puedes denunciar cualquier foto y pedir su retirada.',
        ],
      },
      {
        heading: 'Con quién compartimos datos',
        paragraphs: [
          'Proveedor de alojamiento y almacenamiento: [PENDIENTE: nombre, país y garantías de transferencia internacional].',
          'Proveedor de envío de correo (verificación y recuperación): [PENDIENTE: nombre y país].',
          'Mapa: la web y la app Android descargan el mapa base de OpenFreeMap (y la web, si el navegador no puede dibujarlo, de OpenStreetMap), y la app iOS usa Apple Maps, por lo que esos servicios reciben tu IP al cargar el mapa. Consulta sus políticas.',
          'No cedemos datos a otros terceros salvo obligación legal.',
        ],
      },
      {
        heading: 'Cuánto tiempo los conservamos',
        paragraphs: [
          'Cuenta y contenido: mientras mantengas la cuenta. Al eliminarla borramos o anonimizamos tu correo, perfil, sesiones, guardados, comentarios y fotos (incluidos los ficheros). Las respuestas de accesibilidad sobre lugares se conservan sin vínculo contigo, porque son datos factuales que usan otras personas.',
          'Sesiones: hasta 30 días desde su último uso, o hasta que cierres sesión.',
          'Enlaces de verificación y recuperación: 48 horas y 1 hora, de un solo uso.',
          'Registros técnicos: [PENDIENTE: plazo definitivo]; por defecto 30 días y configurables.',
          'Denuncias y decisiones de moderación: [PENDIENTE: plazo de conservación].',
        ],
      },
      {
        heading: 'Tus derechos',
        paragraphs: [
          'Puedes acceder a tus datos y descargarlos en JSON desde Configuración, rectificar tu alias, retirar el consentimiento del perfil y eliminar tu cuenta desde la propia aplicación. También puedes solicitar limitación, oposición y portabilidad escribiendo al contacto indicado arriba.',
          'Si consideras que no tratamos tus datos correctamente, puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).',
        ],
      },
      {
        heading: 'Menores',
        paragraphs: [
          'AccessPath no está dirigida a menores de 14 años. Al registrarte declaras tener al menos 14 años.',
        ],
      },
    ],
  },
  {
    slug: 'terminos',
    title: 'Términos de uso',
    summary: 'Reglas para usar AccessPath y aportar contenido.',
    sections: [
      {
        heading: 'El servicio',
        paragraphs: [
          'AccessPath permite consultar y aportar información sobre la accesibilidad de lugares. La información procede de la comunidad y de fuentes abiertas, y puede ser incompleta o desactualizada. No garantizamos que un lugar sea accesible: úsala como una ayuda, no como una promesa.',
        ],
      },
      {
        heading: 'Tu cuenta',
        paragraphs: [
          'Debes tener al menos 14 años. Eres responsable de mantener la confidencialidad de tu contraseña. Puedes eliminar tu cuenta en cualquier momento.',
        ],
      },
      {
        heading: 'Tu contenido',
        paragraphs: [
          'Conservas la titularidad de lo que aportas y nos concedes una licencia no exclusiva, gratuita y mundial para mostrarlo en AccessPath mientras exista tu contribución. [PENDIENTE: condiciones de licencia del contenido de usuario, a decidir con asesoría legal]',
          'El contenido debe cumplir las normas de contenido. Podemos ocultar o retirar contenido que las incumpla y suspender cuentas en casos graves o reiterados.',
        ],
      },
      {
        heading: 'Disponibilidad y responsabilidad',
        paragraphs: [
          'El servicio se ofrece «tal cual». [PENDIENTE: cláusula de limitación de responsabilidad, ley aplicable y jurisdicción].',
        ],
      },
      {
        heading: 'Cambios',
        paragraphs: [
          'Si cambiamos estos términos de forma relevante, te lo comunicaremos y, cuando proceda, te pediremos aceptarlos de nuevo.',
        ],
      },
    ],
  },
  {
    slug: 'aviso-legal',
    title: 'Aviso legal',
    summary: 'Identificación del titular del sitio (LSSI-CE).',
    sections: [
      {
        heading: 'Datos del titular',
        paragraphs: [
          `Titular: ${RESPONSABLE}.`,
          '[PENDIENTE: inscripción en registro mercantil o equivalente, si procede]',
          '[PENDIENTE: correo y medio de contacto directo]',
        ],
      },
      {
        heading: 'Propiedad intelectual',
        paragraphs: [
          'El código y el diseño de AccessPath pertenecen a su titular. [PENDIENTE: licencia del código de cada repositorio, a decidir por el titular]. Los datos de lugares y mapas pertenecen a sus fuentes; consulta las atribuciones.',
        ],
      },
      {
        heading: 'Enlaces y contenido de terceros',
        paragraphs: [
          'AccessPath no se responsabiliza del contenido de sitios enlazados ni de las aportaciones de los usuarios, aunque actuará con diligencia ante las denuncias recibidas.',
        ],
      },
    ],
  },
  {
    slug: 'almacenamiento-local',
    title: 'Información sobre almacenamiento local',
    summary: 'Qué guardamos en tu navegador o dispositivo y por qué.',
    sections: [
      {
        heading: 'No usamos cookies de seguimiento',
        paragraphs: [
          'AccessPath no usa cookies de publicidad ni de analítica. Solo guarda en el navegador (almacenamiento local) lo estrictamente necesario para que el servicio funcione, por lo que no requiere un banner de consentimiento. [PENDIENTE: confirmar con asesoría legal que este uso queda exento (art. 22.2 LSSI)].',
        ],
      },
      {
        heading: 'Qué guardamos',
        paragraphs: [
          'ap_token, ap_refresh_token y ap_user: tu sesión (se borran al cerrar sesión).',
          'ap_theme_dark: tu preferencia de modo oscuro.',
          'ap_demo y ap_demo_profile: estado del modo demostración sin cuenta.',
          'ap_recent_ratings…: tus últimas valoraciones en este navegador y borradores de «Cuenta tu experiencia». Los borradores se borran al publicar o cerrar sesión.',
          'En la app móvil, las credenciales se guardan en el almacén seguro del sistema (Keystore en Android, Llavero en iOS).',
        ],
      },
      {
        heading: 'Cómo borrarlo',
        paragraphs: [
          'Cierra sesión o borra los datos del sitio desde la configuración de tu navegador.',
        ],
      },
    ],
  },
  {
    slug: 'normas-contenido',
    title: 'Normas de contenido',
    summary: 'Qué se puede publicar en AccessPath y qué no.',
    sections: [
      {
        heading: 'Sí',
        paragraphs: [
          'Información veraz y útil sobre la accesibilidad de un lugar, en tono respetuoso, basada en tu experiencia.',
        ],
      },
      {
        heading: 'No',
        paragraphs: [
          'Insultos, acoso o discriminación. Datos personales de terceros. Fotos con caras reconocibles, matrículas o documentos. Publicidad, spam o enlaces engañosos. Información que sepas falsa. Contenido ilegal o que infrinja derechos de otras personas.',
        ],
      },
      {
        heading: 'Denuncias y moderación',
        paragraphs: [
          'Puedes denunciar comentarios, fotos y lugares, y bloquear a otros usuarios. Un equipo de moderación revisa las denuncias, puede ocultar contenido y deja constancia de sus decisiones. [PENDIENTE: plazo de respuesta y proceso de reclamación contra una decisión de moderación]',
        ],
      },
    ],
  },
  {
    slug: 'accesibilidad',
    title: 'Declaración de accesibilidad',
    summary: 'Compromiso y estado de accesibilidad de AccessPath.',
    sections: [
      {
        heading: 'Compromiso',
        paragraphs: [
          'AccessPath trabaja para ser utilizable con teclado, lector de pantalla y zoom, con foco visible, objetivos táctiles amplios y sin transmitir información solo con el color.',
        ],
      },
      {
        heading: 'Estado de cumplimiento',
        paragraphs: [
          '[PENDIENTE: nivel de conformidad con WCAG 2.2 / UNE-EN 301 549 tras una auditoría; no se declara ninguno hasta entonces].',
          'Limitaciones conocidas: el mapa interactivo puede ser difícil con lector de pantalla; ofrecemos la lista de resultados como alternativa. [PENDIENTE: completar tras auditoría].',
        ],
      },
      {
        heading: 'Contacto y reclamaciones',
        paragraphs: [
          '[PENDIENTE: correo para comunicar problemas de accesibilidad y procedimiento de reclamación].',
        ],
      },
    ],
  },
  {
    slug: 'atribuciones',
    title: 'Atribuciones',
    summary: 'Fuentes de datos y mapas que usa AccessPath.',
    sections: [
      {
        heading: 'Lugares',
        paragraphs: [
          'Parte de los lugares procede de Overture Maps Foundation (licencias abiertas; los datos de OpenStreetMap incluidos son © colaboradores de OpenStreetMap, ODbL). © Overture Maps Foundation.',
        ],
      },
      {
        heading: 'Mapa',
        paragraphs: [
          'Mapa base © colaboradores de OpenStreetMap (openstreetmap.org/copyright), datos bajo licencia ODbL. El mapa se sirve con OpenFreeMap (openfreemap.org) y OpenMapTiles sobre datos de OpenStreetMap.',
        ],
      },
    ],
  },
];

export function findLegalDoc(slug: string | null): LegalDoc | undefined {
  return LEGAL_DOCS.find((d) => d.slug === slug);
}

// Opciones válidas de la pregunta «¿Y tú qué harías?» por cuento.
// Debe coincidir con frontend/src/app/cuentos/cuentos.data.ts (slug e id de cada opción).
export const STORY_POLL_OPTIONS: Readonly<Record<string, readonly string[]>> = {
  'con-seguro': ['a', 'b', 'c'],
  'la-carta-que-aun-no-envio': ['a', 'b', 'c'],
  'de-los-buenos': ['a', 'b', 'c'],
  'la-forma-de-sus-manos': ['a', 'b', 'c'],
};

export const STORY_SLUGS = Object.keys(STORY_POLL_OPTIONS);

export const STORY_OPTION_ID_MAX_LENGTH = 20;
export const STORY_VOTER_TOKEN_MIN_LENGTH = 16;
export const STORY_VOTER_TOKEN_MAX_LENGTH = 80;
export const STORY_COMMENT_MIN_LENGTH = 5;
export const STORY_COMMENT_MAX_LENGTH = 600;
export const STORY_PUBLIC_COMMENTS_LIMIT = 30;

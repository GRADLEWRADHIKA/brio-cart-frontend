/** Shown until Brio Cart shares its brand story (added in Store settings → About page). */
export const DEFAULT_STORY = ['Our brand story is coming soon. The Brio Cart team will share it here shortly.'];

export const paragraphs = (text: string | null | undefined, fallback: string[]) =>
  text?.trim() ? text.split(/\n\s*\n|\n/).map((p) => p.trim()).filter(Boolean) : fallback;

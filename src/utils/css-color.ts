/** A theme colour from styles.css as a plain value, for libraries that can't read CSS variables. */
export const cssColor = (token: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim();

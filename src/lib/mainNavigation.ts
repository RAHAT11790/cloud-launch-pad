/** Shared, stable swipe/menu order for the series and movie app. */
export const MAIN_PAGES = ["home", "series", "movies", "chat"] as const;
export type MainPage = typeof MAIN_PAGES[number];

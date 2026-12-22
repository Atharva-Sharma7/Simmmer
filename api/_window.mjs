/* The site's data files attach themselves to window, which does not exist on a server. */
globalThis.window ??= {};

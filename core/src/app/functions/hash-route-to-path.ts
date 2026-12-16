/**
 * Converte un indirizzo scritto per la webapp per computer, che usa il routing a hash
 * (`/#/map?track=420`), nell'indirizzo equivalente della versione per telefoni, che usa il routing
 * a path: `/map?track=420`. Il router dell'app ignora la parte dopo `#`, quindi senza questa
 * conversione i link della webapp aprirebbero la home (oc:9170).
 *
 * Il percorso dopo `#/` si scarta e si va sempre su `/map`: la webapp per computer ha una sola
 * route e mostra comunque la mappa, mentre l'app non ha una route `**` e un percorso sconosciuto
 * farebbe fallire la prima navigazione. La query prima dell'hash si unisce a quella dopo; sulla
 * stessa chiave vince quella dopo l'hash, che è il link scritto per la webapp.
 *
 * @param search la query dell'indirizzo, come `window.location.search` (`?utm_source=x` o `''`).
 * @param hash l'hash dell'indirizzo, come `window.location.hash` (`#/map?track=420` o `''`).
 * @returns `/map` o `/map?<query>` se l'hash comincia con `#/`, altrimenti `null`: l'indirizzo
 * non va riscritto.
 */
export function hashRouteToPath(search: string, hash: string): string | null {
  if (!hash.startsWith('#/')) {
    return null;
  }
  const params = new URLSearchParams(search);
  const queryStart = hash.indexOf('?');
  if (queryStart !== -1) {
    new URLSearchParams(hash.slice(queryStart + 1)).forEach((value, key) => params.set(key, value));
  }
  const query = params.toString();
  return query ? `/map?${query}` : '/map';
}

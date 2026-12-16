import {hashRouteToPath} from './hash-route-to-path';

describe('hashRouteToPath (oc:9170)', () => {
  it('#/map con la track: apre la mappa con la track', () => {
    expect(hashRouteToPath('', '#/map?track=420')).toBe('/map?track=420');
  });

  it('#/ con la track: apre la mappa, come la webapp per computer', () => {
    expect(hashRouteToPath('', '#/?track=420')).toBe('/map?track=420');
  });

  it('percorso sconosciuto dopo #/: apre la mappa e non una route inesistente', () => {
    expect(hashRouteToPath('', '#/qualcosa?track=420')).toBe('/map?track=420');
  });

  it('#/map senza query: apre la mappa', () => {
    expect(hashRouteToPath('', '#/map')).toBe('/map');
  });

  it('query prima dell hash: si unisce a quella dopo', () => {
    expect(hashRouteToPath('?utm_source=x', '#/map?track=420')).toBe(
      '/map?utm_source=x&track=420',
    );
  });

  it('stessa chiave prima e dopo l hash: vince quella dopo', () => {
    expect(hashRouteToPath('?track=1', '#/map?track=420')).toBe('/map?track=420');
  });

  it('valori codificati: restano codificati', () => {
    expect(hashRouteToPath('', '#/map?search=monte%20limbara')).toBe('/map?search=monte+limbara');
  });

  it('nessun hash: nessuna riscrittura', () => {
    expect(hashRouteToPath('', '')).toBeNull();
  });

  it('hash vuoto: nessuna riscrittura', () => {
    expect(hashRouteToPath('', '#')).toBeNull();
  });

  it('hash di un àncora: nessuna riscrittura', () => {
    expect(hashRouteToPath('', '#section')).toBeNull();
  });

  it('query senza hash: nessuna riscrittura', () => {
    expect(hashRouteToPath('?track=420', '')).toBeNull();
  });
});

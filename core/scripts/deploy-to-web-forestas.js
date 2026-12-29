#!/usr/bin/env node
/**
 * Deploy web dell'app dedicato a Forestas (oc:9244): è il bundle che `map.sardegnasentieri.it`
 * serve ai telefoni. Va in una cartella sua per lo stesso motivo di
 * `deploy-to-web-camminiditalia.js`: `fileReplacements` agisce a compile-time, quindi la variante
 * `.forestas` non può stare nel deploy condiviso.
 *
 * Senza argomenti esclude ogni cartella `assets`, a qualunque profondità. Con `--full`
 * (`npm run deploy-to-web-forestas-full`) pubblica tutto: si lancia a mano quando cambia un asset,
 * e prima di puntare Apache su una cartella nuova.
 *
 * In CI (variabile SSHPASS impostata) l'autenticazione SSH è a password: `ssh` passa da
 * `sshpass -e`, mentre `rsync` rispetta da sé la variabile RSYNC_RSH del workflow.
 */
const {run} = require('./lib/run');

const REMOTE_HOST = 'server';
const REMOTE_PATH = '/var/www/html/mobile.forestas.webmapp.it/';
const FULL = process.argv.includes('--full');
const RSYNC_ARGS = FULL ? ['-av'] : ['-av', '--exclude', 'assets'];

// `ionic build` non passa da `npm run build`, quindi il `prebuild` del package.json non
// scatta qui: il controllo sui temi va invocato a mano (oc:8613).
run('npm', ['run', 'check-themes']);

run('ionic', [
  'build',
  '--configuration=production,forestas',
  '--',
  '--output-path=www-forestas',
]);

if (process.env.SSHPASS) {
  run('sshpass', ['-e', 'ssh', REMOTE_HOST, `mkdir -p ${REMOTE_PATH}`]);
} else {
  run('ssh', [REMOTE_HOST, `mkdir -p ${REMOTE_PATH}`]);
}

console.log(
  FULL
    ? '[deploy-to-web-forestas] deploy completo, assets compresi'
    : '[deploy-to-web-forestas] deploy veloce, cartelle assets escluse',
);
run('rsync', [...RSYNC_ARGS, './www-forestas/*', `${REMOTE_HOST}:${REMOTE_PATH}`]);

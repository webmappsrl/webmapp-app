#!/usr/bin/env node
/**
 * Orchestratore: esegue in sequenza tutti i deploy web.
 * Per aggiornare un solo target, lanciare direttamente lo script dedicato
 * (npm run deploy-to-web-default / npm run deploy-to-web-camminiditalia /
 * npm run deploy-to-web-forestas).
 */
const {run} = require('./lib/run');

run('node', ['scripts/deploy-to-web-default.js']);
run('node', ['scripts/deploy-to-web-camminiditalia.js']);
run('node', ['scripts/deploy-to-web-forestas.js']);

console.log(
  '\n[deploy-to-web] Completato: mobile.webmapp.it + mobile.camminiditalia.webmapp.it + mobile.forestas.webmapp.it',
);

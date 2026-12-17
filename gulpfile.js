#!/usr/bin/env node
const gulp = require('gulp'),
  fs = require('graceful-fs'),
  jeditor = require('gulp-json-editor'),
  replace = require('gulp-replace'),
  through = require('through2'),
  request = require('request'),
  source = require('vinyl-source-stream'),
  streamify = require('gulp-streamify'),
  sh = require('shelljs'),
  yargs = require('yargs/yargs'),
  {hideBin} = require('yargs/helpers'),
  dotenv = require('dotenv'),
  packageNPM = require('./package.json'),
  {applyR8ToBuildGradle, ensureR8CompatMode} = require('./scripts/android-r8'),
  {setPodfilePlatform, setPbxprojDeploymentTarget} = require('./scripts/ios-deployment-target');
let version = {
  version: packageNPM.version,
  code: versionToBundleCode(packageNPM.version),
};
dotenv.config();
const CONSOLE_COLORS = {
  Reset: '\x1b[0m',
  Bright: '\x1b[1m',
  Dim: '\x1b[2m',
  Underscore: '\x1b[4m',
  Reverse: '\x1b[7m',
  Hidden: '\x1b[8m',

  FgBlack: '\x1b[30m',
  FgRed: '\x1b[31m',
  FgGreen: '\x1b[32m',
  FgYellow: '\x1b[33m',
  FgBlue: '\x1b[34m',
  FgMagenta: '\x1b[35m',
  FgCyan: '\x1b[36m',
  FgWhite: '\x1b[37m',

  BgBlack: '\x1b[40m',
  BgRed: '\x1b[41m',
  BgGreen: '\x1b[42m',
  BgYellow: '\x1b[43m',
  BgBlue: '\x1b[44m',
  BgMagenta: '\x1b[45m',
  BgCyan: '\x1b[46m',
  BgWhite: '\x1b[47m',
};
const APIGEOHUB = 'https://geohub.webmapp.it';
const APIOSM2CAI = 'https://osm2cai.cai.it';
const APICARG = 'https://carg.geosciences-ir.it/';
// Minimo iOS dei progetti generati: Ionic 9 supporta iOS 16+, Swiper 14 iOS 16.4+ (oc:9073).
const IOS_DEPLOYMENT_TARGET = '16.4';
let API = APIGEOHUB;
const wrongInstanceVersion = [
  'fumaiolosentieri',
  'pec',
  'cammini',
  'camminiditalia',
  'camminiditaliadev',
  'ucvs',
  'gavorrano',
  'sicai',
];

function debug(message) {
  console.debug(CONSOLE_COLORS.Dim + '[DEBUG]   ' + CONSOLE_COLORS.Reset + ' ' + message);
}

function info(message) {
  console.info(CONSOLE_COLORS.FgCyan + '[INFO]    ' + CONSOLE_COLORS.Reset + ' ' + message);
}

function title(message) {
  console.info(CONSOLE_COLORS.FgMagenta + '[TITLE]   ' + CONSOLE_COLORS.Reset + ' ' + message);
}

function success(message) {
  console.info(
    CONSOLE_COLORS.FgGreen +
      CONSOLE_COLORS.Bright +
      '[SUCCESS] ' +
      ' ' +
      message +
      CONSOLE_COLORS.Reset,
  );
}

function log(message) {
  console.log(CONSOLE_COLORS.FgWhite + '[LOG]     ' + CONSOLE_COLORS.Reset + ' ' + message);
}

function warn(message) {
  console.warn(CONSOLE_COLORS.FgYellow + '[WARN]    ' + CONSOLE_COLORS.Reset + ' ' + message);
}

function error(message) {
  console.error(CONSOLE_COLORS.FgRed + '[ERROR]   ' + CONSOLE_COLORS.Reset + ' ' + message);
}

const argv = yargs(hideBin(process.argv))
  // .command(
  //   "set -g [id]",
  //   "set the development instance to use the specified configuration from the Geohub"
  // )
  .command('build', 'update the app code and apply the configuration')
  .command('build-android', 'update the android platform')
  .command('build-android-apk-debug', 'update the android platform and create a debug apk')
  .command(
    'deploy-android-apk-debug',
    'update the android platform, create a debug apk and deploy it to a running emulator/connected device',
  )
  .command(
    'build-android-apk',
    'update the android platform and create a signed release apk in the builds folder',
  )
  .command(
    'deploy-android-apk',
    'update the android platform, create a signed release apk in the builds folder and deploy it to a running emulator/connected device',
  )
  .command(
    'build-android-bundle',
    'update the android platform and create a signed release bundle for the store release',
  )
  .command('build-ios', 'update the ios platform')
  .command('upload-ios', 'update the ios platform and upload a build to the App Store Connect')
  .command(
    'release',
    'create a signed release bundle and upload the ios build to the App Store Connect',
  )
  .options({
    verbose: {
      demandOption: false,
      optional: true,
      default: false,
      describe: 'Show a more detailed output',
      type: 'boolean',
    },
    i: {
      alias: 'instance',
      demandOption: true,
      default: '',
      describe: 'Set the instance to work with',
      type: 'string',
    },
    g: {
      alias: 'geohubInstanceId',
      demandOption: true,
      default: '',
      describe: 'Set the geohub instance id to work with',
      type: 'string',
    },
    a: {
      alias: 'alias',
      demandOption: true,
      default: '',
      describe: 'Set the alias of the android key',
      type: 'string',
    },
    b: {
      alias: 'bundle',
      demandOption: true,
      default: '1',
      describe: 'Set the bundle version for the ios build',
      type: 'boolean',
    },
    s: {
      alias: 'shardName',
      demandOption: true,
      default: 'geohub',
      describe: 'Set the shard name to work with',
      type: 'string',
    },
    force: {
      demandOption: false,
      default: false,
      describe:
        'Force the update of the instance reinstalling npm, plugins and the capacitor project',
      // boolean: con type string `--force` da solo valeva false, e l'istanza non veniva mai
      // rigenerata (oc:9073).
      type: 'boolean',
    },
    skipResourceValidation: {
      demandOption: false,
      default: false,
      describe:
        'Bypassa la validazione dimensioni di icone e splash screen (usare solo in emergenza)',
      type: 'boolean',
    },
    skipR8: {
      demandOption: false,
      default: false,
      describe: 'Compila la release Android senza R8 (minify/offuscamento). Solo in emergenza',
      type: 'boolean',
    },
  }).argv;

const instancesDir = 'instances/',
  verbose = argv.verbose ? true : false,
  outputRedirect = verbose ? '' : ' > /dev/null';

function copy(src, dest, options, force) {
  return new Promise((resolve, reject) => {
    if (verbose) debug('Running copy(' + src + ', ' + dest + ', ' + options + ', ' + force + ')');

    var toSkip = [];
    toSkip.push(src + '/**');
    toSkip.push('!' + src + '/node_modules');
    toSkip.push('!' + src + '/node_modules/**');
    toSkip.push('!' + src + '/platforms');
    toSkip.push('!' + src + '/platforms/**');
    toSkip.push('!' + src + '/www');
    toSkip.push('!' + src + '/www/**');
    toSkip.push('!' + src + '/plugins');
    toSkip.push('!' + src + '/plugins/**');

    for (let i = 0; i < options.length; i++) {
      toSkip.push(options[i]);
    }

    if (verbose) debug('Starting copy from ' + src + ' to ' + dest);

    gulp
      .src(toSkip)
      .pipe(gulp.dest(dest))
      .on('end', () => {
        if (force) {
          if (verbose) debug('Installing npm');
          const installResult = sh.exec('npm install' + outputRedirect, {
            cwd: dest,
          });
          // Un install fallito lascerebbe nell'istanza le dipendenze vecchie, e `cap add`
          // genererebbe il progetto nativo con la CLI vecchia (oc:9073).
          if (installResult.code !== 0) {
            reject(new Error('npm install non riuscito in ' + dest + ': rilancia con --verbose'));
            return;
          }
        }
        if (verbose) debug('Copy completed from ' + src + ' to ' + dest);
        resolve();
      })
      .on('error', error => {
        if (verbose) debug('Error copying ' + src + ' to ' + dest);
        reject(error);
      })
      .on('data', () => {}); // Needed to make the stream continue correctly
  });
}

function getUrlFile(file, src, dest) {
  // console.log(file, src, dest);
  return new Promise((resolve, reject) => {
    if (verbose) debug('Downloading ' + src + ' to ' + dest + file);
    const req = request({
      url: src,
      headers: {
        'User-Agent': 'request',
      },
    });
    // Senza questo controllo, una risposta di errore (es. 404 con body JSON) veniva comunque
    // scritta su disco come se fosse il file atteso — nessun rifiuto della Promise, quindi
    // l'eventuale fallback del chiamante (es. notification_icon.png -> icon.png) non scattava
    // mai. Interrompe subito lo stream su status non-2xx invece di lasciarlo proseguire.
    // req.abort() su una risposta già ricevuta fa emettere a request un 'error' ("aborted"):
    // senza un listener diventa un'eccezione non gestita che fa cadere l'intero processo gulp,
    // anche quando il chiamante tratta il 404 come opzionale. La Promise è già rifiutata, quindi
    // il secondo reject è un no-op.
    req.on('error', reject);
    req.on('response', response => {
      if (response.statusCode < 200 || response.statusCode >= 300) {
        req.abort();
        reject(new Error('HTTP ' + response.statusCode + ' scaricando ' + src));
      }
    });
    req
      .pipe(source(file))
      .pipe(gulp.dest(dest))
      .on('end', resolve)
      .on('error', reject);
  });
}

function downloadProfileImage(url, destPath) {
  return new Promise(resolve => {
    if (verbose) debug('Downloading profile image from ' + url + ' to ' + destPath);
    const chunks = [];
    request({url, headers: {'User-Agent': 'request'}})
      .on('data', chunk => chunks.push(chunk))
      .on('end', () => {
        const buffer = Buffer.concat(chunks);
        const sharp = require('sharp');
        sharp(buffer)
          .webp()
          .toFile(destPath)
          .then(() => {
            if (verbose) success('Profile image saved to ' + destPath);
            resolve();
          })
          .catch(err => {
            warn('Failed to convert profile image: ' + err.message + ' — keeping default');
            resolve();
          });
      })
      .on('error', err => {
        warn('Failed to download profile image from ' + url + ': ' + err.message + ' — keeping default');
        resolve();
      });
  });
}

/**
 * Legge le dimensioni di un'immagine con sharp, distinguendo un file corrotto/non-immagine
 * (es. pagina di errore HTML scaricata al posto del PNG atteso) da un file valido.
 */
function readImageMetadata(filePath, label) {
  const sharp = require('sharp');
  return sharp(filePath)
    .metadata()
    .catch(err => {
      throw new Error(
        label +
          ": il file scaricato non è un'immagine valida (possibile errore backend/404) — " +
          filePath +
          ': ' +
          err.message,
      );
    });
}

/**
 * Chiede conferma da terminale se continuare la build senza una risorsa (icona o splash) valida.
 * In assenza di un terminale interattivo (stdin non TTY) abortisce automaticamente per
 * sicurezza, senza attendere input.
 */
function promptContinueWithoutValidResource(label) {
  if (!process.stdin.isTTY) {
    warn('Nessun terminale interattivo disponibile: interrompo la build (' + label + ' non valido)');
    return Promise.resolve(false);
  }

  const readline = require('readline');
  const rl = readline.createInterface({input: process.stdin, output: process.stdout});

  return new Promise(resolve => {
    rl.question('Continuare la build senza un ' + label + ' valido? (y/N) ', answer => {
      rl.close();
      const proceed = /^y(es)?$/i.test(answer.trim());
      if (proceed) warn('Prosegue la build senza ' + label + ' valido (scelta esplicita)');
      resolve(proceed);
    });
  });
}

/**
 * Valida le dimensioni minime di una risorsa immagine (icon.png / notification_icon.png /
 * splash.png). Non blocca mai la build in automatico: sotto soglia -> warning + conferma
 * interattiva se continuare comunque senza quella risorsa; aspect ratio non 1:1 (ma sopra
 * soglia) -> solo warning. Restituisce {proceed, usable}: `proceed` false significa abortire
 * l'intera build; `usable` false significa proseguire ma senza tentare la generazione di
 * QUESTA risorsa (le altre vengono comunque generate — vedi updateResources: cordova-res fa
 * fallire l'intera invocazione se anche una sola risorsa richiesta non è valida, quindi ogni
 * risorsa va generata con una chiamata cordova-res dedicata e pienamente indipendente).
 */
function validateResourceDimensions(filePath, label, minSize) {
  if (argv.skipResourceValidation) {
    warn('Validazione ' + label + ' saltata (--skip-resource-validation)');
    return Promise.resolve({proceed: true, usable: true});
  }
  return readImageMetadata(filePath, label).then(({width, height}) => {
    const belowThreshold = !width || !height || width < minSize || height < minSize;
    const aspectMismatch = !!width && !!height && width !== height;

    if (aspectMismatch && !belowThreshold) {
      warn(
        label +
          ' non ha aspect ratio 1:1 (' +
          width +
          'x' +
          height +
          ') — proseguo, cordova-res non lo richiede',
      );
    }

    if (!belowThreshold) {
      if (verbose) success(label + ' validato: ' + width + 'x' + height + 'px');
      return {proceed: true, usable: true};
    }

    warn(
      label +
        ' sotto le dimensioni minime richieste: ' +
        minSize +
        'x' +
        minSize +
        'px (trovato ' +
        width +
        'x' +
        height +
        ')',
    );
    return promptContinueWithoutValidResource(label).then(proceed => {
      if (proceed) {
        warn(label + ' non verrà generato (rimane quello esistente/di default): le altre risorse vengono generate comunque');
      }
      return {proceed, usable: false};
    });
  });
}

function abort(err) {
  error(err);
  error('------------------------- Aborting -------------------------');
}

function updateCapacitorConfigJson(instanceName, id, name) {
  if (verbose) {
    debug('updateCapacitorConfigJson');
    debug(instanceName, id, name);
  }
  return new Promise((resolve, reject) => {
    var dir = '';

    if (instanceName) dir = instancesDir + instanceName;
    else {
      reject('Instance name required. See gulp help');
      return;
    }

    var config = dir + '/capacitor.config.json';

    gulp
      .src(config)
      .pipe(replace(/\"appId\": *\"it.webmapp.webmapp\"/i, '"appId": "' + id + '"'))
      .pipe(replace(/\"appName\": *\"Webmapp\"/i, '"appName": "' + name + '"'))
      .pipe(gulp.dest(dir))
      .on('end', resolve)
      .on('error', reject);
  });
}

function updateIndex(instanceName, name) {
  return new Promise((resolve, reject) => {
    var dir = '';

    if (instanceName) {
      dir = instancesDir + instanceName + '/src';
    } else {
      reject('Instance name required. See gulp help');
      return;
    }

    var index = dir + '/index.html',
      edit = '<name>' + name + '</name>';

    gulp
      .src(index)
      .pipe(replace(/<title>([a-zA-Z0-9:;\.\s\(\)\-\,]*)<\/title>/i, edit))
      .pipe(gulp.dest(dir))
      .on('end', resolve)
      .on('error', reject);
  });
}

function create(instanceName, force) {
  return new Promise((resolve, reject) => {
    if (verbose) debug('Starting `create(' + instanceName + ')`');
    if (!instanceName) {
      reject('Instance name required. See gulp help');
      return;
    }

    if (!fs.existsSync(instancesDir + instanceName)) {
      if (verbose) debug('Creating `' + instancesDir + instanceName + '` folder');
      sh.exec('mkdir ' + instancesDir + instanceName);
    }
    var skip = [];

    if (fs.existsSync(instancesDir + instanceName + '/resources'))
      skip = ['!core/resources', '!core/resources/**'];

    copy('core', instancesDir + instanceName, skip, force).then(
      function () {
        if (verbose) debug('Copy completed');
        gulp
          .src(instancesDir + instanceName + '/package.json') // Seleziona il package.json dell'istanza
          .pipe(
            jeditor(function (json) {
              json.version = packageNPM.version; // Imposta la nuova versione
              return json; // Ritorna l'oggetto json modificato
            }),
          )
          .pipe(gulp.dest(instancesDir + instanceName)); // Salva il file modificato
        resolve();
      },
      function (err) {
        if (verbose) debug('Error copying core');
        reject(err);
      },
    );
  });
}

function update(instanceName, geohubInstanceId, shardName) {
  return new Promise((resolve, reject) => {
    if (!instanceName) {
      reject('Instance name required. See gulp help');
      return;
    }

    if (!geohubInstanceId) {
      reject('Instance name required. See gulp help');
      return;
    }

    let envJson;
    try {
      envJson = getJsonEnvironment();
    } catch (error) {
      reject("Errore nella lettura dell'environment: " + error.message);
      return;
    }

    envJson.appId = parseInt(geohubInstanceId, 10);
    envJson.shardName = shardName;

    var dir = instancesDir + instanceName,
      url = '';

    if (argv.url) url = argv.url;
    else {
      const shard = envJson.shards?.[shardName] ?? null;
      if (!shard) {
        reject(`Error: shard "${shardName}" not found in environment`);
        return;
      }
      url = shard?.origin + '/api/app/webmapp/' + geohubInstanceId;
      if (verbose) debug('Using default url: ' + url);
    }

    if (fs.existsSync(dir)) {
      var config = url + '/config.json',
        resources = url + '/resources/';

      if (verbose) debug('Using ' + config + ' configuration file');
      request({
        url: config,
        headers: {
          'User-Agent': 'request',
        },
      })
        .pipe(source(config))
        .pipe(
          streamify(
            jeditor(configJson => {
              var promises = [];

              if (verbose) debug('Config file downloaded');

              // Verifica se configJson è una stringa e in tal caso esegue il parsing
              if (typeof configJson === 'string') {
                try {
                  if (verbose) debug('configJson è una stringa, tentativo di parsing...');
                  configJson = JSON.parse(configJson);
                  if (verbose)
                    debug('configJson convertito con successo da stringa a oggetto JSON');
                } catch (e) {
                  const errorMsg = 'Errore nel parsing di configJson come stringa: ' + e;
                  if (verbose) debug(errorMsg);
                  reject(errorMsg);
                  return;
                }
              }

              // Verifica che configJson sia un oggetto e contenga APP
              if (!configJson || typeof configJson !== 'object') {
                const errorMsg =
                  'configJson non è un oggetto valido: ' + JSON.stringify(configJson);
                if (verbose) debug(errorMsg);
                reject(errorMsg);
                return;
              }

              if (!configJson.APP) {
                const errorMsg =
                  'Proprietà APP mancante in configJson: ' + JSON.stringify(configJson);
                if (verbose) debug(errorMsg);
                reject(errorMsg);
                return;
              }

              if (!configJson.APP.sku) {
                reject('Missing app id at ' + config);
                return;
              }

              if (!configJson.APP.name) {
                reject('Missing app name at ' + config);
                return;
              }

              promises = [
                getUrlFile('config.json', config, dir + '/'),
                getUrlFile('icon.png', resources + 'icon.png', dir + '/resources/'),
                getUrlFile('icon-only.png', resources + 'icon.png', dir + '/resources/'),
                getUrlFile('icon-foreground.png', resources + 'icon.png', dir + '/resources/'),
                getUrlFile('icon-background.png', resources + 'icon.png', dir + '/resources/'),
                getUrlFile('icon.png', resources + 'icon.png', dir + '/src/assets/icon/'),
                getUrlFile(
                  'homepage-logo.svg',
                  resources + 'logo_homepage.svg',
                  dir + '/src/assets/images/',
                ).catch(err => {
                  // Asset di branding opzionale: se l'app non l'ha caricato su Nova (404) o il
                  // download fallisce per qualunque altro motivo, tiene il default già copiato da
                  // core/ invece di far fallire l'intera build — non giustifica un blocco come
                  // icon/splash, che hanno una validazione dedicata e più severa.
                  warn('logo_homepage.svg non scaricato (' + err.message + ') — mantengo il default');
                }),
                new Promise((resolve, reject) => {
                  getUrlFile(
                    'notification_icon.png',
                    resources + 'icon_notify.png',
                    dir + '/resources/',
                  ).then(
                    () => {
                      resolve();
                    },
                    () => {
                      // Bug preesistente corretto: salvava il fallback come "icon.png" (sovrascrivendo
                      // l'icon.png già scaricato altrove) invece che come "notification_icon.png" —
                      // il fallback "riusciva" senza mai creare il file che la validazione successiva
                      // si aspetta di trovare.
                      getUrlFile(
                        'notification_icon.png',
                        resources + 'icon.png',
                        dir + '/resources/',
                      ).then(
                        () => {
                          resolve();
                        },
                        () => {
                          reject();
                        },
                      );
                    },
                  );
                }),
                getUrlFile('splash.png', resources + 'splash.png', dir + '/resources/'),
                getUrlFile('splash-dark.png', resources + 'splash.png', dir + '/resources/'),
                updateCapacitorConfigJson(instanceName, configJson.APP.sku, configJson.APP.name),
                updateIndex(instanceName, configJson.APP.name),
              ];

              if (configJson.APP.myPaths) {
                promises.push(
                  downloadProfileImage(
                    configJson.APP.myPaths,
                    dir + '/src/assets/images/profile/my-path.webp',
                  ),
                );
              }

              if (configJson.APP.myDownloads) {
                promises.push(
                  downloadProfileImage(
                    configJson.APP.myDownloads,
                    dir + '/src/assets/images/profile/downloads.webp',
                  ),
                );
              }

              Promise.all(promises).then(() => {
                resolve({
                  id: configJson.APP.sku,
                  name: configJson.APP.name,
                });
              }, reject);
            }),
          ),
        )
        .on('error', function (err) {
          clearInstance();
          reject(err + '\nCheck if the instance exists in the server');
        })
        .on('data', () => {});
    } else {
      reject('Missing instance. See gulp help for more');
    }
    console.log(config);

    // Genera il file environment.ts con la struttura corretta
    const finalEnvContent = `import {Environment, shards, redirects} from '@wm-types/environment';

export const environment: Environment = {
  production: ${envJson.production},
  debug: ${envJson.debug},
  appId: ${envJson.appId},
  shardName: '${envJson.shardName}',
  shards,
  redirects,
};
`;
    
    fs.writeFileSync(instancesDir + instanceName + '/src/environments/environment.ts', finalEnvContent);

    // ionic build --configuration=production sostituisce environment.ts con environment.prod.ts
    // (vedi angular.json). Senza questo file allineato all'id CLI, il bundle nativo resta
    // con l'appId hardcoded del template core (52).
    const finalProdEnvContent = `import {Environment, shards, redirects} from '@wm-types/environment';

export const environment: Environment = {
  production: true,
  appId: ${envJson.appId},
  shardName: '${envJson.shardName}',
  shards,
  redirects,
};
`;
    fs.writeFileSync(
      instancesDir + instanceName + '/src/environments/environment.prod.ts',
      finalProdEnvContent,
    );
  });
}

function clearInstance(instanceName) {
  if (instanceName) {
    var dir = instancesDir + instanceName;

    sh.exec('rm -rf ' + dir);
  }
}

function abort(err) {
  error(err);
  error('------------------------- Aborting -------------------------');
}

const ABORTING_BANNER = '------------------------- Aborting -------------------------';

function validatePosthogConfig() {
  const posthogPath = instancesDir + 'posthog.json';

  let posthogConfig;
  try {
    posthogConfig = JSON.parse(fs.readFileSync(posthogPath, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') {
      error('PostHog validation failed: file not found at ' + posthogPath);
      error('Fix: create ' + posthogPath + ' with POSTHOG_KEY and POSTHOG_HOST');
    } else {
      error('PostHog validation failed: invalid JSON in ' + posthogPath);
      error('Parse error: ' + err.message);
      error('Fix: ensure ' + posthogPath + ' contains valid JSON');
    }
    error(ABORTING_BANNER);
    throw new Error('PostHog config validation failed');
  }

  const requiredKeys = ['POSTHOG_KEY', 'POSTHOG_HOST'];
  for (const key of requiredKeys) {
    const val = posthogConfig[key];
    if (!val || typeof val !== 'string' || !val.trim()) {
      error('PostHog validation failed: ' + key + ' is missing or empty in ' + posthogPath);
      error('Fix: add a valid string value for ' + key + ' in ' + posthogPath);
      error(ABORTING_BANNER);
      throw new Error('PostHog config validation failed: ' + key);
    }
  }

  if (verbose) success('PostHog config validated successfully');
}

function checkBuildsFolder() {
  if (!fs.existsSync('builds/')) {
    if (verbose) debug('Creating builds folder...');
    sh.exec('mkdir builds');
  }
}

/**
 * Genera splash screen e icone per la piattaforma indicata invocando cordova-res, previa
 * validazione delle dimensioni delle immagini sorgente (vedi validateResourceDimensions).
 * icon.png, notification_icon.png e splash.png sono validati e generati in modo pienamente
 * indipendente l'uno dall'altro: ognuno ha una propria chiamata cordova-res dedicata
 * (--type icon / --type splash), perché cordova-res fa fallire l'INTERA invocazione se anche
 * una sola risorsa richiesta non è valida — senza invocazioni separate, una singola risorsa
 * sotto soglia impedirebbe la generazione anche delle altre, valide.
 */
async function updateResources(instanceName, platform) {
  if (platform !== 'ios' && platform !== 'android') {
    warn('No platform specified for resource regeneration, skipping');
    return;
  }

  info('Generating splash screen and icon for platform ' + platform);
  var dir = instancesDir + instanceName;
  var iconMinSize = 1024;
  var splashMinSize = platform === 'android' ? 1920 : 2732;

  var notifResult = {usable: true};
  if (platform === 'android') {
    notifResult = await validateResourceDimensions(
      dir + '/resources/notification_icon.png',
      'notification_icon.png',
      iconMinSize,
    );
    if (notifResult.proceed === false) {
      throw new Error('Build interrotta: notification_icon.png non valido');
    }
  }

  var iconResult = await validateResourceDimensions(
    dir + '/resources/icon.png',
    'icon.png',
    iconMinSize,
  );
  if (iconResult.proceed === false) {
    throw new Error('Build interrotta: icon.png non valido');
  }

  var splashResult = await validateResourceDimensions(
    dir + '/resources/splash.png',
    'splash.png',
    splashMinSize,
  );
  if (splashResult.proceed === false) {
    throw new Error('Build interrotta: splash.png non valido');
  }

  if (platform === 'android') {
    if (notifResult.usable) {
      var notifExec = sh.exec(
        'cordova-res ' +
          platform +
          ' --skip-config --copy --type icon --icon-source resources/notification_icon.png' +
          ' --icon-foreground-source resources/notification_icon.png --icon-background-source resources/notification_icon.png' +
          outputRedirect,
        {
          cwd: instancesDir + instanceName,
        },
      );
      if (notifExec.code !== 0) {
        warn('Generazione notification_icon.png fallita (cordova-res exit code ' + notifExec.code + ')');
      } else {
        var sizes = ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi'];
        for (let size of sizes) {
          sh.exec(
            'mv android/app/src/main/res/mipmap-' +
              size +
              '/ic_launcher.png android/app/src/main/res/mipmap-' +
              size +
              '/notification_icon.png' +
              outputRedirect,
            {
              cwd: instancesDir + instanceName,
            },
          );
          sh.exec(
            'cp android/app/src/main/res/mipmap-' +
              size +
              '/notification_icon.png android/app/src/main/res/drawable-port-' +
              size +
              '/notification_icon.png' +
              outputRedirect,
            {
              cwd: instancesDir + instanceName,
            },
          );
        }
        // Crea anche la risorsa "base" notification_icon in drawable (richiesta da lint)
        sh.exec(
          'cp android/app/src/main/res/mipmap-mdpi/notification_icon.png android/app/src/main/res/drawable/notification_icon.png' +
            outputRedirect,
          {
            cwd: instancesDir + instanceName,
          },
        );
      }
    } else {
      warn('Generazione notification_icon.png saltata: rimane quella esistente/di default');
    }
  }

  if (iconResult.usable) {
    var iconExec = sh.exec(
      'cordova-res ' + platform + ' --skip-config --copy --type icon' + outputRedirect,
      {
        cwd: instancesDir + instanceName,
      },
    );
    if (iconExec.code !== 0) {
      warn('Generazione icon.png fallita (cordova-res exit code ' + iconExec.code + ')');
    }

    // Su cordova-res 'icon' e 'adaptive-icon' sono due resource type indipendenti: i flag
    // --icon-foreground-source/--icon-background-source vengono letti solo quando il type è
    // 'adaptive-icon' (verificato nel sorgente installato, dist/cli.js: generateRunOptions
    // valorizza 'foreground'/'background' solo se types.includes('adaptive-icon')). Passarli
    // insieme a --type icon non genera un errore: vengono semplicemente ignorati in silenzio,
    // lasciando ic_launcher_foreground.png/ic_launcher_background.png mai aggiornati — da qui
    // i WARN "Error occurred while copying resources/android/icon/<density>-foreground.png"
    // (il passo di copia si aspettava file adaptive-icon che la generazione non aveva mai
    // prodotto). Serve quindi una seconda invocazione dedicata, solo per Android.
    if (platform === 'android') {
      var adaptiveIconExec = sh.exec(
        'cordova-res ' +
          platform +
          ' --skip-config --copy --type adaptive-icon' +
          ' --icon-foreground-source resources/icon.png --icon-background-source resources/icon.png' +
          outputRedirect,
        {
          cwd: instancesDir + instanceName,
        },
      );
      if (adaptiveIconExec.code !== 0) {
        warn(
          'Generazione adaptive icon (foreground/background) fallita (cordova-res exit code ' +
            adaptiveIconExec.code +
            ')',
        );
      }
    }
  } else {
    warn('Generazione icon.png saltata: rimane quella esistente/di default');
  }

  if (splashResult.usable) {
    var splashExec = sh.exec(
      'cordova-res ' + platform + ' --skip-config --copy --type splash' + outputRedirect,
      {
        cwd: instancesDir + instanceName,
      },
    );
    if (splashExec.code !== 0) {
      warn('Generazione splash.png fallita (cordova-res exit code ' + splashExec.code + ')');
    }
  } else {
    warn('Generazione splash.png saltata: rimane lo splash screen esistente/di default');
  }

  info('Splash screen and icon generation completed');
}

function initCapacitor(instanceName, id, name) {
  info('Initializing capacitor project');
  sh.exec('npx cap init ' + name + ' ' + id + outputRedirect, {
    cwd: instancesDir + instanceName,
  });
  info('Capacitor project initialized');
}

function resolveBuildConfiguration(instanceName) {
  const envPath = instancesDir + instanceName + '/src/environments/environment.ts';
  const angularJsonPath = instancesDir + instanceName + '/angular.json';
  if (!fs.existsSync(envPath) || !fs.existsSync(angularJsonPath)) return 'production';

  const envContent = fs.readFileSync(envPath, 'utf8');
  const shardMatch = envContent.match(/shardName:\s*['"]([^'"]+)['"]/);
  const shardName = shardMatch ? shardMatch[1] : null;
  if (!shardName) return 'production';

  const angularJson = JSON.parse(fs.readFileSync(angularJsonPath, 'utf8'));
  const configurations = Object.keys(
    angularJson.projects?.app?.architect?.build?.configurations || {},
  ).filter(name => name !== 'production' && name !== 'ci');

  // Match esatto prima, poi "shardName inizia per <configuration>" — stesso algoritmo di
  // core/scripts/serve.js, per coprire varianti dev/prod dello stesso shard.
  let shardConfiguration = null;
  if (configurations.includes(shardName)) {
    shardConfiguration = shardName;
  } else {
    const prefixMatches = configurations
      .filter(name => shardName.startsWith(name))
      .sort((a, b) => b.length - a.length);
    shardConfiguration = prefixMatches[0] ?? null;
  }

  return shardConfiguration ? 'production,' + shardConfiguration : 'production';
}

/**
 * Ferma la lavorazione di un'istanza se i CSS per istanza non ci sono (oc:8613).
 *
 * Quei fogli vivono in wm-core e nessuno li referenzia a compile-time: se mancano, la glob di
 * `assets` non trova nulla e la build riesce comunque, producendo un binario nativo senza le
 * personalizzazioni dei clienti. Qui il controllo pesa piu' che altrove, perche' da qui si va
 * agli store, dove un tema mancante non si corregge con un redeploy.
 *
 * Gira con `cwd` nella **copia dell'istanza**, che e' cio' che viene davvero buildato: farlo in
 * `core/` passerebbe anche se la copia avesse perso gli asset del submodule.
 */
function checkInstanceThemes(instanceName) {
  // Uno dei due soli punti in cui il percorso dello script resta scritto per esteso — l'altro e'
  // `preview.yml` — e per lo stesso motivo: qui serve distinguere «lo script non c'e'» da «i temi
  // non ci sono», e quella distinzione richiede di guardare il file. Altrove si usa
  // `npm run check-themes`, definito una volta in `core/package.json`.
  const script = 'src/app/shared/wm-core/scripts/check-themes.js';
  // Due guasti diversi che il solo exit code confonderebbe: lo script assente vuol dire istanza
  // creata prima di oc:8613 e mai rigenerata, e si risolve rigenerandola, non cercando i temi.
  if (!fs.existsSync(instancesDir + instanceName + '/' + script)) {
    throw new Error(
      'Build interrotta: in ' +
        instanceName +
        ' manca ' +
        script +
        ". L'istanza e' stata creata prima di oc:8613: rigenerala invece di cercare i temi.",
    );
  }
  const check = sh.exec('node ' + script, {cwd: instancesDir + instanceName});
  if (check.code !== 0) {
    throw new Error('Build interrotta: temi per istanza mancanti in ' + instanceName);
  }
}

/**
 * Verifica che i temi **gia' buildati** dentro `www/` siano quelli attesi (oc:8613).
 *
 * `checkInstanceThemes()` guarda i sorgenti nel submodule, non l'output: quando si riusa una
 * `www/` esistente invece di ribuildare, quei sorgenti possono essere a posto e la `www/` essere
 * comunque vecchia. E' il caso reale di `instances/caiparma`, la cui `www/theme` contiene tre temi
 * sui nove attesi, quelli che questo prodotto aveva prima dello spostamento in wm-core.
 */
function checkBuiltThemes(instanceName) {
  const dir = instancesDir + instanceName;
  const manifest = dir + '/theme-manifest.json';
  if (!fs.existsSync(manifest)) return; // gia' segnalato da checkInstanceThemes()
  let expected;
  try {
    expected = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  } catch (err) {
    throw new Error('Build interrotta: ' + manifest + ' non e\' JSON valido — ' + err.message);
  }
  if (!Array.isArray(expected)) {
    throw new Error('Build interrotta: ' + manifest + ' deve contenere un array di temi.');
  }
  const missing = expected.filter(theme => !fs.existsSync(dir + '/www/theme/' + theme));
  if (missing.length > 0) {
    throw new Error(
      'Build interrotta: la `www/` di ' +
        instanceName +
        ' e\' vecchia — mancano ' +
        missing.length +
        ' temi su ' +
        expected.length +
        ' (' +
        missing.join(', ') +
        '). Cancellala per farla ribuildare.',
    );
  }
}

function runIonicBuild(instanceName) {
  if (verbose) debug('Running ionic build');
  checkInstanceThemes(instanceName);
  const configuration = resolveBuildConfiguration(instanceName);
  if (verbose) debug('Using build configuration: ' + configuration);
  sh.exec('ionic build --configuration=' + configuration + outputRedirect, {
    cwd: instancesDir + instanceName,
  });
  if (verbose) debug('Ionic build completed');
}

function addAndroidPlatform(instanceName, force) {
  return new Promise((resolve, reject) => {
    if (force) {
      if (verbose) debug('Forcing android platform installation');
      sh.exec('rm -rf android' + outputRedirect, {
        cwd: instancesDir + instanceName,
      });
    }
    // Quando la `www/` esiste gia' il build non gira, e con lui nemmeno il gate: una copia
    // stantia passerebbe agli store senza i CSS dei clienti. Servono entrambi i controlli,
    // perche' guardano cose diverse — i sorgenti nel submodule e l'output in `www/` (oc:8613).
    if (!fs.existsSync(instancesDir + instanceName + '/www')) {
      runIonicBuild(instanceName);
    } else {
      checkInstanceThemes(instanceName);
      checkBuiltThemes(instanceName);
    }
    if (!fs.existsSync(instancesDir + instanceName + '/android')) {
      if (verbose) debug('Adding android platform');
      const result = sh.exec('npx cap add android' + outputRedirect, {
        cwd: instancesDir + instanceName,
        silent: !verbose,
      });
      if (result.code !== 0) {
        reject(`Failed to add android platform: ${result.stderr}`);
        return;
      }
      // Attendi che i file vengano creati
      const checkInterval = setInterval(() => {
        if (fs.existsSync(instancesDir + instanceName + '/android/build.gradle')) {
          clearInterval(checkInterval);
          if (verbose) debug('Android platform added successfully');
          resolve();
        }
      }, 500);
      // Timeout dopo 30 secondi
      setTimeout(() => {
        clearInterval(checkInterval);
        if (!fs.existsSync(instancesDir + instanceName + '/android/build.gradle')) {
          reject('Timeout waiting for Android platform files to be created');
        } else {
          resolve();
        }
      }, 30000);
    } else {
      if (verbose) debug('Android platform already exists');
      resolve();
    }
  });
}

function updateAndroidPlatform(instanceName, appId, appName) {
  return new Promise((resolve, reject) => {
    runIonicBuild(instanceName);
    addAndroidPlatform(instanceName, argv.force)
      .then(() => {
        if (verbose) debug('Updating android platform');
        const result = sh.exec('npx cap copy android' + outputRedirect, {
          cwd: instancesDir + instanceName,
          silent: !verbose,
        });
        if (result.code !== 0) {
          reject(`Failed to copy android platform: ${result.stderr}`);
          return;
        }
        _updateAndroidFiles(instanceName, appId, appName, resolve, reject);
      })
      .catch(reject);
  });
}

function _updateAndroidFiles(instanceName, appId, appName, resolve, reject) {

    var split = version.version.split('.'),
      versionCode = version.code;

    let hasUgc = false;
    try {
      const instanceConfig = JSON.parse(
        fs.readFileSync(instancesDir + instanceName + '/config.json', 'utf8'),
      );
      hasUgc = instanceConfig?.MAP?.record_track_show === true;
      if (verbose) debug('UGC enabled for ' + instanceName + ': ' + hasUgc);
    } catch (err) {
      warn('Could not read config.json for ' + instanceName + ' — defaulting to no UGC permissions');
    }

    var promises = [];

    // build.gradle
    promises.push(
      new Promise((resolve, reject) => {
        const buildGradlePath = instancesDir + instanceName + '/android/app/build.gradle';
        if (!fs.existsSync(buildGradlePath)) {
          if (verbose) debug('build.gradle not found, skipping update');
          resolve();
          return;
        }
        // R8 nella release (oc:8892): fatto prima della pipeline gulp, in modo sincrono, così un
        // template inatteso ferma la build con un errore invece di perdersi nello stream.
        try {
          const buildGradle = fs.readFileSync(buildGradlePath, 'utf8');
          fs.writeFileSync(buildGradlePath, applyR8ToBuildGradle(buildGradle, !argv.skipR8));
          if (argv.skipR8) warn('R8 disattivato per questa build (--skip-r8)');
        } catch (err) {
          reject(err.message);
          return;
        }
        gulp
          .src(buildGradlePath)
          .pipe(replace(/versionCode ([0-9]*)/g, 'versionCode ' + versionCode))
          .pipe(replace(/versionName "([0-9\.]*)"/g, 'versionName "' + version.version + '"'))
          .pipe(gulp.dest(instancesDir + instanceName + '/android/app/'))
          .on('end', () => {
            if (verbose) debug('build.gradle updated successfully');
            resolve();
          })
          .on('error', reject);
      }),
    );

    // gradle.properties: R8 in modalità compatibile (oc:8892)
    promises.push(
      new Promise((resolve, reject) => {
        const gradlePropertiesPath = instancesDir + instanceName + '/android/gradle.properties';
        if (!fs.existsSync(gradlePropertiesPath)) {
          if (verbose) debug('gradle.properties not found, skipping R8 compat mode');
          resolve();
          return;
        }
        try {
          const gradleProperties = fs.readFileSync(gradlePropertiesPath, 'utf8');
          fs.writeFileSync(gradlePropertiesPath, ensureR8CompatMode(gradleProperties));
          resolve();
        } catch (err) {
          reject(`Error updating gradle.properties: ${err}`);
        }
      }),
    );

    // proguard-rules.pro: regole R8 versionate in resources/android (oc:8892)
    promises.push(
      new Promise((resolve, reject) => {
        try {
          fs.copyFileSync(
            'resources/android/proguard-rules.pro',
            instancesDir + instanceName + '/android/app/proguard-rules.pro',
          );
          resolve();
        } catch (err) {
          reject(`Error copying proguard-rules.pro: ${err}`);
        }
      }),
    );

    // variables.gradle
    promises.push(
      new Promise((resolve, reject) => {
        const variablesGradlePath = instancesDir + instanceName + '/android/variables.gradle';
        if (!fs.existsSync(variablesGradlePath)) {
          if (verbose) debug('variables.gradle not found, skipping update');
          resolve();
          return;
        }
        gulp
          .src(variablesGradlePath)
          .pipe(replace(/minSdkVersion = ([0-9]{2})/g, 'minSdkVersion = 28'))
          .pipe(replace(/compileSdkVersion = ([0-9]{2})/g, 'compileSdkVersion = 36'))
          .pipe(replace(/targetSdkVersion = ([0-9]{2})/g, 'targetSdkVersion = 36'))
          .pipe(gulp.dest(instancesDir + instanceName + '/android/'))
          .on('end', () => {
            if (verbose) debug('variables.gradle updated successfully');
            resolve();
          })
          .on('error', reject);
      }),
    );

    // AndroidManifest.xml
    promises.push(
      new Promise((resolve, reject) => {
        const manifestPath = instancesDir + instanceName + '/android/app/src/main/AndroidManifest.xml';
        if (!fs.existsSync(manifestPath)) {
          if (verbose) debug('AndroidManifest.xml not found, skipping update');
          resolve();
          return;
        }
        const domain = resolveInstanceDomain(instanceName);
        gulp
          .src(manifestPath)
          .pipe(
            replace(/<manifest ([^>]*) package="([^"]*)"/g, '<manifest $1 package="' + appId + '"'),
          )
          .pipe(
            replace(
              /android:name="[^"]*.MainActivity"/g,
              'android:name="' + appId + '.MainActivity"',
            ),
          )
          .pipe(manageAndroidPermissions(hasUgc))
          .pipe(manageDeepLinkIntentFilter(domain))
          .pipe(gulp.dest(instancesDir + instanceName + '/android/app/src/main/'))
          .on('end', () => {
            if (verbose) debug('AndroidManifest.xml updated successfully');
            resolve();
          })
          .on('error', reject);
      }),
    );

    // strings.xml
    promises.push(
      new Promise((resolve, reject) => {
        const stringXml = `<?xml version='1.0' encoding='utf-8'?>
<resources>
    <string name="app_name">${appName}</string>
    <string name="title_activity_main">${appName}</string>
    <string name="package_name">${appId}</string>
    <string name="custom_url_scheme">${appId}</string>
</resources>
        `;
        try {
          fs.writeFileSync(
            instancesDir + instanceName + '/android/app/src/main/res/values/strings.xml',
            stringXml,
          );
          if (verbose) debug('strings.xml updated successfully');
          resolve();
        } catch (err) {
          reject(err);
        }
      }),
    );

    Promise.all(promises).then(
      res => {
        if (verbose) debug('Android platform updated successfully');
        resolve();
      },
      err => {
        reject(err);
      },
    );
}
function configureGradleJdk(instanceName) {
  return new Promise((resolve, reject) => {
    const gradlePropertiesPath = `${instancesDir}${instanceName}/android/gradle.properties`;
    
    // Rileva il JAVA_HOME dall'ambiente o usa un comando per trovarlo
    let javaHome = process.env.JAVA_HOME;
    
    if (!javaHome) {
      // Prova a trovare Java usando il comando 'java -XshowSettings:properties -version'
      try {
        const javaVersionOutput = sh.exec('java -XshowSettings:properties -version 2>&1', { silent: true });
        const javaHomeMatch = javaVersionOutput.match(/java\.home\s*=\s*(.+)/i);
        if (javaHomeMatch) {
          javaHome = javaHomeMatch[1].trim();
        }
      } catch (e) {
        if (verbose) debug('Could not detect JAVA_HOME automatically');
      }
    }
    
    // Se ancora non trovato, prova percorsi comuni su macOS
    if (!javaHome && process.platform === 'darwin') {
      const commonPaths = [
        '/Library/Java/JavaVirtualMachines',
        '/usr/libexec/java_home',
      ];
      try {
        const javaHomeOutput = sh.exec('/usr/libexec/java_home -v 21 2>/dev/null || /usr/libexec/java_home 2>/dev/null', { silent: true });
        if (javaHomeOutput && javaHomeOutput.trim()) {
          javaHome = javaHomeOutput.trim();
        }
      } catch (e) {
        if (verbose) debug('Could not find Java using /usr/libexec/java_home');
      }
    }

    if (!javaHome) {
      if (verbose) warn('JAVA_HOME not found, Gradle will use the default JDK');
      resolve(); // Non è un errore critico, Gradle userà il JDK di default
      return;
    }

    if (verbose) debug(`Configuring Gradle JDK to: ${javaHome}`);

    // Crea il file gradle.properties se non esiste
    let gradlePropertiesContent = '';
    if (fs.existsSync(gradlePropertiesPath)) {
      gradlePropertiesContent = fs.readFileSync(gradlePropertiesPath, 'utf8');
    }

    // Rimuovi eventuali configurazioni JDK esistenti
    gradlePropertiesContent = gradlePropertiesContent.replace(/org\.gradle\.java\.home\s*=.*/g, '');
    
    // Aggiungi la nuova configurazione JDK
    const jdkConfig = `org.gradle.java.home=${javaHome}\n`;
    
    // Aggiungi alla fine del file, rimuovendo spazi vuoti finali
    gradlePropertiesContent = gradlePropertiesContent.trim();
    if (gradlePropertiesContent && !gradlePropertiesContent.endsWith('\n')) {
      gradlePropertiesContent += '\n';
    }
    gradlePropertiesContent += jdkConfig;

    try {
      fs.writeFileSync(gradlePropertiesPath, gradlePropertiesContent);
      if (verbose) debug(`gradle.properties updated successfully with JDK path: ${javaHome}`);
      resolve();
    } catch (err) {
      reject(`Error updating gradle.properties: ${err}`);
    }
  });
}

function build(instanceName, geohubInstanceId, shardName = 'geohub') {
  // setAPI(instanceName);
  return new Promise((resolve, reject) => {
    if (!instanceName) {
      reject('Instance name requred. See gulp help');
      return;
    }
    if (wrongInstanceVersion.includes(instanceName)) {
      info('Wrong version change it');
      version.code = +`1${version.code}`;
      version.version = `1${version.version}`;
    }
    if (!geohubInstanceId) {
      reject('Geohub instance id requred. See gulp help');
      return;
    }

    validatePosthogConfig();

    if (verbose) debug('Starting `build(' + instanceName + ',' + geohubInstanceId + ')`');
    if (verbose) debug('`build()`- running `create()`');
    var force = false;
    if (!!argv.force || !fs.existsSync(instancesDir + instanceName)) force = true;
    create(instanceName, force).then(
      function () {
        if (verbose) debug('`build()` - create completed');
        try {
          fs.copyFileSync(instancesDir + 'posthog.json', instancesDir + instanceName + '/posthog.json');
          if (verbose) debug('posthog.json copied to instance');
        } catch (err) {
          reject(new Error('Failed to copy posthog.json to instance: ' + err.message));
          return;
        }
        if (verbose) debug('`build()`- running `update()`');
        update(instanceName, geohubInstanceId, shardName).then(
          result => {
            if (verbose) debug('`build()` - update completed');
            if (verbose) debug('`build()` completed');

            resolve(result);
          },
          err => {
            if (verbose) debug('Error running `update()` in `build()`');
            reject(err);
          },
        );
      },
      err => {
        if (verbose) debug('Error running `create()` in `build()`');
        reject(err);
      },
    );
  });
}

function buildAndroid(instanceName, geohubInstanceId, shardName) {
  //setAPI(instanceName);
  return new Promise((resolve, reject) => {
    build(instanceName, geohubInstanceId, shardName).then(
      result => {
        if (!result.id) {
          abort('The app id could not be found');
          return;
        }
        if (!result.name) {
          abort('The app name could not be found');
          return;
        }
        initCapacitor(instanceName, result.id, result.name);
        updateAndroidPlatform(instanceName, result.id, result.name).then(
          () => {
            updateResources(instanceName, 'android').then(
              () => {
                // AGP e Gradle wrapper sono quelli del template di Capacitor 8 (8.13.0 e
                // 8.14.3): forzarli qui li riportava indietro a ogni aggiornamento (oc:9073).
                // Configura il JDK per Gradle
                configureGradleJdk(instanceName)
                  .then(() => {
                    resolve();
                  })
                  .catch(err => {
                    abort(err);
                    reject(err);
                  });
              },
              err => {
                reject(err);
              },
            );
          },
          err => {
            reject(err);
          },
        );
      },
      err => {
        error(err);
        reject(err);
      },
    );
  });
}

function setAPI(instanceName) {
  if (instanceName === 'carg') {
    API = APICARG;
  }
}

function buildAndroidApk(instanceName, geohubInstanceId, type) {
  return new Promise((resolve, reject) => {
    if (type !== 'Debug' && type !== 'Release') {
      error('Cannot build ' + type + ' apk');
      reject('Cannot build ' + type + ' apk');
    }

    buildAndroid(instanceName, geohubInstanceId).then(
      () => {
        //setAPI(instanceName);
        if (verbose) debug('Assembling the ' + type + ' apk');
        var gradlecom = './gradlew tasks app:assemble';
        if (process.platform === 'win32') gradlecom = 'gradlew tasks app:assemble';
        sh.exec(gradlecom + type + outputRedirect, {
          cwd: instancesDir + instanceName + '/android',
        });
        if (verbose)
          debug(
            "on windows if BUILD FAILED add ANDROID_HOME variable in 'Environment Variables' as C:\\Users\\USER\\AppData\\Local\\Android\\Sdk",
          );
        debug(
          type +
            ' apk built in ' +
            instancesDir +
            instanceName +
            '/android/app/build/outputs/apk/' +
            type.toLowerCase() +
            '/app-' +
            type.toLowerCase() +
            '-unsigned.apk',
        );
        resolve();
      },
      err => {
        reject(err);
      },
    );
  });
}

function signAndroidApk(instanceName, alias) {
  info('Signing release apk...');
  if (
    fs.existsSync(
      'builds/' + instanceName + '/android/' + instanceName + '_' + version.version + '.apk',
    )
  ) {
    if (verbose) debug('Removing old existing incompatible builds');
    sh.exec(
      'rm builds/' +
        instanceName +
        '/android/' +
        instanceName +
        '_' +
        version.version +
        '.apk' +
        outputRedirect,
    );
  }
  if (verbose) debug('Moving release apk to builds directory');
  sh.exec(
    'cp ' +
      instancesDir +
      instanceName +
      '/android/app/build/outputs/apk/release/app-release-unsigned.apk builds/tmp/app-release-unsigned.apk',
  );
  if (verbose) debug('Checking instance in builds directory');
  if (!fs.existsSync('builds/' + instanceName)) sh.exec('mkdir builds/' + instanceName);
  if (!fs.existsSync('builds/' + instanceName + '/android'))
    sh.exec('mkdir builds/' + instanceName + '/android');
  if (verbose) debug('Signing the release apk');
  const password = process.env['PASS'] || '';
  sh.exec(
    'apksigner sign --in builds/tmp/app-release-unsigned.apk --out builds/' +
      instanceName +
      '/android/' +
      instanceName +
      '_' +
      version.version +
      '.apk --ks builds/keys/' +
      alias +
      '.keystore --ks-key-alias ' +
      alias +
      ' --ks-pass pass:' +
      password +
      ' --v4-signing-enabled false' +
      (verbose ? ' --verbose' : '') +
      outputRedirect,
  );
  info('OK');

  return 'builds/' + instanceName + '/android/' + instanceName + '_' + version.version + '.apk';
}

function checkKeystore(alias) {
  if (!fs.existsSync('builds/keys')) {
    abort('Missing keys folder. Please add it in the builds/ directory');
    return false;
  } else if (!fs.existsSync('builds/keys/' + alias + '.keystore')) {
    abort('Missing key in builds/keys directory. Please add it and try again');
    return false;
  }
  return true;
}

function buildSignedApk(instanceName, geohubInstanceId) {
  return new Promise((resolve, reject) => {
    var alias = argv.alias ? argv.alias : instanceName;

    if (!checkKeystore(alias)) return;

    if (verbose)
      debug(
        'Deploying the android debug apk for instance ' + instanceName + ' to an available device',
      );
    buildAndroidApk(instanceName, geohubInstanceId, 'Release').then(
      () => {
        checkBuildsFolder();

        if (fs.existsSync('builds/tmp')) sh.exec('rm -r builds/tmp');
        sh.exec('mkdir builds/tmp');

        var relativePath = signAndroidApk(instanceName, alias);

        if (verbose) debug('Cleaning temp files');
        sh.exec('rm -rf builds/tmp');

        resolve(relativePath);
      },
      err => {
        if (verbose) debug('Cleaning temp files');
        sh.exec('rm -rf builds/tmp');
        reject(err);
      },
    );
  });
}

function buildAndroidBundle(instanceName, geohubInstanceId, type) {
  return new Promise((resolve, reject) => {
    if (type !== 'Debug' && type !== 'Release') {
      error('Cannot build ' + type + ' app bundle');
      reject('Cannot build ' + type + ' app bundle');
    }

    buildAndroid(instanceName, geohubInstanceId).then(
      () => {
        if (verbose) debug('Assembling the debug apk');
        var gradlecom = './gradlew tasks app:bundle';
        if (process.platform === 'win32') gradlecom = 'gradlew tasks app:bundle';
        sh.exec(gradlecom + type + outputRedirect, {
          cwd: instancesDir + instanceName + '/android',
        });
        if (verbose)
          debug(
            "on windows if BUILD FAILED add ANDROID_HOME variable in 'Environment Variables' as C:\\Users\\USER\\AppData\\Local\\Android\\Sdk",
          );
        debug(
          type +
            ' android app bundle built in ' +
            instancesDir +
            instanceName +
            '/android/app/build/outputs/bundle/' +
            type.toLowerCase() +
            '/app-' +
            type.toLowerCase() +
            '.aab',
        );
        resolve();
      },
      err => {
        reject(err);
      },
    );
  });
}

function signAndroidBundle(instanceName, alias) {
  info('Signing release bundle...');
  if (
    fs.existsSync(
      'builds/' + instanceName + '/android/' + instanceName + '_' + version.version + '.aab',
    )
  ) {
    if (verbose) debug('Removing old existing incompatible builds');
    sh.exec(
      'rm builds/' +
        instanceName +
        '/android/' +
        instanceName +
        '_' +
        version.version +
        '.aab' +
        outputRedirect,
    );
  }
  if (verbose) debug('Moving release bundle to builds directory');
  sh.exec(
    'cp ' +
      instancesDir +
      instanceName +
      '/android/app/build/outputs/bundle/release/app-release.aab builds/tmp/app-release.aab',
  );
  if (verbose) debug('Checking instance in builds directory');
  if (!fs.existsSync('builds/' + instanceName)) sh.exec('mkdir builds/' + instanceName);
  if (!fs.existsSync('builds/' + instanceName + '/android'))
    sh.exec('mkdir builds/' + instanceName + '/android');
  if (verbose) debug('Signing the release bundle');
  sh.exec(
    'jarsigner -sigalg SHA1withRSA -digestalg SHA1 --keystore builds/keys/' +
      alias +
      '.keystore builds/tmp/app-release.aab ' +
      alias +
      ' -storepass T1tup4awmA!' +
      outputRedirect,
  );
  if (verbose) debug('Completing the bundle sign');
  sh.exec(
    'zipalign -v 4 builds/tmp/app-release.aab builds/' +
      instanceName +
      '/android/' +
      instanceName +
      '_' +
      version.version +
      '.aab' +
      outputRedirect,
  );
  info('OK');

  return 'builds/' + instanceName + '/android/' + instanceName + '_' + version.version + '.aab';
}

function buildSignedBundle(instanceName, geohubInstanceId) {
  return new Promise((resolve, reject) => {
    var alias = argv.alias ? argv.alias : instanceName;

    if (!checkKeystore(alias)) return;

    buildAndroidBundle(instanceName, geohubInstanceId, 'Release').then(
      () => {
        checkBuildsFolder();

        if (fs.existsSync('builds/tmp')) sh.exec('rm -r builds/tmp');
        sh.exec('mkdir builds/tmp');

        var relativePath = signAndroidBundle(instanceName, alias);

        if (verbose) debug('Cleaning temp files');
        sh.exec('rm -rf builds/tmp');

        resolve(relativePath);
      },
      err => {
        if (verbose) debug('Cleaning temp files');
        sh.exec('rm -rf builds/tmp');
        reject(err);
      },
    );
  });
}

function addIosPlatform(instanceName, force) {
  if (force) {
    if (verbose) debug('Forcing ios platform installation');
    sh.exec('rm -rf ios' + outputRedirect, {
      cwd: instancesDir + instanceName,
    });
  }
  // Stesso motivo del ramo android, e stessa coppia di controlli.
  if (!fs.existsSync(instancesDir + instanceName + '/www')) {
    runIonicBuild(instanceName);
  } else {
    checkInstanceThemes(instanceName);
    checkBuiltThemes(instanceName);
  }
  if (!fs.existsSync(instancesDir + instanceName + '/ios')) {
    if (verbose) debug('Adding ios platform');
    // Capacitor 8 crea progetti Swift Package Manager di default: il resto del gulpfile
    // (fixPodfile, pod install, App.xcworkspace) presuppone CocoaPods (oc:9073).
    sh.exec('npx cap add ios --packagemanager CocoaPods' + outputRedirect, {
      cwd: instancesDir + instanceName,
    });
    if (verbose) debug('Ios platform added successfully');

    // Installa i pod subito dopo aver aggiunto la piattaforma iOS
    const podfilePath = instancesDir + instanceName + '/ios/App/Podfile';
    if (fs.existsSync(podfilePath)) {
      setIosDeploymentTarget(instanceName);
      // Con Capacitor 8, se il `pod install` interno di `cap add` fallisce (per esempio perché
      // l'indice locale di CocoaPods non conosce ancora il pod PostHog richiesto dal plugin
      // capawesome) il Podfile resta senza i plugin e nessuno lo segnala: `cap update` li
      // riscrive e rifà `pod install`; se fallisce si riprova aggiornando l'indice (oc:9073).
      if (verbose) debug('Registering Capacitor plugins and installing CocoaPods dependencies');
      const updateResult = sh.exec('npx cap update ios' + outputRedirect, {
        cwd: instancesDir + instanceName,
        silent: !verbose,
      });
      if (updateResult.code !== 0) {
        warn('npx cap update ios non riuscito: riprovo con pod install --repo-update');
        const retryResult = sh.exec('pod install --repo-update' + outputRedirect, {
          cwd: instancesDir + instanceName + '/ios/App',
          silent: !verbose,
        });
        if (retryResult.code !== 0) {
          throw new Error(
            'pod install --repo-update non riuscito (codice ' +
              retryResult.code +
              '): il progetto iOS resterebbe senza i plugin Capacitor',
          );
        }
      }
      if (verbose) debug('CocoaPods dependencies installed successfully');
    } else {
      warn('Podfile non trovato dopo npx cap add ios in: ' + podfilePath);
    }
  }
}

/**
 * Alza il deployment target iOS del progetto generato a IOS_DEPLOYMENT_TARGET, nel Podfile e nel
 * project.pbxproj: Ionic 9 supporta iOS 16+ e Swiper 14 iOS 16.4+ (oc:9073).
 *
 * @param {string} instanceName nome dell'istanza
 */
function setIosDeploymentTarget(instanceName) {
  const appDir = instancesDir + instanceName + '/ios/App';
  const podfilePath = appDir + '/Podfile';
  const pbxprojPath = appDir + '/App.xcodeproj/project.pbxproj';
  fs.writeFileSync(
    podfilePath,
    setPodfilePlatform(fs.readFileSync(podfilePath, 'utf8'), IOS_DEPLOYMENT_TARGET),
  );
  fs.writeFileSync(
    pbxprojPath,
    setPbxprojDeploymentTarget(fs.readFileSync(pbxprojPath, 'utf8'), IOS_DEPLOYMENT_TARGET),
  );
  if (verbose) debug('Deployment target iOS impostato a ' + IOS_DEPLOYMENT_TARGET);
}

function updateIosPlatform(instanceName, appId, appName) {
  return new Promise((resolve, reject) => {
    runIonicBuild(instanceName);
    addIosPlatform(instanceName, argv.force);

    if (verbose) debug('Updating ios platform');
    sh.exec('npx cap copy ios' + outputRedirect, {
      cwd: instancesDir + instanceName,
    });

    // Installa i pod per completare la struttura iOS dopo npx cap copy
    const podfilePath = instancesDir + instanceName + '/ios/App/Podfile';
    if (fs.existsSync(podfilePath)) {
      // Anche su una piattaforma generata prima di Capacitor 8 (minimo iOS 14): i pod di
      // Capacitor 8 vogliono almeno iOS 15 e `pod install` fallirebbe (oc:9073).
      setIosDeploymentTarget(instanceName);
      if (verbose) debug('Installing CocoaPods dependencies after npx cap copy');
      const podInstallResult = sh.exec('pod install' + outputRedirect, {
        cwd: instancesDir + instanceName + '/ios/App',
        silent: !verbose,
      });
      if (podInstallResult.code !== 0) {
        warn(
          'pod install potrebbe non essere riuscito dopo npx cap copy, codice di uscita: ' +
            podInstallResult.code,
        );
        if (verbose)
          debug('Output pod install: ' + podInstallResult.stdout + podInstallResult.stderr);
      } else {
        if (verbose) debug('CocoaPods dependencies installed successfully');
      }
    } else {
      if (verbose)
        debug(
          'Podfile non trovato in: ' +
            podfilePath +
            ', potrebbe essere necessario eseguire npx cap add ios prima',
        );
    }

    var promises = [],
      plistKeysConcatValue = '';
    const plistKeys = {
      NSCameraUsageDescription:
        'The app require access to your camera to let you take pictures from the app',
      NSLocationAlwaysUsageDescription:
        'The app require access to your location even when the screen is off to let you record a new path in the most precise way possible',
      NSLocationAlwaysAndWhenInUseUsageDescription:
        'The app require access to your location even when the screen is off to let you record a new path in the most precise way possible',
      NSLocationWhenInUseUsageDescription:
        'Our app uses your location to provide you with accurate navigation directions and personalized suggestions based on your current location when the app is open. This helps us enhance your experience by offering content and services relevant to your location',
      NSMicrophoneUsageDescription:
        'The app require access to your microphone to use the camera properly',
      NSMotionUsageDescription:
        'The app require access to your motions sensors to show your position and orientation in the map.',
      NSPhotoLibraryAddUsageDescription:
        'The app require the ability to add new pictures to your photo library to let you save pictures you take from the app itself',
      NSPhotoLibraryUsageDescription:
        'The app require access to your photo library to let you select some pictures directly from your library to use when submitting a new picture',
    };

    // Info.plist
    promises.push(
      new Promise((resolve, reject) => {
        const infoPlistPath = instancesDir + instanceName + '/ios/App/App/Info.plist';

        // Verifica se il file esiste DOPO npx cap copy ios, altrimenti crealo con un template base
        if (!fs.existsSync(infoPlistPath)) {
          if (verbose)
            debug('Info.plist non trovato dopo npx cap copy ios, creazione template base');
          const infoPlistDir = instancesDir + instanceName + '/ios/App/App/';
          if (!fs.existsSync(infoPlistDir)) {
            if (verbose) debug('Creazione directory: ' + infoPlistDir);
            try {
              fs.mkdirSync(infoPlistDir, {recursive: true});
            } catch (err) {
              reject('Errore nella creazione della directory: ' + err.message);
              return;
            }
          }

          // Template base Info.plist minimo
          const baseInfoPlist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>CFBundleDevelopmentRegion</key>
	<string>en</string>
	<key>CFBundleDisplayName</key>
	<string>${appName}</string>
	<key>CFBundleExecutable</key>
	<string>\$(EXECUTABLE_NAME)</string>
	<key>CFBundleIdentifier</key>
	<string>\$(PRODUCT_BUNDLE_IDENTIFIER)</string>
	<key>CFBundleInfoDictionaryVersion</key>
	<string>6.0</string>
	<key>CFBundleName</key>
	<string>\$(PRODUCT_NAME)</string>
	<key>CFBundlePackageType</key>
	<string>\$(PRODUCT_BUNDLE_PACKAGE_TYPE)</string>
	<key>CFBundleShortVersionString</key>
	<string>${version.version}</string>
	<key>CFBundleVersion</key>
	<string>${argv.bundle || '1'}</string>
	<key>LSRequiresIPhoneOS</key>
	<true/>
	<key>UILaunchStoryboardName</key>
	<string>LaunchScreen</string>
	<key>UIRequiredDeviceCapabilities</key>
	<array>
		<string>armv7</string>
	</array>
	<key>UISupportedInterfaceOrientations</key>
	<array>
		<string>UIInterfaceOrientationPortrait</string>
		<string>UIInterfaceOrientationLandscapeLeft</string>
		<string>UIInterfaceOrientationLandscapeRight</string>
	</array>
	<key>UISupportedInterfaceOrientations~ipad</key>
	<array>
		<string>UIInterfaceOrientationPortrait</string>
		<string>UIInterfaceOrientationPortraitUpsideDown</string>
		<string>UIInterfaceOrientationLandscapeLeft</string>
		<string>UIInterfaceOrientationLandscapeRight</string>
	</array>
	<key>CFBundleURLTypes</key>
	<array>
		<dict>
			<key>CFBundleTypeRole</key>
			<string>Editor</string>
		</dict>
	</array>
</dict>
</plist>`;

          try {
            fs.writeFileSync(infoPlistPath, baseInfoPlist, 'utf8');
            // Verifica che il file sia stato effettivamente creato
            if (!fs.existsSync(infoPlistPath)) {
              reject('Il file Info.plist non è stato creato correttamente in: ' + infoPlistPath);
              return;
            }
            if (verbose) debug('Template Info.plist creato con successo in: ' + infoPlistPath);
          } catch (err) {
            const errorMsg =
              'Errore nella creazione del template Info.plist: ' +
              err.message +
              ' (path: ' +
              infoPlistPath +
              ')';
            if (verbose) debug(errorMsg);
            reject(errorMsg);
            return;
          }
        } else {
          if (verbose) debug('Info.plist trovato, procedo con le modifiche');
        }

        // Verifica finale che il file esista prima di usare gulp.src
        if (!fs.existsSync(infoPlistPath)) {
          reject('Info.plist non esiste e non è stato possibile crearlo: ' + infoPlistPath);
          return;
        }

        var replacer = gulp
          .src(infoPlistPath)
          .pipe(
            replace(
              /<key>CFBundleDisplayName<\/key>([^<]*)<string>[^<]*<\/string>/g,
              '<key>CFBundleDisplayName</key>$1<string>' + appName + '</string>',
            ),
          )
          .pipe(
            replace(
              /<key>CFBundleShortVersionString<\/key>([^<]*)<string>[^<]*<\/string>/g,
              '<key>CFBundleShortVersionString</key>$1<string>' + version.version + '</string>',
            ),
          )
          .pipe(
            replace(
              new RegExp('<key>CFBundleTypeRole</key>[^<]*' + '<string>[^<]*</string>[^<]*', 'g'),
              '',
            ),
          )
          .pipe(
            replace(
              /<key>CFBundleURLTypes<\/key>[^<]*<array>[^<]*<dict>/g,
              `<key>CFBundleURLTypes</key>
  <array>
    <dict>
      <key>CFBundleTypeRole</key>
      <string>Editor</string>
    `,
            ),
          )
          .pipe(
            replace(
              /<key>UIBackgroundModes<\/key>[^<]*<array>[^<]*<string>location<\/string>[^<]*<\/array>[^<]*/g,
              '',
            ),
          );

        for (let key in plistKeys) {
          replacer.pipe(
            replace(
              new RegExp('<key>' + key + '</key>([^<]*)<string>[^<]*</string>[^<]*', 'g'),
              '',
            ),
          );
          plistKeysConcatValue +=
            `
<key>` +
            key +
            `</key>
<string>` +
            plistKeys[key] +
            '</string>';
        }

        replacer
          .pipe(
            replace(
              /<key>CFBundleVersion<\/key>([^<]*)<string>[^<]*<\/string>/g,
              '<key>CFBundleVersion</key>$1<string>' +
                argv.bundle +
                '</string>' +
                plistKeysConcatValue +
                `
  <key>UIBackgroundModes</key>
  <array>
    <string>location</string>
  </array>`,
            ),
          )
          .pipe(gulp.dest(instancesDir + instanceName + '/ios/App/App/'))
          .on('end', () => {
            if (verbose) debug('Info.plist updated successfully');
            resolve();
          })
          .on('error', reject);
      }),
    );

    // App.entitlements — Associated Domains per Universal Links (oc:7980)
    promises.push(
      new Promise((resolve, reject) => {
        const domain = resolveInstanceDomain(instanceName);
        const entitlementsPath = instancesDir + instanceName + '/ios/App/App/App.entitlements';
        const entitlementsContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>com.apple.developer.associated-domains</key>
	<array>
		<string>applinks:${domain}</string>
	</array>
</dict>
</plist>
`;
        try {
          fs.writeFileSync(entitlementsPath, entitlementsContent, 'utf8');
          if (verbose) debug('App.entitlements creato/aggiornato con dominio: ' + domain);
          resolve();
        } catch (err) {
          reject(err);
        }
      }),
    );

    // Collega App.entitlements al target Xcode tramite CODE_SIGN_ENTITLEMENTS
    promises.push(
      new Promise((resolve, reject) => {
        const pbxprojPath =
          instancesDir + instanceName + '/ios/App/App.xcodeproj/project.pbxproj';
        if (!fs.existsSync(pbxprojPath)) {
          reject(`project.pbxproj non trovato in ${pbxprojPath}`);
          return;
        }
        let content = fs.readFileSync(pbxprojPath, 'utf8');

        // remove-then-add per idempotenza su build ripetute
        content = content.replace(/\s*CODE_SIGN_ENTITLEMENTS = [^;]+;/g, '');
        content = content.replace(
          /(PRODUCT_BUNDLE_IDENTIFIER = [^;]+;)/g,
          '$1\n\t\t\t\tCODE_SIGN_ENTITLEMENTS = App/App.entitlements;',
        );

        try {
          fs.writeFileSync(pbxprojPath, content, 'utf8');
          if (verbose) debug('CODE_SIGN_ENTITLEMENTS collegato in project.pbxproj');
          resolve();
        } catch (err) {
          reject(err);
        }
      }),
    );

    Promise.all(promises).then(
      res => {
        if (verbose) debug('Ios platform updated successfully');
        resolve();
      },
      err => {
        reject(err);
      },
    );
  });
}

function buildIos(instanceName, geohubInstanceId, shardName) {
  return new Promise((resolve, reject) => {
    //setAPI(instanceName);
    build(instanceName, geohubInstanceId, shardName).then(
      result => {
        if (!result.id) {
          abort('The app id could not be found');
          return;
        }
        if (!result.name) {
          abort('The app name could not be found');
          return;
        }
        initCapacitor(instanceName, result.id, result.name);
        updateIosPlatform(instanceName, result.id, result.name).then(
          () => {
            updateResources(instanceName, 'ios').then(
              () => resolve(result),
              err => reject(err),
            );
          },
          err => {
            reject(err);
          },
        );
      },
      err => {
        error(err);
        reject(err);
      },
    );
  });
}

function createExportOptionsPlist(instanceName, appId, provisioningProfile) {
  return new Promise((resolve, reject) => {
    if (!instanceName) {
      reject('Instance name required. See gulp help');
      return;
    }

    gulp
      .src('core/exportOptions.plist')
      .pipe(replace('{{WM_APP_ID}}', appId))
      .pipe(replace('{{WM_PROVISIONING_PROFILE}}', provisioningProfile))
      .pipe(gulp.dest('builds/' + instanceName + '/ios/tmp/'))
      .on('end', () => {
        if (verbose) debug('exportOptions.plist updated');
        resolve();
      })
      .on('error', reject)
      .on('data', () => {});
  });
}

function fixPodfile(instanceName) {
  if (fs.existsSync('instances/' + instanceName + '/ios/App/Podfile')) {
    if (verbose) debug('Adding fix code to podfile');
    var podfile = fs.readFileSync('instances/' + instanceName + '/ios/App/Podfile', 'utf8');
    var check = `post_install do |installer| 
  installer.pods_project.targets.each do |target|
    target.build_configurations.each do |config|
      config.build_settings['EXPANDED_CODE_SIGN_IDENTITY'] = ""
      config.build_settings['CODE_SIGNING_REQUIRED'] = "NO"
      config.build_settings['CODE_SIGNING_ALLOWED'] = "NO"
    end
  end
end
`;
    if (podfile.indexOf('post_install do |installer|') === -1) podfile = check + '\n' + podfile;
    fs.writeFileSync('instances/' + instanceName + '/ios/App/Podfile', podfile);
    if (verbose) debug('Podfile now has the code');
    if (verbose) debug('Rerunning pod install');
    sh.exec('pod install' + outputRedirect, {
      cwd: 'instances/' + instanceName + '/ios/App',
    });
    if (verbose) debug('Pod reinstalled');
  }
}

function buildAndUploadIos(instanceName, appName, appId, useSpecificProvisioningProfile) {
  return new Promise((resolve, reject) => {
    var provisioningProfile = useSpecificProvisioningProfile
      ? appId.split('.').pop() + '_distribution'
      : 'webmapp_distribution';

    if (verbose) debug('Cleaning workspace');
    sh.exec(
      'xcodebuild -workspace "App.xcworkspace" -scheme App -sdk iphoneos -configuration Release clean' +
        outputRedirect,
      {
        cwd: 'instances/' + instanceName + '/ios/App',
      },
    );
    if (verbose) debug('Workspace cleaned');
    if (verbose) debug('Editing podfile to prevent archive errors');
    fixPodfile(instanceName);
    if (verbose) debug('Podfile edited succesfully');
    if (verbose) debug('Creating workspace archive');
    sh.exec(
      'xcodebuild -workspace "App.xcworkspace" -scheme App -sdk iphoneos -configuration Release archive -archivePath "../../../../builds/' +
        instanceName +
        '/ios/' +
        appName +
        '_' +
        version.version +
        '.xcarchive" CODE_SIGN_STYLE="Manual" DEVELOPMENT_TEAM="BSTW6XXE23" PROVISIONING_PROFILE_SPECIFIER="' +
        provisioningProfile +
        '" CODE_SIGN_IDENTITY="Apple Distribution: WEBMAPP SRL (BSTW6XXE23)"' +
        outputRedirect,
      {
        cwd: 'instances/' + instanceName + '/ios/App',
      },
    );
    if (verbose) debug('Archive created');
    if (verbose) debug('Exporting the .ipa');
    createExportOptionsPlist(instanceName, appId, provisioningProfile).then(
      () => {
        sh.exec(
          'xcodebuild -exportArchive -archivePath "./' +
            appName +
            '_' +
            version.version +
            '.xcarchive" -exportOptionsPlist "./tmp/exportOptions.plist" -exportPath "./tmp/" -allowProvisioningUpdates',
          {
            cwd: 'builds/' + instanceName + '/ios/',
          },
        );
        if (verbose) debug('.ipa exported');
        if (verbose) debug('Uploading exported .ipa');
        sh.exec(
          'xcrun altool --upload-app --type ios --file "./App.ipa" --apiKey PT5L38QV2W --apiIssuer "69a6de8e-f769-47e3-e053-5b8c7c11a4d1"' +
            (verbose ? ' --verbose' : ''),
          {
            cwd: 'builds/' + instanceName + '/ios/tmp/',
          },
        );
        info('Upload completed');
        resolve();
      },
      err => {
        reject(err);
      },
    );
  });
}

function uploadIos(instanceName, geohubInstanceId) {
  return new Promise((resolve, reject) => {
    buildIos(instanceName, geohubInstanceId).then(
      result => {
        buildAndUploadIos(instanceName, result.name, result.id, false).then(
          () => {
            resolve();
          },
          err => {
            reject();
          },
        );
      },
      err => {
        error(err);
        reject(err);
      },
    );
  });
}

/**
 * Update the configuration in the core for development purposes
 */
gulp.task('set', function (done) {
  abort('Command currently not supported');
  done();
  return;

  var config,
    instanceName = argv.instance,
    geohubInstanceId = argv.geohubInstanceId;

  if (instanceName) {
    if (instanceName.substring(0, 4) === 'http') config = instanceName;
    else if (geohubInstanceId) {
      config = API + '/api/app/webmapp/' + geohubInstanceId;
      console.log(config);
      if (verbose) debug('Using default url: ' + config);
    } else {
      abort('Missing geohub instance id. See gulp help');
      done();
      return;
    }
  } else {
    abort('Missing config. See gulp help');
    done();
    return;
  }

  let configName = '/config.json';

  if (config.split('.').pop() === 'json') configName = '';

  getUrlFile('config.json', config + configName, 'core/').then(
    function () {
      done();
    },
    function (err) {
      abort(err);
      done();
    },
  );
});

/**
 * Update the core and the configuration for the specified instance
 */
gulp.task('build', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '',
    shardName = argv.shardName ?? 'geohub';

  if (verbose) debug('Running build function for ' + instanceName);
  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  build(instanceName, geohubInstanceId, shardName).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build the android platform for the given instance
 */
gulp.task('build-android', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '',
    shardName = argv.shardName ? argv.shardName : 'geohub';

  if (verbose) debug('Building android platform for instance ' + instanceName);
  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  buildAndroid(instanceName, geohubInstanceId, shardName).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build an android apk to use for debugging purposes
 */
gulp.task('build-android-apk-debug', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';

  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }
  if (verbose) debug('Building the android debug apk for instance ' + instanceName);
  buildAndroidApk(instanceName, geohubInstanceId, 'Debug').then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build and deploy an android apk to use for debugging purposes in a device/simulator
 */
gulp.task('deploy-android-apk-debug', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';

  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }
  if (verbose)
    debug(
      'Deploying the android debug apk for instance ' + instanceName + ' to an available device',
    );
  buildAndroidApk(instanceName, geohubInstanceId, 'Debug').then(
    () => {
      if (verbose) debug('Deploying the apk to the device/simulator');
      sh.exec('adb install app/build/outputs/apk/debug/app-debug.apk', {
        cwd: instancesDir + instanceName + '/android',
      });
      if (verbose) debug('deploy completed');
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build the android apk to use when testing a prerelease version
 */
gulp.task('build-android-apk', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';

  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }
  if (verbose) debug('Building the android release apk for instance ' + instanceName);
  buildSignedApk(instanceName, geohubInstanceId).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build and deploy the android apk to use when testing a prerelease version
 */
gulp.task('deploy-android-apk', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';

  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }
  if (verbose)
    debug(
      'Deploying the android release apk for instance ' +
        instanceName +
        ' to an available device/simulator',
    );
  buildSignedApk(instanceName, geohubInstanceId).then(
    relativePath => {
      if (verbose) debug('Deploying the apk to the device/simulator');
      sh.exec('adb install ' + relativePath);
      if (verbose) debug('Deploy completed');
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build the android apk to use when testing a prerelease version
 */
gulp.task('build-android-bundle', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';
  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  if (verbose) debug('Building the android release bundle for instance ' + instanceName);
  buildSignedBundle(instanceName, geohubInstanceId).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build the ios platform for the given instance
 */
gulp.task('build-ios', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '',
    shardName = argv.shardName ? argv.shardName : 'geohub';
  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  if (verbose) debug('Building iOS platform for instance ' + instanceName);
  buildIos(instanceName, geohubInstanceId, shardName).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Build the ios platform for the given instance
 */
gulp.task('upload-ios', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';

  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  if (verbose) debug('Building and uploading the iOS version for instance ' + instanceName);
  uploadIos(instanceName, geohubInstanceId).then(
    () => {
      done();
    },
    err => {
      abort(err);
      done();
    },
  );
});

/**
 * Perform all the needed operation to release the ios and android version of the specified app
 */
gulp.task('release', function (done) {
  var instanceName = argv.instance ? argv.instance : '',
    geohubInstanceId = argv.geohubInstanceId ? argv.geohubInstanceId : '';
  if (!instanceName) {
    abort('Instance name requred. See gulp help');
    done();
    return;
  }
  if (!geohubInstanceId) {
    abort('Geohub instance id requred. See gulp help');
    done();
    return;
  }

  title('Building and uploading the iOS version for instance ' + instanceName);
  uploadIos(instanceName, geohubInstanceId).then(
    () => {
      success(instanceName + ' ios version uploaded successfully');
      title('Building the android release app bundle for instance ' + instanceName);
      buildSignedBundle(instanceName, geohubInstanceId).then(
        () => {
          success(instanceName + ' android version built successfully');
          done();
        },
        err => {
          abort(err);
          done();
        },
      );
    },
    err => {
      abort(err);
      done();
    },
  );
});

function versionToBundleCode(versionString) {
  // Rimuovi i punti dalla stringa di versione e converte il risultato in un numero
  const parts = versionString.split('.');
  if (parts.length !== 3) {
    throw new Error('La stringa non ha il formato corretto.');
  }
  const major = parts[0].padStart(2, '0');
  const minor = parts[1].padStart(2, '0');
  const patch = parts[2].padStart(2, '0');
  return parseInt(major + minor + patch + '0', 10);
}

function manageAndroidPermissions(hasUgc) {
  const alwaysRemove = ['android.permission.READ_MEDIA_IMAGES'];

  const ugcPermissions = [
    {
      name: 'android.permission.READ_EXTERNAL_STORAGE',
      tag: '<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>',
    },
    {
      name: 'android.permission.WRITE_EXTERNAL_STORAGE',
      tag: '<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>',
    },
  ];

  const removePermission = (content, permissionName) =>
    content.replace(
      new RegExp(`\\s*<uses-permission[^>]*android:name="${permissionName.replace(/\./g, '\\.')}"[^>]*/>`, 'g'),
      '',
    );

  return through.obj(function (file, encoding, callback) {
    let content = file.contents.toString();

    alwaysRemove.forEach(permission => {
      content = removePermission(content, permission);
    });

    ugcPermissions.forEach(p => {
      content = removePermission(content, p.name);
    });

    if (hasUgc) {
      const toAdd = ugcPermissions.map(p => p.tag).join('\n    ');
      content = content.replace(/<\/manifest>/, `    ${toAdd}\n</manifest>`);
    }

    // @capacitor-community/background-geolocation dichiara android.hardware.location.gps senza
    // required="false": il merge del manifest lo rende obbligatorio e Google Play blocca l'invio
    // perché esclude i dispositivi senza GPS. tools:node="replace" fa prevalere questa
    // dichiarazione su quella del plugin.
    if (!/xmlns:tools=/.test(content)) {
      content = content.replace(
        /<manifest\b/,
        '<manifest xmlns:tools="http://schemas.android.com/tools"',
      );
    }
    content = content.replace(
      /\s*<uses-feature[^>]*android:name="android\.hardware\.location\.gps"[^>]*\/>/g,
      '',
    );
    content = content.replace(
      /<\/manifest>/,
      '    <uses-feature android:name="android.hardware.location.gps" android:required="false" tools:node="replace" />\n</manifest>',
    );

    file.contents = Buffer.from(content, encoding);
    this.push(file);
    callback();
  });
}

function manageDeepLinkIntentFilter(domain) {
  const removeMarker = content =>
    content.replace(
      /\s*<!-- BEGIN deep-link-intent-filter -->[\s\S]*?<!-- END deep-link-intent-filter -->/g,
      '',
    );

  return through.obj(function (file, encoding, callback) {
    let content = file.contents.toString();
    content = removeMarker(content);

    const intentFilter = `
        <!-- BEGIN deep-link-intent-filter -->
        <intent-filter android:autoVerify="true">
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.DEFAULT" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" android:host="${domain}" />
        </intent-filter>
        <!-- END deep-link-intent-filter -->`;

    content = content.replace(/(<\/activity>)/, `${intentFilter}\n        $1`);

    file.contents = Buffer.from(content, encoding);
    this.push(file);
    callback();
  });
}

function getJsonEnvironment() {
  const envPath = 'core/src/environments/environment.ts';
  if (!fs.existsSync(envPath)) {
    throw new Error(`File ${envPath} non trovato.`);
  }

  // Leggiamo le shards e redirects dal file wm-types
  const wmTypesPath = 'core/src/app/shared/wm-types/src/environment.ts';
  if (!fs.existsSync(wmTypesPath)) {
    throw new Error(`File ${wmTypesPath} non trovato.`);
  }

  const wmTypesContent = fs.readFileSync(wmTypesPath, 'utf8');

  // Estraiamo le shards
  const shardsMatch = wmTypesContent.match(/export const shards: Shards = ({[\s\S]*?});/);
  if (!shardsMatch || !shardsMatch[1]) {
    throw new Error("Impossibile trovare l'oggetto shards nel file wm-types");
  }

  // Estraiamo i redirects
  const redirectsMatch = wmTypesContent.match(/export const redirects: Redirects = ({[\s\S]*?});/);
  if (!redirectsMatch || !redirectsMatch[1]) {
    throw new Error("Impossibile trovare l'oggetto redirects nel file wm-types");
  }

  const fileEnv = fs.readFileSync(envPath, 'utf8');
  const envMatch = fileEnv.match(/export const environment: Environment = ({[\s\S]*?});/);
  if (!envMatch || !envMatch[1]) {
    throw new Error("Impossibile trovare l'oggetto environment nel file");
  }

  if (verbose) {
    debug('Shards estratte: ' + shardsMatch[1].substring(0, 100) + '...');
    debug('Redirects estratti: ' + redirectsMatch[1].substring(0, 100) + '...');
    debug('Environment estratto: ' + envMatch[1]);
  }

  // Costruiamo l'oggetto environment sostituendo i riferimenti con i valori effettivi
  let envString = envMatch[1];
  envString = envString.replace(/\bshards,/g, 'shards: ' + shardsMatch[1] + ',');
  envString = envString.replace(/\bredirects,/g, 'redirects: ' + redirectsMatch[1] + ',');

  if (verbose) {
    debug("Environment finale prima dell'eval: " + envString);
  }

  const environment = eval('(' + envString + ')');

  if (verbose) {
    debug('Environment creato:');
    console.log(JSON.stringify(environment, null, 2));
  }

  return environment;
}

/**
 * Calcola il dominio pubblico di condivisione di un'istanza, con la stessa
 * logica di EnvironmentService._assignShareLink() (wm-core), alimentata dagli
 * stessi dati (shards/redirects letti da wm-types tramite getJsonEnvironment()).
 * Necessario per generare .well-known e per l'intent-filter/entitlements nativi.
 */
function resolveInstanceDomain(instanceName) {
  const envPath = instancesDir + instanceName + '/src/environments/environment.ts';
  if (!fs.existsSync(envPath)) {
    throw new Error(`File ${envPath} non trovato. Eseguire update() prima di questa funzione.`);
  }
  const envContent = fs.readFileSync(envPath, 'utf8');

  const appIdMatch = envContent.match(/appId:\s*(\d+)/);
  const shardNameMatch = envContent.match(/shardName:\s*'([^']+)'/);
  if (!appIdMatch || !shardNameMatch) {
    throw new Error(`Impossibile determinare appId/shardName da ${envPath}`);
  }
  const appId = parseInt(appIdMatch[1], 10);
  const shardName = shardNameMatch[1];

  const {redirects} = getJsonEnvironment();
  const redirectEntry = Object.entries(redirects).find(
    ([, val]) => val.appId === appId && val.shardName === shardName,
  );
  if (redirectEntry) {
    return redirectEntry[0];
  }

  const subdomain = shardName === 'geohub' ? 'app' : shardName;
  return `${appId}.${subdomain}.webmapp.it`;
}

const DEEP_LINK_TEAM_ID = 'BSTW6XXE23';

/**
 * Genera i file .well-known/apple-app-site-association e assetlinks.json aggregando
 * TUTTE le istanze elencate in deep-links.json. Necessario perché tutte le istanze
 * condividono lo stesso dominio wildcard *.webmapp.it (stesso deploy wm-webapp) — il
 * file .well-known è fisicamente unico, non uno per istanza.
 */
function generateWellKnown() {
  const registry = JSON.parse(fs.readFileSync('deep-links.json', 'utf8'));

  const placeholderEntries = Object.entries(registry).filter(([, entry]) =>
    entry.androidSha256Fingerprints.some(fp => fp.includes('REPLACE_WITH')),
  );
  if (placeholderEntries.length > 0) {
    abort(
      'deep-links.json contiene fingerprint placeholder per: ' +
        placeholderEntries.map(([name]) => name).join(', ') +
        ' — sostituirli con valori reali prima di generare i file.',
    );
    return;
  }

  const appleAppSiteAssociation = {
    applinks: {
      apps: [],
      details: Object.values(registry).map(entry => ({
        appID: `${DEEP_LINK_TEAM_ID}.${entry.bundleId}`,
        // "*" = tutti i path del dominio (formato Apple per "gestisci l'intero dominio")
        paths: ['*'],
      })),
    },
  };

  const assetlinks = Object.values(registry).map(entry => ({
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      // packageName è opzionale: se assente (caso comune con Capacitor, che usa
      // lo stesso appId per iOS e Android), si riusa bundleId anche per Android
      package_name: entry.packageName ?? entry.bundleId,
      sha256_cert_fingerprints: entry.androidSha256Fingerprints,
    },
  }));

  const outDir = 'builds/well-known/';
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, {recursive: true});
  fs.writeFileSync(
    outDir + 'apple-app-site-association',
    JSON.stringify(appleAppSiteAssociation, null, 2),
  );
  fs.writeFileSync(outDir + 'assetlinks.json', JSON.stringify(assetlinks, null, 2));

  success('File generati in ' + outDir + ' — upload manuale su server:/var/www/html/app.geohub.webmapp.it/.well-known/');
}

/**
 * Genera i file .well-known aggregando tutte le istanze in deep-links.json.
 * Da eseguire manualmente quando il registro cambia, poi upload manuale via scp.
 */
gulp.task('generateWellKnown', function (done) {
  try {
    generateWellKnown();
  } catch (err) {
    abort(err.message || err);
  }
  done();
});

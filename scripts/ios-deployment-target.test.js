// Test delle funzioni che impostano il deployment target iOS del progetto generato (oc:9073).
// Esecuzione dalla root: `npm run test:gulp` oppure `node --test scripts/*.test.js`.
const test = require('node:test');
const assert = require('node:assert/strict');
const {setPodfilePlatform, setPbxprojDeploymentTarget} = require('./ios-deployment-target');

// Righe del Podfile e del project.pbxproj generati da `npx cap add ios --packagemanager CocoaPods`.
const PODFILE = `require_relative '../../node_modules/@capacitor/ios/scripts/pods_helpers'

platform :ios, '15.0'
use_frameworks!
`;

const PBXPROJ = `				INFOPLIST_FILE = App/Info.plist;
				IPHONEOS_DEPLOYMENT_TARGET = 15.0;
				LD_RUNPATH_SEARCH_PATHS = "$(inherited) @executable_path/Frameworks";
--
				IPHONEOS_DEPLOYMENT_TARGET = 15.0;
				MTL_ENABLE_DEBUG_INFO = NO;
`;

test('Podfile: imposta la piattaforma', () => {
  const result = setPodfilePlatform(PODFILE, '16.4');
  assert.match(result, /^platform :ios, '16\.4'$/m);
  assert.doesNotMatch(result, /'15\.0'/);
});

test('Podfile: idempotente', () => {
  const once = setPodfilePlatform(PODFILE, '16.4');
  assert.equal(setPodfilePlatform(once, '16.4'), once);
});

test('Podfile: errore se manca la riga platform', () => {
  assert.throws(() => setPodfilePlatform('use_frameworks!\n', '16.4'), /platform :ios/);
});

test('pbxproj: imposta tutte le occorrenze', () => {
  const result = setPbxprojDeploymentTarget(PBXPROJ, '16.4');
  assert.equal(result.match(/IPHONEOS_DEPLOYMENT_TARGET = 16\.4;/g).length, 2);
  assert.doesNotMatch(result, /IPHONEOS_DEPLOYMENT_TARGET = 15\.0;/);
});

test('pbxproj: errore se manca il deployment target', () => {
  assert.throws(() => setPbxprojDeploymentTarget('MTL_ENABLE_DEBUG_INFO = NO;\n', '16.4'), /IPHONEOS_DEPLOYMENT_TARGET/);
});

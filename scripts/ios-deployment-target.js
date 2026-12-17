// Deployment target iOS del progetto generato da `npx cap add ios` (oc:9073).
// Il template di Capacitor 8 nasce con iOS 15.0; Ionic 9 supporta iOS 16+ e Swiper 14 iOS 16.4+,
// quindi il gulpfile alza il minimo nel Podfile e nel progetto Xcode.

/**
 * Imposta la versione di `platform :ios` nel Podfile.
 *
 * @param {string} podfile contenuto del Podfile
 * @param {string} version versione minima di iOS, per esempio '16.4'
 * @returns {string} il Podfile aggiornato
 */
function setPodfilePlatform(podfile, version) {
  const platformLine = /^platform :ios, '[^']*'$/m;
  if (!platformLine.test(podfile)) {
    throw new Error("Riga `platform :ios` non trovata nel Podfile");
  }
  return podfile.replace(platformLine, `platform :ios, '${version}'`);
}

/**
 * Imposta `IPHONEOS_DEPLOYMENT_TARGET` in tutte le configurazioni del project.pbxproj.
 *
 * @param {string} pbxproj contenuto del project.pbxproj
 * @param {string} version versione minima di iOS, per esempio '16.4'
 * @returns {string} il project.pbxproj aggiornato
 */
function setPbxprojDeploymentTarget(pbxproj, version) {
  const targetSetting = /IPHONEOS_DEPLOYMENT_TARGET = [0-9.]+;/g;
  if (!targetSetting.test(pbxproj)) {
    throw new Error('IPHONEOS_DEPLOYMENT_TARGET non trovato nel project.pbxproj');
  }
  return pbxproj.replace(targetSetting, `IPHONEOS_DEPLOYMENT_TARGET = ${version};`);
}

module.exports = {setPodfilePlatform, setPbxprojDeploymentTarget};

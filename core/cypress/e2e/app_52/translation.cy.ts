import {clearTestState, confURL, goProfile, mapReadyTimeout} from "cypress/utils/test-utils";

describe('Change lenguage from english to italian', () => {
  before(() => {
    clearTestState();
    cy.intercept('GET', confURL, req => {
      req.reply(res => {
        const newRes = {
          ...res.body,
          LANGUAGES: {
            ...res.body.LANGUAGES,
            default: 'it',
            available: ['en', 'it']
          },
          AUTH: {
            ...res.body.AUTH,
            enable: true,
            webappEnable: true,
          },
        };
        res.send(newRes);
      });
    }).as('getConf');
    // Dispositivo in italiano: con `available: ['en', 'it']` la lingua del dispositivo vince sul
    // default della conf, e il support la fissa in inglese per tutti gli altri spec (oc:9073).
    cy.visit('/', {
      onBeforeLoad(win) {
        Object.defineProperty(win.navigator, 'language', {value: 'it-IT', configurable: true});
        Object.defineProperty(win.navigator, 'languages', {value: ['it-IT', 'it'], configurable: true});
      },
    });
    cy.wait('@getConf');
    // Aspetta che Angular applichi la lingua 'it' alla UI prima di iniziare i test
    goProfile();
    cy.get('.wm-profile-logged-out-login-button', {timeout: mapReadyTimeout}).should('contain', 'Accedi');
  });

  it('should change the lenguage', () => {
    // la lingua italiana è già verificata nel before() — siamo già sul profilo
    cy.get('.webmapp-profile-header-toolbar-button').should('be.visible').click();
    cy.get('wm-lang-selector').should('be.visible').click();
    cy.get('ion-alert .alert-radio-button').eq(0).click();
    cy.get('ion-alert .alert-button-group button').eq(1).click();
    cy.get('wm-settings ion-header ion-fab-button').should('be.visible').click();
    // cambiata la lingua,verifico che il testo "Accedi" sia diventato "Login"
    cy.get('.wm-profile-logged-out-login-button').should('be.visible').should('contain', 'Login');
  });
});
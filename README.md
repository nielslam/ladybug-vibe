# Ladybug Vibe

> **Dit is een vibe-coded proof of concept.** Het restylet de frontend van de Ladybug-debugger op de
> WeAreFrank / Frank!Framework UI-library om de mogelijkheden te verkennen. Het is **niet officieel** en
> **niet bedoeld voor productie**. De code is grotendeels geschreven door AI-agents (Claude Code).

Gebaseerd op [wearefrank/ladybug-frontend](https://github.com/wearefrank/ladybug-frontend) (Apache-2.0), met de
frontend zoals die in **Frank!Framework 10.3.0** zit. De standalone repo heeft geen tags meer na `v0.0.59` (2024);
de frontend is in februari 2026 opgenomen in de monorepo [wearefrank/ladybug](https://github.com/wearefrank/ladybug).
FF 10.3.0 bundelt Ladybug `4.1-20261005.165608` (= `wearefrank/ladybug@9dff7b7`); die map `ladybug-frontend` is hier
als commit bovenop de historie van `ladybug-frontend` gezet. Zie `NOTICE` en `LICENSE`.

Zusterproject: [Frank!Console Vibe](https://github.com/nielslam/frank-console-vibe).

## Wat is er veranderd

- **Angular 20 → 22** (stapsgewijs met `ng update`), TypeScript 6, npm in plaats van pnpm.
- **WeAreFrank UI-library** (`@frankframework/ui-angular` + `ui-styles`, gevendord in `vendor/frankframework-ui/`):
  Bootstrap, ng-bootstrap, Angular Material-componenten en Font Awesome zijn weg. Knoppen, werkbalken, tabs
  (`ff-document-tabs`), tabellen (`ff-table`), modals (`ff-modal`), toasts (`ff-toaster`), formuliervelden, selects,
  vinkjes, menu's, tags en spinner komen uit de library; alle kleuren staan op `--ff-*`-tokens.
- **Licht/donker en dichtheid** via `data-theme`/`data-density` (knoppen rechtsboven, onthouden in localStorage);
  Monaco volgt het thema.
- **Header** met het vierkante Frank!-logo.
- Alle functies van Ladybug blijven: Debug-tab met rapportlijst, filters, instellingen, rapportboom en
  checkpointviewer, Test-tab, Compare, upload/download, rerun, kopiëren naar de Test-tab.
- angular-split en ng-simple-file-tree blijven, op tokens gestyled. Wat custom bleef en waarom: zie
  [docs/knelpunten.md](docs/knelpunten.md).

## Lokaal draaien tegen een Frank

Nodig: Node 24 (bv. via `npx -y -p node@24.21.0 -- …`) en een Frank!Framework 10.3.0 met Ladybug op
`http://127.0.0.1:18084` (gebruiker `admin`/`admin`), bv. de `compose.yml` van Frank!Console Vibe.

```sh
npm install
npm start            # ng serve op http://127.0.0.1:4310
```

De dev server proxyt `/api` naar `http://127.0.0.1:18084/iaf/ladybug/api` met basic auth
(`src/proxy.frank.conf.json`; pas doel of inlog daar aan). De oorspronkelijke upstream-proxy blijft bruikbaar met
`npm run startUpstream` (`src/proxy.conf.json`).

Rapporten maken kan door adapters aan te roepen, bv. via *Test a Pipeline* in de Frank!Console of:

```sh
curl -u admin:admin -X POST http://127.0.0.1:18084/iaf/api/test-pipeline \
  -F "configuration=TestingDemo;type=text/plain" -F "adapter=GreetingEcho;type=text/plain" \
  -F "message=@bericht.xml;type=text/plain;filename=message"
```

## Bouwen en testen

```sh
npm run build          # productiebuild in dist/ladybug
npm run test-headless  # unit tests (Karma, ChromeHeadless): 105 groen
npm run test:browser   # Playwright-rooktests tegen de echte backend (start of hergebruikt de dev server)
```

De rooktests (`test/browser/smoke.spec.ts`) controleren: rapportlijst, rapport openen met boom en checkpoint,
twee rapporten vergelijken, rerun, Test-tab en het wisselen van thema. De Cypress-tests van upstream (`cypress/`)
zijn niet bijgewerkt.

## Bekende beperkingen

- Proof of concept: niet getest in de Frank!Framework-build (webjar) en niet met alle backends of rechten.
- Cypress-suite van upstream loopt niet meer (native selects en Material-autocomplete zijn vervangen).
- De UI-library komt uit een eigen branch (zwarte actiekleur), niet van npm.
- Alle knelpunten en bewuste afwijkingen: [docs/knelpunten.md](docs/knelpunten.md).

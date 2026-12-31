# Knelpunten: Ladybug op de WeAreFrank UI-library

Wat we tegenkwamen bij het omzetten van de Ladybug-frontend naar `@frankframework/ui-angular` en
`@frankframework/ui-styles` (0.1.0-next.3, nielslam/ui@bda7b96, zie `vendor/frankframework-ui/`), en wat
bewust van ons bleef. Aanpak en lagen zijn gelijk aan Frank!Console Vibe (`docs/frankframework-ui.md` daar).

## Algemeen (shell, stijlen, upgrade)

1. **Geen Ladybug-logo**: `ff-app-logo` kent alleen `frank`, `framework` en `gateway`. We tonen het vierkante
   Frank!-logo met de tekst "Ladybug" ernaast.
2. **Iconen**: de library levert een twintigtal Lucide-iconen als componenten; Ladybug gebruikt er veel meer
   (checkpointtypes, boom, werkbalken). We houden het icoonfont van bootstrap-icons (`bi bi-*`, géén Bootstrap-CSS)
   en zijn van Font Awesome af.
3. **`ff-document-tabs` heeft alleen `closable` voor alle tabs**: Debug en Test mogen niet dicht. We verbergen het
   kruisje van de eerste twee tabs met CSS en negeren `tabClose` voor die tabs. Wens: `closable` per tab.
4. **Tabs met de router**: `ff-document-tabs` weet niets van routes; we zetten `selected` zelf uit de URL en navigeren
   bij `selectedChange`. De router-outlet staat in het tabpaneel.
5. **Lagen**: onze globale hulpklassen (`.lb-status-*`) staan in `@layer app` en verliezen van de celstijl van
   `ff-cell` (`utilities`). Statuskleuren in tabellen staan daarom in (ongelaagde) component-CSS.
6. **`class` is een input** op library-componenten (`hostClass`): statische `class` plus `[class]` op hetzelfde
   element botst; één `[class]`-expressie per element.
7. **Monaco** heeft één globaal thema: een `MutationObserver` op `data-theme` zet `vs`/`vs-dark`. Twee editors gaven
   zelf `theme: 'vs-light'` mee; dat is weg.
8. **ng-simple-file-tree** (rapport-, map- en vergelijkboom) heeft vaste kleuren (#fdc300, lightgrey) en vraagt
   Angular ^20 als peer: peer-override in `package.json` en kleuren via `::ng-deep` op tokens (nu nog per component).
9. **Angular 22-upgrade**: TypeScript 6 keurt `baseUrl` af (`src/...`-imports via `paths`); de zoneless TestBed liet
   6 specs van de rapportlijst falen (NG0100) tot `markForCheck()` na `setTableData()`.
10. **Cypress-tests van upstream** (`cypress/`) zijn niet aangepast en leunen deels op native selects, Material-
   autocomplete en Bootstrap-klassen; in plaats daarvan staan er Playwright-rooktests in `test/browser/`.

## Debug-tab (lijst, werkbalk, filters, instellingen, boom)


### Knelpunten
1. **Sorteren in ff-table** – mat-table/matSort weg; `th[ff-header-cell]` heeft alleen `[(sort)]` (none→ascending→descending), geen datasource. Wat we deden: eigen sorteerstatus (`sortColumn`/`sortDirection`) en `getSortedRows()` in DebugTableGridComponent; numeriek voor `numericMetadataNames`, anders alfabetisch, stabiel; lege waarden eerst.
2. **Specs grid: ExpressionChangedAfterItHasBeenChecked** – zoneless TestBed + `setTableData()` direct aangeroepen: de view werd niet als dirty gemarkeerd, waardoor checkNoChanges een andere `@if`-tak zag. Wat we deden: `markForCheck()` in `setTableData()` en bij sorteren (ook in productie terecht). Spec zoekt nu `th[data-cy-debug="metadataLabel"] button` i.p.v. `.mat-sort-header-arrow` en doet `detectChanges()` na een klik; verder ongewijzigd (numeriek/alfabetisch, statuskleur, check/uncheck). 7/7 groen.
3. **Statuskleur vs. lagen** – `.lb-status-*` staan in `@layer app` en verliezen van de celstijl van de library (`@layer components`). Wat we deden: klassen `statusSuccess/statusError/statusNull` behouden in de (ongelaagde) component-CSS, op `--lb-status-*`-tokens.
4. **`[class]` op ff-componenten** – `class` is bij ff-row/ff-cell een input (`hostClass`); statische `class` + `[class]` tegelijk botst. Wat we deden: één `[class]`-expressie per element.
5. **Download-dropdown met vinkje** – ngbDropdown met losse checkbox → `ff-menu-trigger` + `ff-menu`; het vinkje "omit empty reports" is nu een `ff-menu-group selectionMode="multiple"` met één item (menuitemcheckbox, menu blijft open). Toont nu ook de opgeslagen waarde (vroeger stond het vinkje na herladen altijd uit). `data-cy-debug="forMultipleOmitIfXmlEmpty"` zit op het menu-item, dus Cypress `.check()` werkt daar niet meer → `.click()`.
6. **Filter-autocomplete** – mat-autocomplete → `input[ff-input]` + native `<datalist>`. ff-combobox kan niet: die staat alleen keuzes uit de lijst toe, filters zijn vrije tekst. Gevolg: `[data-cy-debug="matAutocompleteOption"]` staat op `<option>` in de datalist; Cypress kan die niet zichtbaar/klikbaar vinden (filterTable.cy.ts r.65/81 aanpassen naar `.type()`).
7. **Settings-modal** – NgbModal → twee `ff-modal`s met booleans (`settingsOpen`, `unsavedOpen`); publieke `open()` gelijk gebleven. Escape/kruisje/backdrop lopen via `closeSettingsModal()`, dus de "unsaved changes"-vraag blijft werken; Escape op die vraag brengt je terug naar de instellingen. Tabs: `ff-tabs`. Selects → `ff-select` (string-waarden, omgezet naar boolean/number in het component). Cypress `.select('Disabled')` en `option:selected` (basic.cy.ts, commands.ts r.586) werken niet meer met ff-select.
8. **Werkbalk** – geen `ff-toolbar`: er staan invoervelden en een select tussen de knoppen; pijltjesnavigatie van een toolbar zou die hinderen. Gewone groepen met scheidingslijn, wrapt op smal scherm.
9. **Smalle schermen** – lijst staat in een eigen scrollcontainer (`overflow:auto`, `width:max-content` tabel, sticky kop), dus horizontaal scrollbaar op 390 px; hoogte blijft versleepbaar (`resize: vertical`).

### Bewust custom gebleven
- **Rij-checkboxen in de lijst**: native `<input type="checkbox">` met `accent-color` op token, geen ff-checkbox: grootte schaalt mee met "Spacing for report table", en specs/Cypress lezen `.checked` op `[data-cy-debug=selectOne/selectAll]`.
- **Filterlade**: eigen vast paneel op tokens i.p.v. `ff-drawer`: die is modaal (backdrop, focus vast) terwijl je hier filtert en de lijst tegelijk ziet.
- **Actieve filters**: knop in tag-vorm (eigen CSS op info-tokens); `ff-tag` is geen knop en de chip opent de filterlade.
- **Rapportboom**: ng-simple-file-tree blijft; via `::ng-deep` op tokens (hover, selectie = `--lb-highlight-*`, lijnen). Knoppen → `ff-icon-button`, zoekveld → `input[ff-input]` met vergrootglas.
- **Geopende rij**: markering met gele linkerrand (`--ff-color-accent-brand`) + boven/onderlijn, i.p.v. `filter: brightness`.

## Rapport (checkpointviewer, knoppen, modals, metadata, kopiëren)


### Knelpunten

1. **Copy-tooltip**: `ff-tooltip` is een hover/focus-hint en kan niet na een klik "Copied" tonen. Wat we deden: eigen
   kleine bubbel in de directive (fixed in `<body>`, `role="status"`, 2 s zichtbaar), inline gestyled op `--ff-*`-tokens
   omdat hij buiten elke component-stylesheet staat. API gelijk: selector `[appCopyTooltip]`, input, `showTooltip()`.
   MatTooltip is eruit; spec herschreven (geen MatTooltip-spy meer, wel `isShown` + DOM-check met fakeAsync).
2. **OverwriteTransformation-modal**: werd met `MatDialog.open()` + `afterClosed()` geopend. ff-modal staat in de
   template, dus nu `<app-overwrite-transformation-modal (closed)="...">` in report-value, met `open()` en output
   `closed: boolean`. `onConfirm()`/`onNoConfirm()` bleven publiek.
3. **Difference-modal**: `keyboard:false, backdrop:'static'` van Ngb → `[dismissable]="false"`. Escape/sluitknop van
   ff-modal kunnen niet worden uitgezet; tijdens "Working..." negeren we het sluiten in `openChange`. Randgeval: het
   interne model van ff-modal kan dan dicht staan terwijl wij `isOpen=true` houden (in de praktijk sluit de ouder hem
   direct na opslaan via `closeModal()`). Kleur van diff-chunks was `#ff7f7f`/`#7cfc00` als inline background;
   nu klassen `.removed`/`.added` op status-tokens (methode heet nu `getChunkClass`, alleen in eigen template gebruikt).
4. **Stub-strategy-selects**: `ngModel` + native select → `ff-select` met string-opties. `StubStrategy.report` wordt
   runtime gevuld; opties worden in een getter gecachet zodat ff-select niet elke CD een nieuwe array krijgt.
   Cypress die `.select()` op `[data-cy-*-stub-strategy]` deed, moet nu de trigger klikken + optie kiezen.
5. **View-dropdown**: native select → `ff-select` (waarde = index als string). Breedte via `min-width` in `ch`.
   Cypress-`.select()` op `[data-cy-change-view-dropdown]` werkt niet meer (zelfde als 4).
6. **Checkboxen** metadata/messagecontext → `ff-checkbox` (de dubbele `id="metadata"` is weg). data-cy staat op
   `ff-checkbox`; een Cypress-`.click()` op dat element klikt het label en werkt.
7. **Download-dropdown** (ngbDropdown) → `ff-icon-button` + `ff-menu-trigger` + `ff-menu`/`ff-menu-item (triggered)`.
8. **Variabelen**: `.is-invalid` (rode rand) → `[aria-invalid]` op `input[ff-input]` (stijl uit de library) plus een
   `role="alert"`-regel "Variable names must be unique" (nieuwe tekst; mag weg als dat ongewenst is). De verwijderknop
   had de `(click)` op het `<i>`-icoon; staat nu op de knop zelf (toetsenbord werkt).
9. **Alert-labels** (`btn btn-static`) → `ff-tag tone="neutral"`; "Read only" `tone="warning"`. Tags kregen
   `height:auto; white-space:normal` omdat lange teksten (encoding-uitleg) anders worden afgekapt.
11. **Monaco donker**: report-value en checkpoint-value gaven `theme: 'vs-light'` mee in hun options, waardoor de editor licht bleef in donker. Verwijderd; nu volgt hij ThemeService.
10. **Rerun-resultaat**: was `form-control` met inline `color: green/red` → `ff-tag tone="success|error"` met `role="status"`.

### Bewust custom gebleven

- **Metadata-/messagecontext-tabellen**: horizontale strook kolommen (sleutel boven, waarde onder) op tokens, niet
  `dl[ff-key-value-list]`: 6-9 rijen verticaal zou de editor ver naar beneden duwen. Vier identieke CSS-kopieën
  (gedeeld + report + checkpoint; messagecontext gebruikt de gedeelde).
- **Knoppenbalk**: geen `div[ff-toolbar]`: er staan selects en checkboxen in, waarvoor pijltjestoetsen van de toolbar
  conflicteren. Sectietitels "Checkpoint"/"Report" bleven (klein, uppercase, muted); `|`-teken werd een 1px-lijn.
- **Copy-bubbel**: zie 1.
- **Monaco**: alleen host-styling; focus-rand (`#1ab394` op `.form-control`) → `outline` op `--ff-color-focus-ring`.

## Test-tab en Compare


### Test-tab (test.component)
1. **Sectietitels boven knopgroepen** (General/All/Selected/One): de library heeft geen gelabelde knopgroep. We hielden de kleine titel (nu uppercase op tokens) per `section` met `aria-labelledby`, binnen één `div[ff-toolbar]` met `ff-toolbar-separator` ertussen.
2. **Verborgen file-input voor upload**: `ff-file-drop-area` is te groot voor een werkbalkknop. De knop is nu `ff-icon-button` die de verborgen native `<input type=file>` aanklikt. Die input staat nu naast de knop en niet erin, want een input in een button is ongeldige HTML. `data-cy-test="uploadFile"` blijft.
3. **Run selected**: was een knop met alleen een icoon. Het is nu een primary-knop met icoon + "Run", want het is de hoofdactie. De title blijft gelijk.
4. **Move/Copy**: `input-group`/`form-control` vervangen door `input[ff-input]` met eigen flex-CSS. Het label staat ernaast en niet in `ff-form-field`, zodat het compact blijft. De Copy-knop heeft nu ook tekst, omdat een submitknop met alleen een icoon geen naam had.
5. **Bootstrap-grid (row/col-3)**: vervangen door eigen CSS-grid. Onder 720px komt de mappenboom boven de tabel (max. 30vh).

### Test-tabel (test-table)
6. **Mat-table → `table[ff-table] dense`** met `@for`. De dynamische kolommen (`displayedColumns`) zijn nu `@if (showStorageIds)`. De property `displayedColumns` bestaat nog wel, maar de template gebruikt hem niet meer.
7. **Vinkjes bewust native `<input type=checkbox>`** (op tokens via `accent-color`) en geen `ff-checkbox`. De Cypress-tests doen `.check()`/`.uncheck()` op `[data-cy-test="selectOne"/"toggleSelectAll"]`, en dat werkt alleen op een native checkbox-element. Op de host van `ff-checkbox` zou dat breken. Wens aan de library: data-attributen doorgeven aan de interne input.
8. **Run-resultaat**: was `style.color` green/red. Nu `lb-status-success`/`lb-status-error`, en dat werkt ook in donker.
9. **Pad-markering**: was een span met hardgecodeerd geel. Nu een echte `<button>` (toetsenbord) op `--lb-highlight-*`.
10. Getypte `@for` gaf een TS-fout op `convertToKeyValueFormat(report.variables)` (type Record). Opgelost met `$any(...)` in de template.

### Clone-modal
11. NgbModal → `ff-modal [(open)]`. De publieke `open(report)` blijft gelijk. Er is nu ook een Cancel-knop. De submitknop staat in de footer en hoort via `form="cloneReportForm"` bij het formulier. De naam van het rapport staat als subtitle.

### Mappenboom (test-folder-tree)
12. ng-simple-file-tree blijft. Zijn eigen CSS heeft hardgecodeerde kleuren: geel #fdc300 voor selectie en hover, lightgrey voor de lijnen. In test-folder-tree en compare-tree zetten we die met `:host ::ng-deep` op tokens: `--lb-highlight-*`, `--ff-color-bg-hover` en de border-tokens. Dat blok staat nu in beide componenten; centraal in styles.css zou beter zijn, ook voor de rapportboom in debug.

### Compare
13. Native `select` met ngModel → `ff-select`. De opties worden in de TS gebouwd met dezelfde titlecase/strReplace-logica, en (valueChange) controleert of de waarde een geldige NodeLinkStrategy is.
14. angular-split werd in compare niet gebruikt (de bomen zijn `resize: vertical`). Dat hebben we zo gehouden. De twee bomen staan nu in een 2-kolommen-grid met een scheidingslijn op tokens. `w-50`/`row`/`d-flex` zijn weg.
15. De hardgecodeerde `background: white` en `#dee2e6` zijn vervangen door tokens. De `theme: 'vs'` in diffOptions wordt overschreven door MonacoDiffEditor (ThemeService).

### Bewust custom gebleven
- Native checkboxes in de testtabel (punt 7).
- Verborgen native file-input (punt 2).
- Sectietitels in de werkbalk (punt 1).

### Gezien, niet veroorzaakt (bestaand gedrag)
- Compare met methode "Path" of "None": als je links klikt en rechts niets wordt geselecteerd, gooit `syncLeftAndRight` een TypeError (`getSelected()` is undefined), plus NG0100 in NgSimpleFileTree. De logica is ongewijzigd. Met "Checkpoint number" werkt het wel.


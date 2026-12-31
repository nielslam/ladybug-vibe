# Ladybug: doel, gebruikers en gebruiksvriendelijkheid

Waarvoor dient Ladybug, wie gebruikt het, wat zijn hun taken, en waar liepen we tegenaan toen we die taken in deze
frontend uitvoerden (tegen Frank!Framework 10.3.0). De bron is vooral de Frank!Manual. Die is gemarkeerd als
verouderd ("All up-to-date documentation can now be found at https://docs.frankframework.org/"), maar beschrijft de
werkwijze van Ladybug nog steeds goed.

## 1. Doel

- "Ladybug is the debugger of the Frank!Framework. Unlike debuggers of programming languages, you use it to
  investigate the execution of an adapter **after it has run**." De boom laat zien hoe het bericht is verwerkt; een
  knoop openen geeft de details.
  ([operator/ladybug](https://frank-manual.readthedocs.io/en/latest/operator/ladybug.html))
- Ladybug is ook **testtool**: "one of the two test tools offered by the Frank!Framework" (de andere is Larva).
  ([testing/ladybug/introduction](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/introduction/introduction.html))
  Een rapport kun je bewaren ("capture") en later opnieuw draaien als regressietest.
- Upstream: Ladybug "adds message based debugging and message based unit testing, system testing and regression
  testing to your Java application … optionally stub certain checkpoints for regression testing."
  ([wearefrank/ladybug](https://github.com/wearefrank/ladybug))

## 2. Gebruikers

| Wie | Waarvoor | Bron |
|---|---|---|
| **Beheerder/operator** | Uitzoeken waarom een bericht in acceptatie of productie misging: rapport zoeken, foutstatus, boom lezen | [operator/ladybug](https://frank-manual.readthedocs.io/en/latest/operator/ladybug.html) |
| **Frank-ontwikkelaar** | Flow debuggen: per pipe en sender de input, output en sessiesleutels bekijken | [useWebInterface](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/useWebInterface/windows.html) |
| **Tester** | Rapporten als regressietest bewaren, draaien, verschillen beoordelen, stubben en verschillen negeren | [testing](https://frank-manual.readthedocs.io/en/latest/testing/testing.html): "Ladybug is intended for the acceptance environment or the production environment. If you run an adapter, a report appears in Ladybug. You can capture this report to be executed later." |

## 3. Kerntaken

1. **Het rapport van een (mislukt) bericht vinden.** Debug-tab, "Refresh"; de tabel staat op eindtijd, nieuwste eerst.
   Je zoekt op naam (adapter) of correlation id. De kolom Status toont "Error" bij een mislukte run. Let op: "A red
   cross means that a Java exception occurred … You will not detect all errors when you only search for a red cross."
   ([operator/ladybug](https://frank-manual.readthedocs.io/en/latest/operator/ladybug.html))
2. **Checkpoints bekijken.** Links staat de boom (pipeline-input, sessiesleutels, pipes, senders, parameters,
   resultaat), rechts de waarde van de gekozen knoop met metadata en de checkpoint-uid (bv. `2#32`).
   ([reference](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/reference/reference.html))
3. **Twee rapporten vergelijken.** Compare-tab: links verwacht, rechts actueel, verschillen in rood.
   ([ignore/global](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/ignore/global.html))
4. **Een rapport als test bewaren.** Rapport openen, op de bovenste knoop een stub-strategie kiezen, "Copy" (naar de
   Test-tab).
   ([capture](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/capture/capture.html))
5. **Regressietests draaien en verschillen lezen.** Test-tab: selecteren, "Run". Groen betekent gelijk, rood
   betekent verschil. Daarna kun je "Compare" (het verschil bekijken) of "Replace" (actueel wordt verwacht).
   ([edit](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/edit/edit.html))
6. **Stubben.** "The stub strategy determines whether calls to external systems are stubbed or not." Bij *Always*
   doet het framework de aanroep niet en gebruikt het het bewaarde resultaat; bij *Never* gaat de echte aanroep
   eruit. Op rapportniveau zijn er strategieën als "Stub all senders" (de database wordt dan niet echt
   aangesproken). Per checkpoint kun je dat overschrijven ("Use report level stub strategy" / "Always" / "Never").
   ([edit](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/edit/edit.html),
   [reference](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/reference/reference.html))
7. **Verschillen negeren.** Met een globale XSLT ("Transformation" in de instellingen; die wordt niet met de tests
   meegesaved) of een XSLT per test.
   ([ignore/global](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/ignore/global.html),
   [ignore/testSpecific](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/ignore/testSpecific.html))
8. **Variabelen, klonen, ordenen.** Variabelen (`${naam}`) en waarden uit andere rapporten
   (`${checkpoint(2#32).xpath(/uuid)}`), klonen per CSV-waarde, mappen en hernoemen.
   ([variables](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/variables/variables.html),
   [organize](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/organize/organize.html))
9. **Rerun, download/upload, Larva.** "Rerun" draait het originele bericht opnieuw en meldt of het resultaat gelijk
   is. Download en upload gaan als zip
   ([downloadUpload](https://frank-manual.readthedocs.io/en/latest/testing/ladybug/downloadUpload/downloadUpload.html)).
   "Convert to Larva" zet een rapport om naar Larva-scenario's; de manual beschrijft dat niet, wel dat Ladybug en
   Larva standaard dezelfde map `tests` gebruiken.

**Views (White box/Gray box).** De manual noemt ze niet; de README zegt alleen dat de Frank!Framework "adds a Gray box
view". Uit de configuratie en het gedrag van FF 10.3: *White box* toont alle checkpoints, *Gray box* laat de interne
pipes weg en houdt in- en uitgaande berichten en senders over. De rapportlijst is bij beide gelijk. Dit is onze
interpretatie, geen tekst uit de manual.

## 4. UX-audit (FF 10.3.0, 1440 px, licht en donker)

We liepen de taken hierboven door in de draaiende app, met verse rapporten van `MessagesDemo/OrderProcessor`.
Schermafbeeldingen voor en na staan in de scratchpad van de sessie (`ladybug-ux/before-*.png`, `after-*.png`).

| # | Taak | Knelpunt | Ernst |
|---|---|---|---|
| A1 | 1 | **Hele rijen fel groen** (licht én donker). Fouten springen er niet uit, want alles is gekleurd; in donker is het neon. | hoog |
| A2 | 1 | **Correlation ids** van ~70 tekens (`Ladybug_backend-4.1-…:-7fe1`) bepalen de tabelbreedte; Status en Checkpoints schuiven bijna uit beeld. | hoog |
| A3 | 1 | **Geen snel zoekveld.** Zoeken op naam/correlation id kan alleen via het trechtericoon (filterlade), en dat icoon is niet als "filter" herkenbaar. | hoog |
| A4 | 1 | **Werkbalk met kale iconen** (refresh, tandwiel, trechter, download, upload) zonder tekst; "10 /57" zonder uitleg; "White box" zonder uitleg. | midden |
| A5 | 1 | Eindtijd alleen absoluut; "hoe lang geleden" moet je zelf uitrekenen. | laag |
| A6 | 1 | **Lege tabel** (na filter of zonder rapporten) toont niets: geen uitleg dat je een adapter moet draaien of filters moet wissen. Zonder geopend rapport is de onderste helft leeg en grijs. | midden |
| A7 | 2 | Checkpointviewer: geen **pad/broodkruimel**, dus je ziet niet bij welke pipe/sender de waarde hoort. Knoppen "metadata"/"messagecontext" zijn kleine vinkjes. | midden |
| A8 | 4 | **"Als test bewaren"** is een kaal kopieericoon zonder tekst ("Copy report to test tab" alleen als tooltip). Dat is de belangrijkste stap voor testers. | hoog |
| A9 | 6 | Stub-strategie-selects zonder uitleg; "Stub all senders" en "Use report level stub strategy" zijn niet zelfverklarend. | midden |
| A10 | 5 | Test-tab: **geen samenvatting** na een run (hoeveel geslaagd/mislukt); de uitslag staat per rij als lange tekst. De kolomkop "(Re)run/open" is cryptisch. Leeg filter = lege tabel zonder uitleg. | hoog |
| A11 | 3 | Vergelijken kan alleen door precies twee vinkjes te zetten; de knop "Compare" verschijnt pas dan en is dus niet vindbaar. | midden |
| A12 | alle | **Geen sneltoetsen** om door de lijst te lopen (j/k), te openen (Enter) of te zoeken (/). | laag |
| A13 | alle | Toast "Data loaded!" bij elke refresh: ruis. | laag |

## 5. Wat we (op branch `gebruiksvriendelijker`) aanpakken

Op volgorde van waarde per taak:

1. **Rustige status** (A1): geen gekleurde rijen meer, maar een statustag (`ff-tag`, success/error/neutral) in de
   Status-kolom en een rode linkerrand bij fouten. Hover en selectie op tokens.
2. **Leesbare tabel** (A2, A5): lange waarden worden in het midden ingekort (begin…eind) met de volledige waarde als
   tooltip; eindtijd met een relatieve tijd ernaast ("5 min ago") en de absolute tijd als tooltip.
3. **Snelzoeken** (A3): zoekveld boven de tabel dat in de geladen rijen zoekt op alle kolommen (naam, correlation
   id, status …), met `/` als sneltoets. De backendfilters in de lade blijven.
4. **Werkbalk met tekst** (A4, A11): Refresh, Filters, Settings met label; tooltip bij het aantal ("Show at most N of
   M reports"), uitleg bij de view; "Compare" staat er altijd, uitgeschakeld met de hint "select two reports".
5. **Lege staten** (A6, A10): uitleg in de lege tabel en in het lege rapportpaneel ("Select a report …").
6. **Rapport** (A7, A8, A9): pad van de gekozen checkpoint als broodkruimel; "Save as test" als knop met tekst;
   een (i)-uitleg bij de stub-strategieën, met tekst uit de manual.
7. **Test-tab** (A10): samenvatting "N passed · M failed · K not run" met tags; kolomkop "Actions"; lege staat.
8. **Sneltoetsen** (A12): `j`/`k` naar de volgende/vorige rij, `Enter` opent, `/` zoekt, `?` toont een overzicht.

Bewust niet gedaan: de filterlade en instellingen inhoudelijk wijzigen, de Compare-tab herzien, de backend
aanraken, A13 (de toast komt uit gedeelde code en wordt ook door Cypress gebruikt) en standaardkolommen verbergen
(die komen per view van de backend).

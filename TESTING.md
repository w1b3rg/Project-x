# Testprotokoll

Kör npm ci, npm run lint, npm test, npm run build och npm run e2e i den ordningen. Testerna genererar egna filer i /tmp. Chromium används från /usr/bin/chromium lokalt. CI använder npx playwright install --with-deps chromium. LIVE kan sättas till en publicerad HTTPS-adress med avslutande snedstreck.

## Lokalt produktionsbygge

### Version 1.3.0

- Lint, TypeScript och produktionsbygge godkända. Vitest 19 av 19, Playwright 21 av 21 i Chromium.
- Tid och kostnad testades i Chromium, Microsoft Edge, Firefox och Playwright WebKit vid 1440 och 390 px, med offline och omladdning vid 390 px. Testerna täcker valfri timkostnad, negativ inmatning, ofullständigt prisunderlag, uppskattning från arbetsdagar, tillägg med svenska decimaler, rättning, ångra/gör om, sökning, export och återöppning. Efter korrigeringen för kopiering kontrolleras även att dubblering av uppskattningen från 4 000 till 8 000 kr behåller utfallet 4 500 kr.
- Äldre format 1 och 2 testas i Vitest. En tidigare exporterad format 2-fil öppnades i Chromium. En oberoende läsning av format 3 i openpyxl verifierade priserna 600,50, 399,50, tomt och 0 samt aktivitetsbeloppen 4 000,00 och 4 500,00 kr respektive 900,75 och 150,13 kr.
- Visuell granskning i ljust och mörkt tema. Inget horisontellt överflöde i kostnadsfliken på 320, 390, 768, 1024 och 1366 px i provprojektet med två faser. Mobilstorlekar är emulerade. Microsoft Excel och Safari på fysisk enhet har inte testats.

### Version 1.2.2

- De fem arbetsflödena på 390, 768, 1024, 1440 och 1920 px kontrollerar appversionen på startsidan, i ett öppet projekt med egen version R3 och under Hjälp. Vid 390 px körs projektdelen offline.
- 15 godkända enhetstester i Vitest och åtta godkända Playwright-fall i Chromium för arbetsflödet och videoguiden. Sidhuvudet granskades i ljust och mörkt tema. På skärmar upp till 364 px döljs versionsnumret i arbetsytans sidhuvud för att ge plats åt verktygen. Det är fortfarande synligt på startsidan och i Hjälp.

### Version 0.2.2

- 15 enhetstester och 19 webbläsartester i Chromium godkända. Kontrollerna för datum omfattar gränsdagarna, helgdag, tom fas, väntetid, ett tidigare projektmål, en beräknad försening och massändring över skilda intervall.
- De två nya webbläsartesterna för datum gick igenom i Chromium, WebKit, Firefox och Edge på Linux. De omfattar projektguiden, inställningar, manuella datum i aktivitetspanelen, byte av fas, tabellredigering och massredigering. Dragtestet i Chromium kontrollerar även att en stapel som skulle sluta utanför fasen ligger kvar.
- Separat prov av Chromiums inbyggda datumväljare med simulerade musklick. I projektet 4–20 januari 2027 var 3 och 21 januari grå och klick behöll fasstarten. Den 20:e gick att välja. I fasen 6–12 januari var 5 och 13 januari grå och spärrade. Den 12:e gick att välja. Utseendet på den inbyggda kalendern styrs av webbläsaren och operativsystemet. Inga fysiska mobiler testades.

### Version 0.2.1

ESLint, TypeScript och produktionsbygget passerade. Av 13 godkända Vitest-grupper kontrollerar den nya alla 46 stegens starttider mot WebVTT och frågornas koppling till de nio kapitlen.

De 14 befintliga Playwright-fallen passerade i Chromium. De tre nya Playwright-fallen i `tests/guide.spec.ts` passerade lokalt i Chromium, Edge, Firefox och WebKit på Linux. CI använder Chrome för dessa fall för stöd för H.264 och AAC. Kör dem separat efter bygge och enhetstest med `npm run e2e -- --grep Videoguide`.

- Vid 1440 px öppnas guiden med ett importerat projekt. Projektnamnet finns kvar efter stängning.
- Vid 390 px bryts nätverket efter service worker-aktivering. Testet laddar om sidan och kontrollerar delhämtning från början och slutet av filmen samt svar för ett ogiltigt byteintervall.
- Båda skärmstorlekarna kontrollerar uppspelning, längd, aktiva undertexter, kapitelbyte, paus vid fråga, två svar, återupptagning, hastighet, hopp till sista steget, omspelning, texthjälp och att uppspelningen stannar vid stängning.
- Ett tredje fall fördröjer första installationen tills filmen redan spelar. Därefter bryts nätverket och testet hoppar till slutkapitlet och tillbaka utan omladdning. Detta återskapade ett tidigare uppspelningsfel och passerade efter byte till lokal filmkälla vid första besöket.
- Skärmbilder granskades i Chromium. Film och frågor ryms på bredden vid 390, 768, 1024 och 1440 px. Detta är webbläsartester, utan fysiska mobiler eller Apple Safari.

### Version 0.2.0

Strict TypeScript, ESLint, 12 Vitest-grupper och produktionsbygge passerade. npm audit --omit=dev rapporterade 0 kända sårbarheter. Vite lämnar storleksvarningar för Excel-worker och PDF-biblioteket. Båda är separata paket som ingår i offlinehämtningen.

| Lokal webbläsare | Godkända | Överhoppade |
| --- | ---: | --- |
| Chromium | 14 | 0 |
| Microsoft Edge 159 för Linux | 14 | 0 |
| Playwright WebKit | 13 | Nypgest via Chromium DevTools Protocol |
| Playwright Firefox | 10 | CDP och tre mobilprofiler |

Kör med ENGINE=firefox eller ENGINE=webkit och installerad Playwright-motor. För Edge används ENGINE=edge och vid behov EDGE_PATH. CI använder Chromium. WebKit är en separat motor i testmiljön. Resultaten gäller de körda flödena på Linux. Fysisk iPhone, iPad, Android, Safari, Windows, macOS och direkt prov i Microsoft Excel återstår.

- Fasguiden kontrollerades från 2027-01-01. Preliminärt slut 5 januari gav start för fas 2 samma dag. Projektstart ändrades till 4 januari och nästa fas flyttades till den 6:e. Fem aktivitetsdagar ersatte den preliminära längden och flyttade nästa fas till den 8:e. Efter flytt av projektstart till den 11:e, manuell gräns och återställning var övergången den 15:e. Även statusdatum, export, återimport och byte till nästa arbetsdag (18 januari) kontrollerades.
- Stapeltexter med datum och resurs, öppning av full text, samtidig ändring av fyra aktiviteter med ångra/gör om, PDF med ändrat fältval offline och jämförelse med respektive utan skillnader. Flersidig PDF med svenska tecken återlästes. Första sidan renderades för visuell kontroll.
- Emulerade iPhone 13, iPad generation 11 i liggande läge och Pixel 7 i Chromium, Edge och WebKit. Offlineöppning, pekredigering, ändring av stapeltext, export, omladdning, återöppning med kontroll av färdiggrad och PDF-hämtning. Filinmatningen använder Playwright.
- Separat prov av operativsystemets filväljare med en syntetisk kopia i ett isolerat grafiskt Linux-skrivbord. Edge öppnade filen med showOpenFilePicker. Namnet på en aktivitet ändrades, Spara i befintlig fil valdes, överskrivning och webbläsarens skrivbehörighet bekräftades. Appen läste tillbaka byten och visade Sparad i vald fil. Värdet i Aktiviteter B2 kontrollerades med openpyxl och Calamine. Ingen systemdialog har testats på telefon.
- De två läsarna gav samma värden för alla celler i fyra testböcker, inklusive stor plan, konverterad äldre fil och överskriven fil. Alla elva blad hade filter och fryst rubrik. En fil exporterad från föregående app öppnades med Nästa arbetsdag. Export till format 2 och ny jämförelse gav noll skillnader. Validering testades även med formler i indata, omordnade faser, ogiltig fasövergång och ogiltiga värden på specifika celladresser.
- PWA-installation, start och avinstallation via CDP passerade i en separat tillfällig Chromium-profil. I privata testkontexter blockerar Chromium installation. Inga projektfiler fanns i resurslistan eller byggresultatet.
- En körning med 1 000 aktiviteter i Chromium gav 2 846 ms för lastning inklusive filval, 141 ms för zoomval och 107 ms för rullning fram till verifierad rad. Mätningarna innehåller Playwright- och DOM-väntetider och avser inte bildfrekvens.

### Tidigare och återkommande kontroller

- Test 1–5. Referensplanen ger 4–6, 4–5, 7–8 och 11–12 januari 2027, glapp 0/3/0/0. Fem dagar för A ger slut 14 januari med oförändrad basplan. Ledigt 6 januari ger slut 13 januari. Fyra länktyper, förskjutningar, borttagning, cykel, skottdag, extra arbetsdag, parallell kritisk väg och tom fas ingår.
- Test 6–7. ExcelJS återläsning jämför hela modellen. openpyxl öppnade den syntetiska arbetsboken och identifierade elva blad med filter och frysta rubriker. ID 001 var text. Datum, Åsa och kommentar med likhetstecken och radbrytning bevarades. Testade ogiltiga filer, version, blad, rubriker, ID, datum och länkar. Trasig import lämnar öppet projekt intakt.
- Test 8 och 12. Chromium med 390, 768, 1024, 1440 och 1920 px. Skärmbilder av start, Gantt och beroendekedja. Justerad tabellbredd, datumrubrik och mobilkolumn. Inga fysiska enheter.
- Test 9. Syntetisk kedja med 1 000 aktiviteter, 20 faser, 1 500 beroenden. Exempel från lokal Node-körning gav 40 ms för plan, 1,255 s för export inklusive återläsning och 280 ms för import. Webbläsartest importerar, zoomar och rullar. Siffrorna är enstaka observationer.
- Test 10. Offlineläge efter service worker-aktivering vid 390 px. Första körningen missade cachelagrad JS och CSS vid olika Vary-rubriker. Ändrad matchning för tillåtna statiska URL:er. Omladdning, skapande, redigering, export och återimport passerade.
- Test 11. Sökte efter kontrollvärde i URL, webblagring, databasnamn, cacheinnehåll, webbkonsol, anropsadresser, anropskroppar och dist. Inga träffar. Ingen fullständig säkerhetsrevision.
- Användarresa. Guide, fas, aktivitet, ångra/gör om, zoom, redigera via stapel, färdiggrad, basplan, nedladdning och återöppning. Testade även att avbryta och godkänna omplanering.

- Musflödet omfattar flytt, vänsterkant med bibehållet slut, procenthandtag, högerkant, länkskapande, ångra och filter med dold länk. En tidigare bugg i nypzoom åtgärdades genom att mäta från gestens första avstånd.

# Testprotokoll

Kör npm ci, npm run lint, npm test, npm run build och npm run e2e i den ordningen. Testerna genererar egna filer i /tmp. Chromium används från /usr/bin/chromium lokalt. CI använder npx playwright install --with-deps chromium. LIVE kan sättas till en publicerad HTTPS-adress med avslutande snedstreck.

## Lokalt produktionsbygge

Sex Vitest-grupper och nio Playwright-fall i Chromium passerade. Strict TypeScript och ESLint passerade.

- Test 1–5. Referensplanen ger 4–6, 4–5, 7–8 och 11–12 januari 2027, glapp 0/3/0/0. Fem dagar för A ger slut 14 januari med oförändrad basplan. Ledigt 6 januari ger slut 13 januari. Fyra länktyper, förskjutningar, borttagning, cykel, skottdag, extra arbetsdag, parallell kritisk väg och tom fas ingår.
- Test 6–7. ExcelJS återläsning jämför hela modellen. openpyxl öppnade den syntetiska arbetsboken och identifierade elva blad med filter och frysta rubriker. ID 001 var text. Datum, Åsa och kommentar med likhetstecken och radbrytning bevarades. Testade ogiltiga filer, version, blad, rubriker, ID, datum och länkar. Trasig import lämnar öppet projekt intakt.
- Test 8 och 12. Chromium med 390, 768, 1024, 1440 och 1920 px. Skärmbilder av start, Gantt och beroendekedja. Justerad tabellbredd, datumrubrik och mobilkolumn. Inga fysiska enheter.
- Test 9. Syntetisk kedja med 1 000 aktiviteter, 20 faser, 1 500 beroenden. Exempel från lokal Node-körning gav 40 ms för plan, 1,255 s för export inklusive återläsning och 280 ms för import. Webbläsartest importerar, zoomar och rullar. Siffrorna är enstaka observationer.
- Test 10. Offlineläge efter service worker-aktivering vid 390 px. Första körningen missade cachelagrad JS och CSS vid olika Vary-rubriker. Ändrad matchning för tillåtna statiska URL:er. Omladdning, skapande, redigering, export och återimport passerade.
- Test 11. Sökte efter kontrollvärde i URL, webblagring, databasnamn, cacheinnehåll, webbkonsol, anropsadresser, anropskroppar och dist. Inga träffar. Ingen fullständig säkerhetsrevision.
- Användarresa. Guide, fas, aktivitet, ångra/gör om, zoom, redigera via stapel, färdiggrad, basplan, nedladdning och återöppning. Testade även att avbryta och godkänna omplanering.

Kvar för verifiering är bland annat fysisk mobil, Safari, Edge, installation från systemmeny, skrivning via operativsystemets filväljare och Microsoft Excel. Lokala testresultat säger inget om Pages-status.

## Kompletterande granskning

- Playwright Firefox 1 440 px körde användarresan med basplan mot den lokala förhandsservern. WebKit 390 px körde användarresan offline. Båda passerade. WebKit kördes med isolerade Debian-bibliotek. Emuleringen verifierar inte iOS filväljare eller verklig pekinmatning.
- För att välja annan installerad Playwright-motor, ange ENGINE=firefox eller ENGINE=webkit. Projektets CI kör Chromium.
- Musflödet omfattar flytt, vänsterkant med bibehållet slut, procenthandtag, högerkant, länkskapande, ångra och filter med dold länk. Återstår att verifiera separat bland annat uppdatering under längre redigering och överskrivning med File System Access API.
- npm audit --omit=dev rapporterade 0 kända sårbarheter. Det utesluter inte fel i paketerade bibliotek eller specialkonstruerade arbetsböcker.
- I slutkörningen med 1 000 aktiviteter mättes 4 374 ms för laddning inklusive filval, 304 ms för zoomval och 781 ms för rullning fram till verifierad rad. Mätningarna innehåller Playwright- och DOM-väntetider och avser inte bildfrekvens.
- Extra test med emulerad pekskärm i Chromium öppnade en Gantt-stapel med tryck, uppdaterade procent, sökte via resurs och kontrollerade manifest samt nypzoom. Första nypgesten återställdes av dubbla händelser. Zoom utgår nu från gestens ursprungsavstånd och testet passerade.
- I separat temporär Chromium-profil gav Page.getInstallabilityErrors inga fel. PWA.install, PWA.launch och PWA.uninstall passerade via Chrome DevTools Protocol mot localhost. Ingen fysisk enhet eller manuell butiksinstallation användes.

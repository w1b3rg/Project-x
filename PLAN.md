# Project X – arbetsplan och kravkontroll
Risker är att lokala filer är enda kopian, att tidszoner och beroenden kan ge tysta datumfel, stora kalkylblad kan låsa gränssnittet och Pages behöver separat behörighet. Beräkna i arbetsdagsindex, validera före byte, läs tillbaka före export och testa produktionsbygget separat.

- [x] 1–3 Inventering, strict TS, React, Vite, Tailwind, licenser och dokumentation
- [x] 4 Minnesdata, statisk cache, inga externa anrop, gitignore
- [x] 5–7 Svensk design, teman, ISO, navigering, startsida och filsläpp
- [x] 8–10 Guide, kalender, faser, aktivitetsfält och redigeringsvägar
- [x] 11–13 Tabell, tidslinje, zoom, navigering, dragning och förhandsvisning
- [x] 14–17 Grafvalidering, fyra typer, fasgränser, konsekvenser, CPM och glapp
- [x] 18–21 Basplan, översikt, statusdatum, avvikelser och milstolpar
- [x] 22–24 Resurser, belastning, sökning, filter, historik och genvägar
- [x] 25–27 Elva blad, säker import, formatkontroller, filval, version och varningar
- [x] 28–30 Mobil, installation, offline, modulindelning och skalbarhet
- [x] 31 Test 1–5 datum, försening, kalender, beroenden, cykel
- [x] 31 Test 6–7 Excel och felhantering
- [x] 31 Test 8–12 bredder, last, offline, integritet och visuell kontroll
- [x] 32 Värdera tillägg
- [x] 33 Actions, push, Pages och livekontroll
- [x] 34–36 Användarresa, slutgranskning, regression och leverans

## Granskning per del

Kryss betyder genomförd utvecklingsetapp. Testomfattning och öppna kontroller finns separat i TESTING.md.

| Krav | Genomförande och kontroll |
| --- | --- |
| 1–3 | Publikt GitHub-repo med befintlig README bevarad som utgångspunkt. MIT-bibliotek för Excel, egen Gantt. npm audit rapporterade inga kända produktionssårbarheter efter uppdatering av uuid och unzipper. |
| 4 | Tom start, filbaserad hantering, CSP, minneshistorik, inga projekt i lagrings-API:er. Kontrollvärden i testerna. |
| 5–7 | Svenska, ISO-vecka, ljus/mörk, minimerbar meny, tio vyer inklusive modaler, filmall, släppzon och instruktioner. Svenskt språkpaket och typkontroll för tillkommande språk. |
| 8–9 | Fyrstegsguide, kalender med undantag, fält för fas, omordning, duplicering, borttagning, summering, tomma faser och automatisk fasgräns. |
| 10 | ID, ansvar, prioritet, timmar, aktuella och faktiska datum, procent, länkar, milstolpar. Panel, direktredigering, kontextmeny och kopia. |
| 11–13 | Synkroniserad rullning, kolumner, sortering, datumskala, referenslinjer, zoom, navigering, dra för start, längd, färdiggrad och länkar. Touch använder panel. Nypzoom och handtag har testats med emulering respektive mus. Fysiska enheter återstår. |
| 14–17 | FS, SS, FF, SF, positiv och negativ förskjutning, cykelkedja, topologisk ordning, konsekvensdialog med detaljer, CPM mot beräknat slut, glapp och mål separat. |
| 18–21 | Basplan med stabila ID, differenser, statusdatum, viktning, statusfördelning, länkar till listor, risk, blockering och milstolpsgrupper. |
| 22–24 | Kapacitet per dag och delad insats, global sökning, kombinerade filter, dold koppling, ångra/gör om och genvägar. |
| 25–27 | Format 2 med läsning av format 1, läsbar arbetsbok, verifiering och tillfällig import, resursgränser, filstatus, version, påminnelse och varningar. Fel visas ett i taget. Vissa strukturfel gäller hela blad, inte en cell. |
| 28–30 | Responsiv arbetsyta, PWA, statisk offlinecache, uppdatering utan omladdning, worker och begränsad rendering. |
| 31 | Se TESTING.md. Enskilda referensfall är grupperade. Fysiska enheter och Microsoft Excel kvarstår. |
| 32 | Prioriterat datumförklaring, konsekvensanalys, riskmarkering, tvåveckorsvy, valbara kolumner, sökning och genvägar. Lagt till granskade massändringar, jämförelse av två filer och flersidig PDF. Inklistring, separat bildexport och mötesläge kvarstår som möjliga tillägg. |
| 33 | Actions verifierar källkod och skapar Pages-paket. Pages är aktiverat med GitHub Actions som källa. Den publika adressen är https://w1b3rg.github.io/Project-x/. |
| 34–36 | Användarresa och regression körda. Separat genomgång av begränsningar och testbevis i TESTING.md. |

## Uppföljning 0.2.0

- [x] Följ projektstart, föregående fas och kalender i guiden och efter skapande. Behåll befintliga filers övergångsregel.
- [x] Valbara stapeltexter, läsvy, fasvis snabbknapp och uppföljningshjälp.
- [x] Massredigering, PDF och skrivskyddad jämförelse.
- [x] Cellreferenser vid validering och svensk textkatalog.
- [x] Kontroll mot två oberoende XLSX-läsare, OS-filval i Edge, emulerade pekskärmar och fyra webbläsarmotorer eller produkter.
- [ ] Fysiska enheter, Apple Safari och direkt kontroll i Microsoft Excel när dessa finns tillgängliga.

## Uppföljning 0.2.1

- [x] Spela in ett fiktivt arbetsflöde, skapa svensk berättarröst och synkroniserad text.
- [x] Lägg in kapitel, steg, hastighet och frivilliga frågor i Hjälp. Behåll texthjälpen.
- [x] Lägg till stöd för att söka i den lokala videofilen utan nätverk.
- [x] Prova båda skärmstorlekarna i Chromium, Edge, Firefox och WebKit samt granska layouten vid 390, 768, 1024 och 1440 px.
- [x] Prova nätavbrott under den allra första uppspelningen och lägg till ett automatiskt regressionstest.

## Uppföljning 0.2.2

- [x] Begränsa fasernas datumval i projektguiden och projektinställningarna.
- [x] Begränsa valbara aktivitetsdatum i panel, Gantt och massredigering.
- [x] Hantera fasbyte, kalenderundantag, tomma faser och öppet projektslut. Bevara beräknade förseningar.

## Uppföljning 1.2.2

- [x] Använd samma versionsnummer i appens sidhuvud och Hjälp.
- [x] Håll appversionen åtskild från projektets versionsbeteckning och Excel-formatet.

## Uppföljning 1.3.0

- [x] Valfri timkostnad per resurs i kronor med ören och tydlig skillnad mellan saknat pris och noll.
- [x] Tid och kostnad med estimat och utfall för aktivitet, fas och hela projektet.
- [x] Lägg till tid eller korrigera utfallet per aktivitet med förhandsvisning och ångra.
- [x] Lokal Excel-lagring, äldre format och test av återläsning, mobil och offline.
- [x] Kopiering utan dubbelräkning av utfall.

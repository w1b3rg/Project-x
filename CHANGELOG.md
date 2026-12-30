# Ändringslogg

## 0.1.0

- Svenskspråkig projektguide, inställningar, kalender och sekventiella faser.
- Egen Gantt, topologisk schemaläggning, glapp, konsekvensanalys och basplan.
- Resursbelastning, statusuppföljning, milstolpar och lokal ångrahistorik.
- XLSX-format 1, temporär validering i worker och verifierad återläsning före export.
- Statisk offlinecache, manifest, installationsikoner och Pages-arbetsflöde.
- Korrigerad matchning i offlinecache och kompakt tabell för smala skärmar.

## 0.1.1

- Projektsökning med Ctrl eller Cmd + K. Öppna en träff för redigering.
- Datumförklaring och slutdatum i panelen, grafisk fördelning av status.
- Ändrat versionsnamn för nya filer och klickbara beroendepilar.
- Utökade tester för dragning, felaktiga fält och dolda beroenden.

## 0.2.0

- Automatiska datum i guide och inställningar, justerbar fasövergång, preliminär faslängd, liveberäkning och återställning av manuell start.
- XLSX 2 med bakåtkompatibel läsning av format 1. Celladresser för valideringsfel och kontroll av filens innehåll efter direkt skrivning.
- Projektstapel, valbara stapeltexter på tre nivåer, läsvy för lång text och knapp för ny aktivitet direkt i rätt fas.
- Lokal PDF i liggande A4, granskning av massändringar, jämförelse mellan två Excel-filer eller mot den öppna planen.
- Förklaring och återställning av statusdatum, navigering med tangentbord i dialoger och separat svenskt språkpaket.
- Fler prov av automatisk omplanering, felfall, Edge, WebKit och emulerade pekskärmar.

## 0.2.1

- Interaktiv svensk videoguide i Hjälp. Nio kapitel, valfri textning, justerbar hastighet, 46 klickbara steg och en övningsfråga per kapitel.
- Uppspelning och kapitelhopp offline. Den korta hjälpen i text finns kvar under spelaren.
- Första uppspelningen stöder byte till offlineläge även när filmen startade innan service workern tog över sidan.

## 0.2.2

- Fasernas datumväljare följer projektets start och önskade slut.
- Aktivitetsdatum begränsas av både projektet och fasen. Tillåtna datum visas i panelen och uppdateras vid fasbyte. Massredigering använder gemensamma datum.
- Kontroller vid manuell inmatning, snabbredigering och dragning. Omplanering kan fortfarande visa förseningar utan att flytta måldatum eller skriva om historiken.

## 1.2.2

- Första utgåvan i huvudversion 1. Numreringen fortsätter från 0.2.2 med oförändrade del- och rättningsnummer.
- Appversionen visas bredvid logotypen och i Hjälp. Projektets egna versionsbeteckning och Excel-formatet är oförändrade.

## 1.3.0

- Ny flik **Tid och kostnad** med uppskattning och utfall i timmar och kronor för varje aktivitet, fas och hela projektet.
- Valfri timkostnad per resurs. Saknade priser visas separat och delbelopp markeras.
- Rapportera ytterligare tid eller korrigera totalt utfall med förhandsgranskning. Uppskattning kan hämtas från planerade arbetsdagar.
- Excel-format 3 med timkostnad och beräknade kostnadskolumner. Import av format 1 och 2 bevarar timmar och lämnar timpriser tomma.
- När du duplicerar en aktivitet eller fas startar kopian utan rapporterade timmar, faktisk start, faktiskt slut och färdiggrad. Uppskattning och resurser följer med.

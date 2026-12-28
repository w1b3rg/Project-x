# Project X

Svensk projektplanering med lokal Excel-fil. Appen öppnas utan projekt. Inga konton, externa tjänster eller databas behövs. Använd en separat fil per projekt. Stänger du sidan utan att exportera försvinner arbetet.

## Kom igång

1. Välj **Skapa nytt projekt**. Ange namn, datum, arbetsvecka och faser. Lägg svenska helgdagar och semester i kalendern. Undantag gäller inklusive slutdatum, sista matchande rad vinner.
2. Välj **Ny aktivitet**. Sätt antal arbetsdagar, ansvarig och eventuella föregångare. Noll dagar ger en milstolpe. Faser körs i ordning. Dra staplar med musen eller öppna panelen för att redigera.
3. Skapa personer under **Resurser** och markera resurser i aktivitetens panel. Angiven arbetsinsats fördelas lika över arbetsdagarna och mellan tilldelade resurser.
4. Skapa basplan under **Översikt**. Ange procent, faktiska datum och statusdatum för uppföljning. Kontrollera mål, deadlines och glapp separat.
5. Exportera via knappen i sidhuvudet. Kontrollera hämtad fil. Under **Import och export** finns versioner, vanlig filväljare och stöd för att skriva till vald fil där webbläsaren tillåter det. Direkt skrivning ersätter hela arbetsboken, inklusive eventuella egna blad.
6. Välj **Öppna Excel-fil** eller släpp filen på sidan, granska sammanfattningen och bekräfta importen. Använd endast betrodda filer.

Ctrl eller Cmd + Z ångrar, Skift + samma kombination gör om. Ctrl + Y fungerar också. Enter avslutar cellredigering. Escape avbryter. Ctrl eller Cmd + S initierar export från arbetsytan eller erbjuder skrivning till en tidigare vald fil.

## Installation och drift

Node 24. Kör `npm ci`, `npm test`, `npm run build` och `npx vite preview`. Öppna den lokala HTTP-adressen. Utvecklingsservern `npm run dev` saknar offlinecache. Produktionsbygget kräver localhost eller HTTPS för offlinefunktioner. Öppna aldrig index.html via file-protokollet.

Efter första kompletta hämtningen kan appen installeras via webbläsarens appmeny eller i Safari via Dela → Lägg till på hemskärmen. Exportera innan du stänger alla flikar för att aktivera en väntande uppdatering.

För GitHub Pages väljs **Settings → Pages → Source → GitHub Actions**. Arbetsflödet publicerar enbart dist efter kontroller på main. Se [arkitektur och Excel-format](ARCHITECTURE.md), [tester](TESTING.md), [plan](PLAN.md) och [ändringar](CHANGELOG.md).

## Arbetsytan

Sök i hela projektet med Ctrl eller Cmd + K. Klicka på länkpilen för att redigera en föregångare hos målaktiviteten. Filter påverkar endast visningen. I Gantt visar reglagen längst ned delning, tabellförskjutning och zoom. På mindre skärmar kan verktygsraden rullas i sidled. Växla till Lista för alla kolumner. Aktivitetslängd är ett helt antal arbetsdagar. Ange färdiggrad för precis uppföljning. Statusvalet Pågående sätter 50 procent som utgångsvärde.

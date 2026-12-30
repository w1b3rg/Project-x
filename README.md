# Project X

[Öppna Project X på GitHub Pages](https://w1b3rg.github.io/Project-x/)

Svensk projektplanering med lokal Excel-fil. Appen öppnas utan projekt. Inga konton, externa tjänster eller databas behövs. Använd en separat fil per projekt. Stänger du sidan utan att exportera försvinner arbetet.

**Appversionen** visas vid logotypen och under **Hjälp och instruktioner**. På de smalaste skärmarna döljs numret i arbetsytans sidhuvud. Fältet **Version** i projektinställningarna gäller din egen projektfil.

## Se videon i Hjälp

Öppna **Hjälp → Spela guiden** från startsidan eller ett öppet projekt. På knappt fem minuter får du följa planeringen av en monteringscell från första fas till återöppnad Excel-fil. Filmen har svensk syntetisk berättarröst. Slå på **Svensk textning** med textningsknappen under filmen.

- Hoppa mellan nio kapitel eller välj en mening under **Steg för steg** för att spela upp just det momentet.
- Välj **Testa dig själv** för att pausa och få en fråga om kapitlet. Du får en förklaring direkt och kan välja **Fortsätt filmen**.
- Under **Snabbguide i text** finns en kort sammanfattning. Guiden ändrar inget i projektet. Frågesvar och uppspelningsläge försvinner när du stänger hjälpen.

Filmen är cirka 9 MB. Låt appen laddas klart online första gången så att även filmen blir tillgänglig offline.

## Kom igång

1. Välj **Skapa nytt projekt**. Ange namn, datum, arbetsvecka och faser. Lägg svenska helgdagar och semester i kalendern. Undantag gäller inklusive slutdatum, sista matchande rad vinner.
2. Välj **Ny aktivitet**. Sätt antal arbetsdagar, ansvarig och eventuella föregångare. Noll dagar ger en milstolpe. Faser körs i ordning. Dra staplar med musen eller öppna panelen för att redigera.
3. Skapa personer under **Resurser** och markera resurser i aktivitetens panel. Angiven arbetsinsats fördelas lika över arbetsdagarna och mellan tilldelade resurser.
4. Skapa basplan under **Översikt**. Ange procent, faktiska datum och statusdatum för uppföljning. Kontrollera mål, deadlines och glapp separat.
5. Exportera via knappen i sidhuvudet. Kontrollera hämtad fil. Under **Import och export** finns versioner, vanlig filväljare och stöd för att skriva till vald fil där webbläsaren tillåter det. Direkt skrivning ersätter hela arbetsboken, inklusive eventuella egna blad.
6. Välj **Öppna Excel-fil** eller släpp filen på sidan, granska sammanfattningen och bekräfta importen. Använd endast betrodda filer.

Ctrl eller Cmd + Z ångrar, Skift + samma kombination gör om. Ctrl + Y fungerar också. Enter avslutar cellredigering. Escape avbryter. Ctrl eller Cmd + S initierar export från arbetsytan eller erbjuder skrivning till en tidigare vald fil.

## Planera med automatiska datum

- Gå till **Faser** i guiden eller i Gantt. Utan egna faser får projektet automatiskt Fas 1. Den följer projektstarten. Om datumet är ledigt används första arbetsdagen. Lägg själv in helgdagar som ska vara lediga.
- Ange slutdatum eller längd i arbetsdagar på en tom fas. Den preliminära längden följer med vid omplanering. När fasen har aktiviteter styr deras datum. Tas alla aktiviteter bort återgår fasen till sin preliminära längd. En fas helt utan innehåll förbrukar ingen tid.
- Fasernas datumväljare följer projektstarten och **Önskat slut**. Du kan välja båda gränsdagarna om kalendern tillåter det. Lämnar du projektslutet tomt gäller ingen ytterligare målgräns.
- I aktivitetspanelen visas **Valbara datum** för den valda fasen. Om fasen har en planerad längd ligger det intervallet kvar även efter en kort första aktivitet. Fasens och projektets önskade slut begränsar intervallet ytterligare. För att ändra längden på en fas med aktiviteter, öppna **Faser → Fler inställningar → Planerad längd**.
- Utan planerad längd eller fasmål används fasens aktuella datum. I en helt tom fas gäller då fasens tidigaste start och projektets önskade slut. Vid massredigering måste datumet passa alla valda aktiviteter. Varaktighet, kalender och beroenden kan fortfarande ge en beräknad försening. Befintliga datum ändras aldrig automatiskt för att passa en ny målgräns.
- **Samma dag** är standard i nya projekt. Om Fas 1 slutar på fredag börjar Fas 2 samma fredag. Båda faserna kan då ha arbete den dagen. Välj **Nästa arbetsdag** för att hålla dem på separata arbetsdagar. Äldre filer behåller den regeln. En explicit FS-länk mellan aktiviteter går alltid till nästa arbetsdag före eventuell förskjutning.
- Använd plustecknet på fasraden för att lägga en aktivitet i rätt fas. Fältet **Startdatum** följer planen tills du själv väljer ett datum. Ett manuellt datum sätter en tidigaste gräns. Välj **Återställ automatiskt** för att släppa den. Väntetid, arbetskalender, övriga startgränser och beroenden gäller fortfarande. Mål, basplan och faktiska datum ligger kvar.
- **Statusdatum** är jämförelsedagen i uppföljningen. Om en ofärdig aktivitet skulle ha slutat den 10:e räknas den som försenad från den 11:e. Välj **Följ dagens datum** för att ta bort en egen jämförelsedag. Registrerad färdiggrad visar det senaste värdet, även om du väljer ett tidigare datum.

## Tid och kostnad

Du kan planera hela projektet utan att ange tid eller priser. Det går också att följa enbart arbetstid.

1. Öppna **Tid och kostnad → Hantera resurser**. Ange valfritt **Timkostnad (kr/h)**, till exempel 600,50. Tomt fält betyder okänt pris. Ange 0 för en kostnadsfri resurs.
2. Klicka på aktivitetsnamnet och välj resurser. Fritextfältet **Ansvarig** används enbart för information.
3. Välj **Rapportera tid** på aktiviteten. Ange uppskattade timmar eller välj **Använd planerade arbetsdagar** för att multiplicera längden med kalenderns timmar per arbetsdag. Knappen fyller i ett förslag som du kan ändra. Uppskattningen ligger kvar om du senare ändrar tidsplanen.
4. Välj **Lägg till tid** för nya timmar eller **Ange totalt utfall** för en rättning. Granska beloppen och välj **Tillämpa rapport**. Uppskattningen och utfallet är samma timmar som i aktivitetspanelen. Utfallet är en löpande summa per aktivitet. Inga enskilda rapporter, datum eller personliga tidkort sparas. Datum och färdiggrad påverkas inte.
5. Exportera Excel-filen för att behålla ändringarna. Nya filer använder format 3 och kräver Project X 1.3.0 eller senare. Spara gärna en ny kopia när du öppnar en äldre fil.

Timmarna avser allt arbete på aktiviteten. Med två resurser och 8 timmar räknas 4 timmar per resurs. Vid 600 respektive 400 kr/h blir uppskattningen 4 000 kr. Rapporterar du 9 timmar blir utfallet 4 500 kr och skillnaden +500 kr. Ändrar du pris eller tilldelning räknas även tidigare rapporterad tid om.

När du duplicerar en aktivitet eller fas följer uppskattningen med. Kopian börjar med noll rapporterade timmar, noll procents färdiggrad och tomma faktiska datum.

Saknas en resurs eller ett pris syns hur många timmar som saknar pris. En stjärna markerar delbelopp och streck visas där kostnaden saknas. Sökning begränsar raderna och lämnar projektsummorna oförändrade.

## Staplar, rapporter och större ändringar

**Stapeltext** eller ett tryck på projektstapeln öppnar val för projekt, faser och aktiviteter. Välj exempelvis startdatum, slutdatum, beskrivning, ansvarig och resurser. Tomma fält utelämnas. Tryck på texten för att läsa den i sin helhet. Valen gäller under sessionen.

**Massredigera** utgår från synliga aktiviteter. Markera rader och fält, granska förslaget och tillämpa. Ett markerat tomt text- eller datumfält rensar värdet. Resursvalet ersätter hela tilldelningen. Ångra återställer hela ändringen.

**PDF** ger en lokal rapport i liggande A4 för hela projektet, inklusive dolda aktiviteter. Namn, datum och färdiggrad finns alltid med. Övriga valda uppgifter visas i mån av plats. Lång text förkortas. PDF kan inte återöppnas som projekt. Spara alltid XLSX för fortsatt arbete.

**Jämför projektfiler** finns på startsidan och under **Import och export**. Välj två lokala filer, eller utgå från det öppna projektet. Välj blad och öppna en skillnad för att se fält före och efter ändringen. Filerna och det aktiva projektet lämnas orörda.

## Installation och drift

Node 24. Kör `npm ci`, `npm test`, `npm run build` och `npx vite preview`. Öppna den lokala HTTP-adressen. Utvecklingsservern `npm run dev` saknar offlinecache. Produktionsbygget kräver localhost eller HTTPS för offlinefunktioner. Öppna aldrig index.html via file-protokollet.

Efter första kompletta hämtningen kan appen installeras via webbläsarens appmeny eller i Safari via Dela → Lägg till på hemskärmen. Exportera innan du stänger alla flikar för att aktivera en väntande uppdatering.

För GitHub Pages väljs **Settings → Pages → Source → GitHub Actions**. Arbetsflödet publicerar enbart dist efter kontroller på main. Se [arkitektur och Excel-format](ARCHITECTURE.md), [tester](TESTING.md), [plan](PLAN.md) och [ändringar](CHANGELOG.md).

## Arbetsytan

Sök i hela projektet med Ctrl eller Cmd + K. Klicka på länkpilen för att redigera en föregångare hos målaktiviteten. Filter påverkar endast visningen. I Gantt visar reglagen längst ned delning, tabellförskjutning och zoom. På mindre skärmar kan verktygsraden rullas i sidled. Växla till Lista för alla kolumner. Aktivitetslängd är ett helt antal arbetsdagar. Ange färdiggrad för precis uppföljning. Statusvalet Pågående sätter 50 procent som utgångsvärde.

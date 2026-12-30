# Arkitektur

React, strict TypeScript, Vite med relativa sökvägar, Tailwind och lokal CSS. Lucide-ikoner. Egen Gantt-komponent i HTML/SVG med gemensam rullyta, sticky-rubriker, begränsning till synliga rader med marginal och tidsrubriker kring synligt intervall.

- model.ts definierar det beständiga schemat, ID, standardfält och statussamband. Fältnamn och enumvärden i arbetsboken är formatkontrakt.
- locales/sv.ts innehåller svenska gränssnittstexter, termer, navigering, hjälp, rapporter, egna fel och Excel-instruktioner. Skapa ett nytt paket med samma nycklar och typen LanguagePack. Välj paketet centralt i locales/index.ts vid bygge, anpassa HTML- och manifestspråk och testa textlängder och pluralformer. term används på definierade nycklar, aldrig på inmatade namn. Behåll Excel-nycklar, lagrade val och ISO-datum. Operativsystemets dialoger och externa biblioteksfel kan följa andra språk.
- calendar.ts tolkar kalenderdatum som heltal via UTC och använder lokalt dagens datum. Arbetsdagsindex 0 är första arbetsdagen på eller efter projektstart.
- dateLimits.ts beräknar slutna datumintervall för manuella val utifrån den sparade planen. Därmed kan ett nytt datum inte flytta sin egen gräns. Planerad längd räknas i arbetsdagar från fasgränsen. Om längd och fasmål saknas används aktiviteternas befintliga spann eller projektets återstående period för en tom fas. Vid massredigering används snittet av intervallen. Beräknade förseningar och historiska värden i en befintlig arbetsbok förblir läsbara.
- schedule.ts validerar före beräkning. Djupet-först ger topologisk ordning inom varje fas. En aktivitet med d dagar har spann max(0,d−1). För en länk från i till j är minsta startskillnad FS = spann(i)+1, SS = 0, FF = spann(i)−spann(j), SF = −spann(j), plus förskjutning. Milstolpar är daterade punkter. FS går till nästa arbetsdag även efter milstolpar. Väntetid läggs efter den senare av föregående fasgräns och fasens tidigaste start. Samma dag använder föregående fas slutindex, Nästa arbetsdag lägger till ett. Tom fas med Plandagar över noll deltar som ett enda spann. Utan längd visas datum som förslag och fasen reserverar ingen tid.
- Bakåtpasset använder minsta tillåtna senaste start hos efterföljare minus samma skillnad och gränsen mot nästa icke-tomma fas. Tidigaste start hos efterföljare ger fritt glapp. Måldatum påverkar inte CPM. Procent viktas med antal planerade dagar.
- main.tsx äger session och historik med upp till 80 steg. Editor ändrar en separat kopia. Planbyte sker efter validering. Basplan är en fristående ögonblicksbild. Reports räknar uppföljning, Gantt hanterar filtrering och interaktion.
- bars.ts bygger stapeltexter för Gantt och PDF. tools.tsx innehåller förhandsgranskning och fältval. changes.ts validerar massändringar på en kopia och jämför filer per blad och ID. Tilldelningar matchas med resurs och aktivitet, kalenderundantag efter radordning eftersom sista matchande rad gäller. Beräknade datum och glapp ingår i jämförelsen.
- pdf.ts laddas vid behov. pdf-lib och @pdf-lib/fontkit (MIT) bäddar in använda tecken ur den lokala Noto Sans-filen (SIL OFL 1.1). Statiska bibliotek och typsnitt ingår i offlinepaketet. Rapporten genereras i minnet och hämtas via en kortlivad lokal blob-URL.
- files.ts startar en tillfällig worker för varje Excel-operation. excel.ts använder ExcelJS 4.4.0 (MIT) för format, frysta rubriker, filter och validering. fflate (MIT) räknar uppackade byte. Gränser är 8 MB fil, 32 MB uppackat, 300 arkivposter och 12 000 datarader per datablad. Tolkas som data, inga makron eller formler körs. Export genererar en ny fil och kontrollerar alla beständiga fält genom återläsning.
- offline.mjs bygger en exakt lista över statiska resurser. Service worker använder separat cache per scope och bygge. Projekt och filhandtag finns bara i minne. CSP begränsar anslutningar till samma ursprung. Inga analysbibliotek.

## Kalkyl och rapportering

`costModel.ts` grupperar tilldelningar per aktivitets-ID och summerar aktiviteter per fas och projekt. Timmar och Faktisktimmar är aktivitetens samlade arbetsinsats. Vardera fördelas lika över alla tilldelningar. Timpris räknas i ören. Summan avrundas en gång per aktivitet innan projektet summeras. Timmar utan känt pris redovisas separat. Pris och tilldelning vid beräkningstillfället gäller även utfall. Ingen historik över enskilda rapporter lagras. `Costs.tsx` visar beräkningarna och skickar nya timvärden genom samma historik som aktivitetsredigeraren.

## XLSX 3

Importen läser även format 1 och 2 med tom Timkostnad. Format 1 får Plandagar 0 och behåller övergång på nästa arbetsdag. Export skriver alltid format 3. Vid skrivning via filhandtag återläses även filen på disken och jämförs byte för byte. En vanlig nedladdning ger en separat status utan sparbekräftelse.

Vid import kopplas varje rad till ursprunglig rad i arbetsboken. Kolumner hittas via rubrik även om Excel-sortering flyttat faserna. Fel för enskilda fält innehåller blad, A1-adress, fältnamn och rättningsråd. Saknade blad och gränser för hela blad eller arkiv rapporteras på respektive nivå.

Använd den genererade mallen. Behåll blad och rubriker. ID är unik text, även med inledande nollor. Använd ISO-datum 1970–2199 eller Excel-datum. Fyll i numeriska fält, även nollor. Grå kolumner är härledda eller historiska.

| Blad | Innehåll |
| --- | --- |
| Instruktioner | Råd vid manuell redigering |
| Projekt | En rad, Format 3, ID, metadata, datum och version |
| Faser | Ordning från 1, ID, namn, färg i hex, väntetid, gränser och Plandagar. BeräknadStart och BeräknatSlut är härledda |
| Aktiviteter | Fas är fas-ID. Start och Tidigast begränsar. Beräknade datum räknas om. Procent 0–100 styr status. Tomma Timmar och Faktisktimmar läses som noll. Om timpris finns exporteras även Uppskattad kostnad och Kostnadsutfall där prisunderlaget är komplett. Dessa grå kolumner ignoreras vid import |
| Beroenden | Från och Till är aktivitets-ID, Typ FS/SS/FF/SF och heltal för Förskjutning |
| Milstolpar | Endast översikt över aktiviteter med Dagar 0 |
| Resurser | Kapacitet i timmar, Tillgänglighet i procent, valfri Timkostnad i kr/h (0–100 000 med högst två decimaler) |
| Resurstilldelning | Unika par av aktivitets-ID och resurs-ID |
| Kalender | Datumintervall och Typ Ledig, Semester, Helgdag eller Arbetsdag |
| Basplan | Ursprungliga datum per stabilt ID inklusive borttagna objekt |
| Inställningar | Arbetsdagar som siffror 1–7 från måndag, Arbetstimmar per dag, Fasbyte (Samma dag eller Nästa arbetsdag) |

## Videoguide

`Guide.tsx` innehåller en lokal HTML-videospelare utan åtkomst till projektmodellen. `src/locales/guide.sv.ts` innehåller kapitel, tidsatta steg och frågor. Aktuell uppspelningstid styr markeringen. Frågorna pausar filmen och komponenten stoppar den vid avmontering. Textstegen fungerar även utan stöd för videokodeken.

`public/guide-sv.mp4` (H.264/AAC) visar Project X med ett fiktivt exempel. Berättarrösten skapades lokalt med Piper och den [svenska NST-modellen](https://huggingface.co/rhasspy/piper-voices/blob/main/sv/sv_SE/nst/medium/MODEL_CARD). WebVTT-filen innehåller svensk textning. Vid ändring av filmen behöver även undertexter, stegtider och längd uppdateras.

Service workern hämtar den färdiga filmen och textningen med övriga statiska resurser vid installation. För en begäran om ett byteintervall i den cachelagrade filmen returnerar den 206 och motsvarande del av filen, eller 416 om intervallet ligger utanför filen. Det gör att webbläsaren kan söka i filmen utan nätverk.

Om hjälpen öppnas innan service workern styr sidan läser spelaren först in filmen som en lokal Blob. Detta undviker att webbläsaren fortsätter att begära byteintervall via nätverket vid kapitelhopp efter övergång till offlineläge. Den tillfälliga objektadressen frigörs när hjälpen stängs. Vid nätfel försöker spelaren även använda den ordinarie adressen.

## Appversion

Bygget läser `version` från `package.json` till sidhuvudet och Hjälp. Vid ny utgåva uppdaterar `npm version <versionsnummer> --no-git-tag-version` både paketfilen och låsfilen. Arbetsbokens formatversion och projektets versionsbeteckning hanteras separat.

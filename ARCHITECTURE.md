# Arkitektur

React, strict TypeScript, Vite med relativa sökvägar, Tailwind och lokal CSS. Lucide-ikoner. Egen Gantt-komponent i HTML/SVG med gemensam rullyta, sticky-rubriker, begränsning till synliga rader med marginal och tidsrubriker kring synligt intervall.

- model.ts definierar det beständiga schemat, ID, standardfält och statussamband. UI-texter är på svenska. Fältnamn i arbetsboken är formatkontrakt. Översättningsstöd kräver vidare extraktion av gränssnittstexter.
- calendar.ts tolkar kalenderdatum som heltal via UTC och använder lokalt dagens datum. Arbetsdagsindex 0 är första arbetsdagen på eller efter projektstart.
- schedule.ts validerar före beräkning. Djupet-först ger topologisk ordning inom varje fas. En aktivitet med d dagar har spann max(0,d−1). För en länk från i till j är minsta startskillnad FS = spann(i)+1, SS = 0, FF = spann(i)−spann(j), SF = −spann(j), plus förskjutning. Milstolpar är daterade punkter. FS går till nästa arbetsdag även efter milstolpar. Väntetid läggs efter den senare av föregående fasgräns och fasens tidigaste start. Tomma faser förbrukar ingen tid.
- Bakåtpasset använder minsta tillåtna senaste start hos efterföljare minus samma skillnad och gränsen mot nästa icke-tomma fas. Tidigaste start hos efterföljare ger fritt glapp. Måldatum påverkar inte CPM. Procent viktas med antal planerade dagar.
- main.tsx äger session och historik med upp till 80 steg. Editor ändrar en separat kopia. Planbyte sker efter validering. Basplan är en fristående ögonblicksbild. Reports räknar uppföljning, Gantt hanterar filtrering och interaktion.
- files.ts startar en tillfällig worker för varje Excel-operation. excel.ts använder ExcelJS 4.4.0 (MIT) för format, frysta rubriker, filter och validering. fflate (MIT) räknar uppackade byte. Gränser är 8 MB fil, 32 MB uppackat, 300 arkivposter och 12 000 datarader per datablad. Tolkas som data, inga makron eller formler körs. Export genererar en ny fil och kontrollerar alla beständiga fält genom återläsning.
- offline.mjs bygger en exakt lista över statiska resurser. Service worker använder separat cache per scope och bygge. Projekt och filhandtag finns bara i minne. CSP begränsar anslutningar till samma ursprung. Inga analysbibliotek.

## XLSX 1

Använd den genererade mallen. Behåll blad och rubriker. ID är unik text, även med inledande nollor. Använd ISO-datum 1970–2199 eller Excel-datum. Fyll i numeriska fält, även nollor. Grå kolumner är härledda eller historiska.

| Blad | Innehåll |
| --- | --- |
| Instruktioner | Råd vid manuell redigering |
| Projekt | En rad, Format 1, ID, metadata, datum och version |
| Faser | Ordning från 1, ID, namn, färg i hex, väntetid och gränser |
| Aktiviteter | Fas är fas-ID. Start och Tidigast begränsar. Beräknade datum räknas om. Procent 0–100 styr status |
| Beroenden | Från och Till är aktivitets-ID, Typ FS/SS/FF/SF och heltal för Förskjutning |
| Milstolpar | Endast översikt över aktiviteter med Dagar 0 |
| Resurser | Kapacitet i timmar, Tillgänglighet i procent |
| Resurstilldelning | Unika par av aktivitets-ID och resurs-ID |
| Kalender | Datumintervall och Typ Ledig, Semester, Helgdag eller Arbetsdag |
| Basplan | Ursprungliga datum per stabilt ID inklusive borttagna objekt |
| Inställningar | Arbetsdagar som siffror 1–7 från måndag, Arbetstimmar per dag |

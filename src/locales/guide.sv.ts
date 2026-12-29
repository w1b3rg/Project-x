export const duration = 292.5;
export const chapters = [
  {
    title: "Skapa ett projekt",
    at: 0.0,
    steps: [
      {
        at: 0.0,
        text: "Vi ska planera en ny monteringscell i Project X. Vi börjar med att välja Skapa nytt projekt.",
      },
      {
        at: 6.5,
        text: "Ge projektet ett namn. Här börjar vi den fjärde januari och vill vara klara den tjugonde.",
      },
      {
        at: 12.167,
        text: "Önskat slut är vårt mål. Om arbetet tar längre tid ligger målet kvar, så att vi ser förseningen.",
      },
      {
        at: 18.5,
        text: "Välj arbetsdagar i kalendern. Lägg till undantag för helgdagar, semester eller en extra arbetsdag.",
      },
    ],
  },
  {
    title: "Planera faser",
    at: 26.333,
    steps: [
      {
        at: 26.333,
        text: "Klicka på Ny fas. Den första fasen heter Förberedelser och får sitt startdatum från projektet.",
      },
      {
        at: 32.75,
        text: "Vi räknar med fyra arbetsdagar. Ange längden här medan fasen fortfarande saknar aktiviteter.",
      },
      {
        at: 39.917,
        text: "Lägg till fasen Montering. Den börjar automatiskt samma dag som förberedelserna slutar.",
      },
      {
        at: 46.667,
        text: "Vill du hålla isär faserna? Välj Nästa arbetsdag. Nu flyttas monteringen från torsdag till fredag.",
      },
      {
        at: 54.167,
        text: "Kontrollera datumen i summeringen och välj Skapa projekt.",
      },
    ],
  },
  {
    title: "Lägg till aktiviteter",
    at: 58.583,
    steps: [
      {
        at: 58.583,
        text: "I Gantt-schemat finns tabellen till vänster och tidslinjen till höger. Tryck på plustecknet vid Förberedelser.",
      },
      {
        at: 65.917,
        text: "Skriv Ta fram ritning och ange fyra arbetsdagar. Låt startdatumet stå på automatiskt.",
      },
      {
        at: 72.083,
        text: "Tryck på Tillämpa. Nu styr aktivitetens datum fasens längd.",
      },
      {
        at: 77.0,
        text: "Lägg till en aktivitet i samma fas. Vi avsätter tre dagar för att beställa material.",
      },
    ],
  },
  {
    title: "Länka arbeten och milstolpar",
    at: 83.083,
    steps: [
      {
        at: 83.083,
        text: "Vi behöver ritningen innan vi kan beställa. Gå till Föregångare och välj Beroende.",
      },
      {
        at: 88.667,
        text: "Välj Ta fram ritning. Med länken FS börjar beställningen nästa arbetsdag efter att ritningen är klar.",
      },
      {
        at: 95.75,
        text: "Behövs extra väntetid kan du ange en förskjutning i arbetsdagar. Här behåller vi noll.",
      },
      {
        at: 102.25,
        text: "Granska hur slutdatumet påverkas. Bekräfta ändringen för att uppdatera planen.",
      },
      {
        at: 108.083,
        text: "Pilen visar sambandet. Nu lägger vi in fyra dagars arbete för att montera fixturen i nästa fas.",
      },
      {
        at: 115.333,
        text: "Skapa en ny aktivitet för godkänd provkörning. Markera Milstolpe och välj monteringen som föregångare.",
      },
      {
        at: 122.833,
        text: "Diamanten visar en milstolpe. Den markerar ett datum och tar inga arbetsdagar i anspråk.",
      },
    ],
  },
  {
    title: "Anpassa tidslinjen",
    at: 130.167,
    steps: [
      {
        at: 130.167,
        text: "Välj Dag för att se enskilda dagar. Med knappen Visa hela projektet får du tillbaka överblicken.",
      },
      {
        at: 136.5,
        text: "Öppna Stapeltext. Du väljer uppgifter för projekt, faser och aktiviteter var för sig.",
      },
      {
        at: 143.75,
        text: "Vi lägger till startdatum och slutdatum för aktiviteterna. Välj Visa i Gantt.",
      },
      {
        at: 149.333,
        text: "Tryck på texten intill en stapel för att läsa hela innehållet, även på en liten skärm.",
      },
    ],
  },
  {
    title: "Fördela resurser",
    at: 154.75,
    steps: [
      {
        at: 154.75,
        text: "Öppna Resurser och välj Hantera resurser. Lägg till en ny resurs.",
      },
      {
        at: 160.0,
        text: "Här har montören Kim sex timmar tillgängliga per dag. Spara med Tillämpa.",
      },
      {
        at: 165.167,
        text: "Gå tillbaka till schemat och öppna monteringen genom att trycka på stapeln.",
      },
      {
        at: 170.083,
        text: "Ange trettiotvå planerade timmar och kryssa för Kim under Resurser.",
      },
      {
        at: 174.75,
        text: "I resursvyn ser du åtta timmar per dag. Rött visar att det överstiger Kims sex timmar. Planen flyttas inte automatiskt.",
      },
    ],
  },
  {
    title: "Spara basplan och ändra",
    at: 183.667,
    steps: [
      {
        at: 183.667,
        text: "Under Översikt kan du skapa en basplan. Då sparar du datumen som du senare vill jämföra med.",
      },
      {
        at: 190.667,
        text: "Tillbaka i schemat ser du basplanen under staplarna. Slå på Kritisk linje för att se arbeten utan tidsmarginal.",
      },
      {
        at: 198.0,
        text: "Ritningen kräver en extra dag. Dra stapelns högra kant för att ändra längden.",
      },
      {
        at: 203.5,
        text: "Kontrollera vilka aktiviteter som flyttas innan du bekräftar. Jämför de nya datumen med basplanen.",
      },
      {
        at: 210.167,
        text: "Med Ångra kan du ta tillbaka hela ändringen. Gör om återställer den.",
      },
    ],
  },
  {
    title: "Följ upp och sök",
    at: 215.167,
    steps: [
      {
        at: 215.167,
        text: "Öppna ritningen och ange hundra procent. Status ändras automatiskt till Slutförd.",
      },
      {
        at: 221.417,
        text: "I Uppföljning väljer du statusdatum. Det är dagen du vill bedöma planen mot.",
      },
      {
        at: 227.75,
        text: "Ofärdigt arbete som borde ha varit klart visas som försenat. Tryck på antalet för att öppna listan.",
      },
      {
        at: 234.25,
        text: "Välj Alla i snabbfiltret. Med Massredigera kan du sedan ändra flera aktiviteter på en gång.",
      },
      {
        at: 240.333,
        text: "Markera aktiviteterna och det fält du vill ändra. Här ger vi två arbeten hög prioritet.",
      },
      {
        at: 246.583,
        text: "Granska ändringarna innan du tillämpar dem. Använd förstoringsglaset för att söka i hela projektet.",
      },
    ],
  },
  {
    title: "Exportera och öppna igen",
    at: 252.917,
    steps: [
      {
        at: 252.917,
        text: "Öppna Import och export. Projektet finns bara i minnet tills du sparar det i en Excel-fil.",
      },
      {
        at: 259.417,
        text: "Välj Exportera Excel. Kontrollera att filen finns på enheten innan du stänger appen.",
      },
      {
        at: 265.583,
        text: "Spara ny version ger dig en separat kopia. Med Jämför projektfiler kan du granska skillnader mellan två versioner.",
      },
      {
        at: 273.0,
        text: "Vill du dela en läsbar rapport? Välj Exportera PDF. Hela planen följer med, även filtrerade aktiviteter.",
      },
      {
        at: 281.167,
        text: "Nästa gång väljer du Öppna Excel-fil på startsidan. Du kan också släppa filen här.",
      },
      {
        at: 287.0,
        text: "Kontrollera sammanfattningen och tryck på Importera. Nu kan du fortsätta där du slutade.",
      },
    ],
  },
];

export const guide = {
  eyebrow: "Interaktiv videoguide",
  title: "Från idé till färdig plan",
  intro:
    "Följ ett exempel i Project X, från första fasen till en sparad Excel-fil.",
  play: "Spela guiden",
  loading: "Laddar filmen…",
  restart: "Spela från början",
  chapterList: "Kapitel",
  closeQuiz: "Stäng frågan",
  toggleCaptions: "Svensk textning",
  speed: "Uppspelningshastighet",
  narration: "Svensk berättarröst och textning",
  captions: "Svenska",
  quiz: "Testa dig själv",
  resume: "Fortsätt filmen",
  right: "Rätt!",
  wrong: "Inte riktigt.",
  replay: "Spela om kapitlet",
  next: "Nästa kapitel",
  steps: "Steg för steg",
  quick: "Snabbguide i text",
  help: "Välj ett kapitel eller tryck på en mening för att spela upp det steget.",
  error:
    "Filmen kunde inte spelas upp. Du kan läsa alla steg genom att välja ett kapitel.",
  retry: "Försök igen",
  questions: [
    {
      q: "Vad händer med önskat slut om arbetet tar längre tid?",
      options: ["Det flyttas automatiskt", "Det ligger kvar som mål"],
      correct: 1,
      explanation:
        "Beräknat slut följer planen. Du kan se avvikelsen mot målet.",
    },
    {
      q: "En fas slutar på fredag. Hur får du nästa fas att börja på måndag vid vanlig arbetsvecka?",
      options: ["Välj Nästa arbetsdag", "Välj Samma dag"],
      correct: 0,
      explanation: "Nästa arbetsdag hoppar över lediga dagar enligt kalendern.",
    },
    {
      q: "Hur låter du aktiviteten följa fasen igen efter en manuell start?",
      options: ["Ange dagens datum", "Välj Återställ automatiskt"],
      correct: 1,
      explanation:
        "Den manuella startgränsen tas bort. Kalender och beroenden gäller fortfarande.",
    },
    {
      q: "Vilken länk låter beställningen börja arbetsdagen efter att ritningen är klar?",
      options: ["SS", "FS"],
      correct: 1,
      explanation:
        "FS kopplar föregångarens slut till nästa start. SS kopplar ihop två starter.",
    },
    {
      q: "Var väljer du att visa resurser intill aktivitetsstaplarna?",
      options: ["Stapeltext", "Kolumner"],
      correct: 0,
      explanation:
        "Välj Resurser under Aktiviteter i Stapeltext. Kolumner ändrar tabellen.",
    },
    {
      q: "Kim har sex timmar per dag. Hur mycket saknas per dag för 32 timmar på fyra arbetsdagar?",
      options: ["Två timmar", "Fyra timmar"],
      correct: 0,
      explanation:
        "32 delat med 4 är 8 timmar per dag. Planen behöver justeras manuellt.",
    },
    {
      q: "Vad behöver du skapa före en ändring för att kunna jämföra med ursprungliga datum?",
      options: ["Ett snabbfilter", "En basplan"],
      correct: 1,
      explanation: "Basplanens datum ligger kvar när du ändrar tidsplanen.",
    },
    {
      q: "En ofärdig aktivitet skulle ha slutat den 10:e. Hur visas den vid statusdatum den 11:e?",
      options: ["Försenad", "Slutförd"],
      correct: 0,
      explanation:
        "Statusdatum avgör vad som är försenat. Färdiggraden uppdaterar du själv.",
    },
    {
      q: "Vilken fil behöver du för att kunna fortsätta redigera på en annan dator?",
      options: ["PDF-rapporten", "Excel-filen"],
      correct: 1,
      explanation:
        "Öppna din sparade XLSX-fil och bekräfta importen. PDF är en rapport.",
    },
  ],
};

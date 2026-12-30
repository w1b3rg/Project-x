import metadata from "../package.json" with { type: "json" };
import { test, expect, devices } from "@playwright/test";
const appVersion = metadata.version;
for (const width of [1440, 390, 768, 1024, 1920])
  test("arbetsflöde " + width, async ({ page, context }) => {
    const secret = "PX_TEST_8451",
      errors: string[] = [],
      sent: string[] = [];
    await page.setViewportSize({ width, height: 850 });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    page.on("request", (r) => sent.push(r.url() + (r.postData() || "")));
    page.on("console", (m) => sent.push(m.text()));
    page.on("dialog", (d) => {
      if (d.type() === "alert") errors.push(d.message());
      d.accept();
    });
    const click = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .first()
        .click({ timeout: 12000 });
    await page.goto("./");
    await page.waitForSelector("h1");
    const badge = page.locator(".top .appVersion");
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText("v" + appVersion);
    await page.screenshot({ path: "/tmp/home" + width + ".png" });
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller)
        await new Promise(
          (r) => (navigator.serviceWorker.oncontrollerchange = r),
        );
    });
    if (width === 390) {
      await context.setOffline(true);
      await page.reload();
    }
    await click("Skapa nytt projekt");
    await page.getByLabel("Projektnamn").fill(secret);
    await page.getByLabel("Version", { exact: true }).fill("R3");
    await click("Nästa");
    await click("Nästa");
    await click("Ny fas");
    await page.getByLabel("Fasnamn").fill("Förberedelser");
    await click("Nästa");
    await click("Skapa projekt");
    await expect(badge).toBeVisible();
    await expect(badge).toHaveText("v" + appVersion);
    await page.locator(".top").getByTitle("Hjälp", { exact: true }).click();
    await expect(page.getByRole("dialog").locator("header small")).toHaveText(
      "Appversion " + appVersion,
    );
    await page.keyboard.press("Escape");
    await click("Ny aktivitet");
    await page
      .locator("article")
      .getByLabel("Aktivitet", { exact: true })
      .fill("Ritningar");
    await page.getByLabel(/Arbetsdagar \(/).fill("4");
    await click("Tillämpa");
    await expect(page.locator(".bar:not(.summary)")).toHaveCount(1);
    await click("Ångra");
    await expect(page.locator(".bar")).toHaveCount(0);
    await click("Gör om");
    await page.getByLabel("Zoom", { exact: true }).first().selectOption("38");
    await page.screenshot({ path: "/tmp/plan" + width + ".png" });
    await page.locator(".bar:not(.summary)").click();
    await page.locator("article").getByLabel("Procent").fill("50");
    await click("Tillämpa");
    if (width === 1440) {
      await click("Översikt");
      await click("Skapa basplan");
      await click("Gantt-schema");
    }
    const download = page.waitForEvent("download", { timeout: 20000 });
    await page.locator('[title="Exportera Excel"]').click();
    const file = await download;
    await page.reload();
    await page.locator("input[type=file]").setInputFiles({
      name: "plan.xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      buffer: await (
        await import("node:fs/promises")
      ).readFile((await file.path())!),
    });
    await click("Importera");
    await expect(page.locator(".bar i")).toHaveAttribute("style", /50%/);
    const data = await page.evaluate(async () => {
      const items = [
        location.href,
        JSON.stringify(localStorage),
        JSON.stringify(sessionStorage),
        JSON.stringify(await indexedDB.databases()),
      ];
      for (const k of await caches.keys()) {
        const c = await caches.open(k);
        for (const r of await c.keys())
          items.push(r.url, await (await c.match(r))!.text());
      }
      return items.join("").includes("PX_TEST_8451");
    });
    expect(data).toBe(false);
    expect(sent.join("")).not.toContain(secret);
    expect(errors).toEqual([]);
  });
test("stor plan", async ({ page }) => {
  const t = Date.now();
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles("/tmp/load.xlsx");
  await page.getByText("Importera", { exact: true }).click();
  await page.locator(".line").first().waitFor();
  const loaded = Date.now();
  await page.getByLabel("Zoom", { exact: true }).first().selectOption("7");
  await expect(page.getByLabel("Zoom", { exact: true }).first()).toHaveValue(
    "7",
  );
  const zoom = Date.now();
  await page.locator(".gridbox").evaluate((e) => {
    e.scrollTop = 30000;
    e.scrollLeft = 7200;
  });
  await expect(
    page.getByLabel("Aktivitet T736", { exact: true }),
  ).toBeAttached();
  expect(await page.locator(".line").count()).toBeLessThan(60);
  console.info(
    "Laddning inkl. filval, zoom och scroll (ms)",
    loaded - t,
    zoom - loaded,
    Date.now() - zoom,
  );
  await page.screenshot({ path: "/tmp/load.png" });
});
test("basplan, kedja, konsekvensanalys och ogiltig import", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1550, height: 875 });
  const alerts: string[] = [];
  page.on("dialog", (d) => {
    alerts.push(d.message());
    d.accept();
  });
  await page.goto("./");
  const file = page.locator("input[type=file]");
  await file.setInputFiles("/tmp/check.xlsx");
  await page.getByText("Importera", { exact: true }).click();
  await page.getByLabel("Zoom", { exact: true }).first().selectOption("38");
  await expect(page.locator(".baseline")).toHaveCount(6);
  await page.screenshot({ path: "/tmp/chain.png" });
  const duration = page.getByLabel("Dagar A", { exact: true });
  await duration.fill("5");
  await duration.press("Enter");
  await expect(page.getByText("Konsekvensanalys")).toBeVisible();
  await page.getByText("Avbryt").click();
  await expect(duration).toHaveValue("3");
  await duration.fill("5");
  await duration.press("Enter");
  await page.getByText("Bekräfta ändring").click();
  await expect(duration).toHaveValue("5");
  await page.keyboard.press("Control+z");
  await expect(duration).toHaveValue("3");
  await page.keyboard.press("Control+y");
  await expect(duration).toHaveValue("5");
  await file.setInputFiles({
    name: "bad.xlsx",
    mimeType: "application/octet-stream",
    buffer: Buffer.from("bad"),
  });
  await expect.poll(() => alerts.length).toBe(1);
  await expect(duration).toHaveValue("5");
  await page.getByTitle("Resurser").click();
  await expect(page.getByText(/Åsa/).first()).toBeVisible();
});
test("dragning, länkar, filter och kritisk väg", async ({ page }) => {
  await page.setViewportSize({ width: 1550, height: 875 });
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles("/tmp/check.xlsx");
  await page.getByText("Importera", { exact: true }).click();
  await page.getByLabel("Zoom", { exact: true }).first().selectOption("38");
  const bar = page.locator(".bar:not(.summary)").first();
  const box = (await bar.boundingBox())!;
  const drag = async (x: number, y: number, dx: number, dy: number) => {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y + dy, { steps: 5 });
    await page.mouse.up();
  };
  // A directly moved bar must remain inside its phase, including its end.
  await drag(box.x + 30, box.y + 10, 38 * 3, 0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByLabel("Start A", { exact: true })).toHaveValue(
    "2027-01-04",
  );
  await drag(box.x + 30, box.y + 10, 38, 0);
  await page.getByText("Bekräfta ändring").click();
  await expect(page.getByLabel("Start A", { exact: true })).toHaveValue(
    "2027-01-05",
  );
  await page.getByTitle("Ångra").click();
  await bar.hover();
  const right = (await bar.locator("[data-mode=right]").boundingBox())!;
  await drag(right.x + 2, right.y + 8, 38, 0);
  await page.getByText("Bekräfta ändring").click();
  await expect(page.getByLabel("Dagar A", { exact: true })).toHaveValue("4");
  await page.getByTitle("Ångra").click();
  await bar.hover();
  const left = (await bar.locator("[data-mode=left]").boundingBox())!;
  await drag(left.x + 3, left.y + 8, 38, 0);
  await expect(page.getByLabel("Dagar A", { exact: true })).toHaveValue("2");
  await expect(page.getByLabel("Slut A", { exact: true })).toHaveValue(
    "2027-01-06",
  );
  await page.getByTitle("Ångra").click();
  await bar.hover();
  const percent = (await bar.locator("[data-mode=percent]").boundingBox())!;
  await drag(percent.x + 5, percent.y + 5, 57, 0);
  await expect(page.getByLabel("Procent A", { exact: true })).toHaveValue("50");
  await page.getByTitle("Ångra").click();
  await bar.hover();
  const connector = (await bar.locator("[data-mode=link]").boundingBox())!;
  await drag(connector.x + 5, connector.y + 5, -20, 40);
  await expect(page.locator(".arrows>path")).toHaveCount(2);
  await page.getByText("Kritisk linje", { exact: true }).click();
  await page.getByLabel("Snabbfilter").selectOption("Kritiska");
  await expect(page.locator(".diamond")).toHaveCount(0);
  await expect(page.locator('[title^="Dold koppling"]')).toHaveCount(1);
});

test("pekläge, sökning, manifest och nypzoom", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.skip(browserName !== "chromium", "CDP krävs");
  const ctx = await browser.newContext({ ...devices["iPhone 13"] });
  try {
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.goto(baseURL!);
    const client = await ctx.newCDPSession(page);
    await client.send("Page.enable");
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    const manifest = await client.send("Page.getAppManifest");
    expect(manifest.errors).toEqual([]);
    expect(JSON.parse(manifest.data!).name).toBe("Project X");
    console.log(
      "installability",
      await client.send("Page.getInstallabilityErrors"),
    );
    await page.locator("input[type=file]").setInputFiles("/tmp/check.xlsx");
    await page.getByText("Importera", { exact: true }).tap();
    await page.locator(".bar:not(.summary)").first().tap();
    await page.getByRole("dialog").waitFor({ timeout: 5000 });
    await page.locator("article").getByLabel("Procent").fill("65");
    await page.getByText("Tillämpa", { exact: true }).tap();
    await page.getByTitle("Sök i projektet (Ctrl K)").tap();
    await page.getByPlaceholder(/Aktivitet, ID/).fill("Åsa");
    expect(await page.locator(".reportrow").count()).toBe(1);
    await page.locator(".reportrow").tap();
    expect(
      await page.locator("article").getByLabel("Procent").inputValue(),
    ).toBe("65");
    await page.getByTitle("Stäng", { exact: true }).tap();
    const zoom = page.getByLabel("Zoom", { exact: true }).first();
    const before = await zoom.inputValue();
    await client.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [
        { x: 210, y: 350 },
        { x: 280, y: 350 },
      ],
    });
    for (let i = 1; i <= 5; i++)
      await client.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          { x: 210 - i * 6, y: 350 },
          { x: 280 + i * 6, y: 350 },
        ],
      });
    await client.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });

    await expect.poll(() => zoom.inputValue()).not.toBe(before);
    expect(errors).toEqual([]);
  } finally {
    await ctx.close();
  }
});
test("automatisk fasplan från projektstart och arbete i Gantt", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 940 });
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Skapa nytt projekt");
  await page.getByLabel("Projektnamn").fill("NPI");
  await page.getByLabel("Projektstart", { exact: true }).fill("2027-01-01");
  await click("Nästa");
  await click("Nästa");
  await click("Ny fas");
  const starts = page.getByLabel(/^Startdatum/);
  await expect(starts.first()).toHaveValue("2027-01-01");
  await page
    .getByLabel(/^Slutdatum/)
    .first()
    .fill("2027-01-05");
  await click("Ny fas");
  await expect(starts.nth(1)).toHaveValue("2027-01-05");
  await page.screenshot({ path: "/tmp/px-wizard.png" });
  await click("1. Grundinformation");
  await page.getByLabel("Projektstart", { exact: true }).fill("2027-01-04");
  await click("3. Faser");
  await expect(starts.first()).toHaveValue("2027-01-04");
  await expect(starts.nth(1)).toHaveValue("2027-01-06");
  await click("Nästa");
  await click("Skapa projekt");
  await page.getByTitle("Lägg till i Fas 1", { exact: true }).click();
  await expect(starts.first()).toHaveValue("2027-01-04");
  await page.getByLabel("Aktivitet", { exact: true }).fill("Specifikation");
  await page.getByLabel(/Arbetsdagar \(/).fill("5");
  await click("Tillämpa");
  await expect(page.locator(".phase").nth(1)).toContainText("2027-01-08");
  await page.getByTitle("Lägg till i Fas 2", { exact: true }).click();
  await expect(starts.first()).toHaveValue("2027-01-08");
  await page.getByLabel("Aktivitet", { exact: true }).fill("Kontroll");
  await click("Tillämpa");
  await page.getByTitle("Inställningar", { exact: true }).click();
  await page.getByLabel("Projektstart", { exact: true }).fill("2027-01-11");
  await click("3. Faser");
  await expect(starts.nth(1)).toHaveValue("2027-01-15");
  await starts.nth(1).fill("2027-01-22");
  await expect(starts.nth(1)).toHaveValue("2027-01-22");
  await click("Återställ automatiskt");
  await expect(starts.nth(1)).toHaveValue("2027-01-15");
  await click("Tillämpa");
  await click("Bekräfta ändring");
  await expect(page.locator(".phase").nth(1)).toContainText("2027-01-15");
  await click("Översikt");
  const asOf = page.getByLabel("Statusdatum", { exact: true });
  await asOf.fill("2027-01-20");
  await expect(
    page.locator(".metrics button").filter({ hasText: "Försenade" }),
  ).toContainText("2");
  await click("Följ dagens datum");
  await expect(page.getByText("Följ dagens datum")).toHaveCount(0);
  const dl = page.waitForEvent("download");
  await page.getByTitle("Exportera Excel", { exact: true }).click();
  const file = await dl;
  const buffer = await (
    await import("node:fs/promises")
  ).readFile((await file.path())!);
  page.on("dialog", (d) => d.accept());
  await page.reload();
  await page.locator("input[type=file]").setInputFiles({
    name: "prov.xlsx",
    mimeType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    buffer,
  });
  await click("Importera");
  await expect(page.locator(".phase").nth(1)).toContainText("2027-01-15");
  await click("Faser");
  await page.getByLabel("Start för nästa fas").selectOption("Nästa arbetsdag");
  await expect(starts.nth(1)).toHaveValue("2027-01-18");
});
test("stapelval, massredigering, ångra, PDF offline och jämförelse", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 1500, height: 890 });
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await page.locator("input[type=file]").setInputFiles("/tmp/check.xlsx");
  await click("Importera");
  await click("Stapeltext");
  await page.getByLabel("Aktiviteter Startdatum").check();
  await page.getByLabel("Aktiviteter Slutdatum").check();
  await click("Visa i Gantt");
  await expect(page.locator('[data-id="A"] .barCaption')).toContainText(
    "Åsa · 2027-01-04 · 2027-01-06",
  );
  await page.locator(".projectBar").click();
  await page.getByLabel("Projekt Resurser").check();
  await click("Visa i Gantt");
  await page.locator(".projectTrack .barCaption").click();
  await expect(page.getByRole("dialog")).toContainText("Åsa");
  await click("Klar");
  await click("Massredigera");
  await click("Markera alla (4)");
  await page
    .getByRole("dialog")
    .getByLabel("Ansvarig", { exact: true })
    .check();
  await page.getByLabel("Ny ansvarig").fill("Linnea");
  await click("Granska ändringar");
  await click("Tillämpa på 4");
  await expect(page.getByLabel("Ansvarig D")).toHaveValue("Linnea");
  await click("Ångra");
  await expect(page.getByLabel("Ansvarig D")).toHaveValue("");
  await click("Gör om");
  await click("PDF");
  await click("Ändra fält");
  await page.getByLabel("Aktiviteter Beskrivning").check();
  await click("Tillbaka till PDF");
  const dl = page.waitForEvent("download");
  await click("Ladda ner PDF");
  const bytes = await (
    await import("node:fs/promises")
  ).readFile((await (await dl).path())!);
  expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
  await page.getByTitle("Import och export").click();
  await click("Jämför projektfiler");
  const dialog = page.getByRole("dialog");
  await dialog
    .locator("input[type=file]")
    .nth(1)
    .setInputFiles("/tmp/check.xlsx");
  await expect(dialog.getByText("4 skillnader")).toBeVisible();
  await dialog
    .locator("input[type=file]")
    .first()
    .setInputFiles("/tmp/check.xlsx");
  await expect(dialog.getByText("0 skillnader")).toBeVisible();
  await click("Klar");
  await page.getByTitle("Gantt-schema").click();
  await expect(page.getByLabel("Ansvarig D")).toHaveValue("Linnea");
});
for (const profile of ["iPhone 13", "iPad (gen 11) landscape", "Pixel 7"]) {
  test(
    "pekskärm och filretur " + profile,
    async ({ browser, browserName, baseURL }) => {
      test.skip(
        browserName === "firefox",
        "Playwright Firefox saknar mobilprofil",
      );
      const ctx = await browser.newContext({
        ...devices[profile],
        locale: "sv-SE",
      });
      try {
        const page = await ctx.newPage();
        const errors: string[] = [];
        page.on("pageerror", (err) => errors.push(err.message));
        page.on("dialog", (d) => d.accept());
        await page.goto(baseURL!);
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await ctx.setOffline(true);
        await page.reload();
        const input = page.locator("input[type=file]");
        const tap = (name: string) =>
          page
            .getByRole("button", { name, exact: true })
            .first()
            .tap({ timeout: 8000 });
        await input.setInputFiles("/tmp/check.xlsx");
        await tap("Importera");
        await tap("Stapeltext");
        await page.getByLabel("Aktiviteter Startdatum").check();
        await page.screenshot({ path: "/tmp/px-labels-" + profile + ".png" });
        await tap("Visa i Gantt");
        await page.locator('[data-id="A"] .bar').tap();
        const percent = page.locator("article").getByLabel("Procent");
        await percent.fill("41");
        await tap("Tillämpa");
        const dl = page.waitForEvent("download", { timeout: 15000 });
        await page.getByTitle("Exportera Excel", { exact: true }).tap();
        const file = await dl;
        await page.reload();
        await input.setInputFiles({
          name: "arbete.xlsx",
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          buffer: await (
            await import("node:fs/promises")
          ).readFile((await file.path())!),
        });
        await tap("Importera");
        await page.locator('[data-id="A"] .bar').tap();
        await expect(percent).toHaveValue("41");
        await page.getByTitle("Stäng", { exact: true }).tap();
        await tap("PDF");
        const pdf = page.waitForEvent("download");
        await tap("Ladda ner PDF");
        expect((await pdf).suggestedFilename()).toMatch(/\.pdf$/);
        expect(errors).toEqual([]);
      } finally {
        await ctx.close();
      }
    },
  );
}
test("Fasdatum begränsas av projektets önskade slut", async ({ page }) => {
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Skapa nytt projekt");
  await page.getByLabel("Projektnamn").fill("Datumgräns");
  await page.getByLabel("Projektstart", { exact: true }).fill("2027-01-04");
  const target = page.getByLabel("Önskat slut", { exact: true });
  await target.fill("2027-01-12");
  await click("3. Faser");
  await click("Ny fas");
  const phase = page.locator(".phaseForm").first();
  const start = phase.getByLabel(/^Startdatum/);
  const end = phase.getByLabel(/^Slutdatum/);
  const goal = phase.getByLabel("Önskat slut", { exact: true });
  await phase.locator("summary").click();
  for (const field of [start, end, goal]) {
    await expect(field).toHaveAttribute("max", "2027-01-12");
    const previous = await field.inputValue();
    await field.fill("2027-01-13");
    await expect(field).toHaveValue(previous);
    await expect(page.getByRole("alert")).toContainText("2027-01-12");
    await field.fill("2027-01-12");
    await expect(field).toHaveValue("2027-01-12");
    await expect(field).toHaveJSProperty("validationMessage", "");
  }
  await click("Återställ automatiskt");
  await end.fill("2027-01-12");
  await click("Ny fas");
  await expect(
    page
      .locator(".phaseForm")
      .last()
      .getByLabel(/^Startdatum/),
  ).toHaveAttribute("max", "2027-01-12");
  await click("1. Grundinformation");
  await target.fill("2027-01-11");
  await click("3. Faser");
  await expect(end).toHaveAttribute("max", "2027-01-11");
  await expect(end).toHaveValue("2027-01-12");
  await expect(phase.locator(".validation")).toContainText("2027-01-11");
  await click("1. Grundinformation");
  await target.fill("");
  await click("3. Faser");
  await end.fill("2027-01-14");
  await expect(end).toHaveValue("2027-01-14");
  await click("Nästa");
  await click("Skapa projekt");
  await page.getByTitle("Inställningar", { exact: true }).click();
  await target.fill("2027-01-15");
  await click("3. Faser");
  await expect(start).toHaveAttribute("max", "2027-01-15");
  await expect(end).toHaveAttribute("max", "2027-01-15");
  await end.fill("2027-01-18");
  await expect(end).toHaveValue("2027-01-14");
  await end.fill("2027-01-15");
  await click("Tillämpa");
  await expect(page.locator(".phase").first()).toContainText("2027-01-15");
});
test("Aktivitetsdatum begränsas av fas och projekt även vid fasbyte och massredigering", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await click("Skapa nytt projekt");
  await page.getByLabel("Projektnamn").fill("Datumintervall");
  await page.getByLabel("Projektstart", { exact: true }).fill("2027-01-04");
  await page.getByLabel("Önskat slut", { exact: true }).fill("2027-01-15");
  await click("3. Faser");
  await click("Ny fas");
  const start = page.getByLabel(/^Startdatum/).first();
  await expect(start).toHaveAttribute("min", "2027-01-04");
  await start.fill("2027-01-06");
  await page.getByLabel(/^Slutdatum/).fill("2027-01-12");
  await click("Ny fas");
  await click("Nästa");
  await click("Skapa projekt");
  await page.getByTitle("Lägg till i Fas 1", { exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Aktivitet", { exact: true }).fill("Kontroll");
  const fields = dialog.locator("input[type=date]");
  await expect(fields).toHaveCount(6);
  for (const field of await fields.all()) {
    await expect(field).toHaveAttribute("min", "2027-01-06");
    await expect(field).toHaveAttribute("max", "2027-01-12");
    const previous = await field.inputValue();
    for (const bad of ["2027-01-05", "2027-01-13"]) {
      await field.fill(bad);
      await expect(field).toHaveValue(previous);
      await expect(page.getByRole("alert")).toContainText(
        "2027-01-06 – 2027-01-12",
      );
    }
  }
  await start.fill("2027-01-08");
  const selectPhase = dialog.getByRole("combobox", {
    name: "Fas",
    exact: true,
  });
  await selectPhase.selectOption({ label: "Fas 2" });
  await expect(start).toHaveAttribute("min", "2027-01-12");
  await expect(start).toHaveAttribute("max", "2027-01-15");
  await click("Tillämpa");
  await expect(dialog.getByRole("alert")).toContainText(
    "2027-01-12 – 2027-01-15",
  );
  await selectPhase.selectOption({ label: "Fas 1" });
  await click("Återställ automatiskt");
  await click("Tillämpa");
  await page.getByTitle("Lägg till i Fas 1", { exact: true }).click();
  await expect(start).toHaveAttribute("max", "2027-01-12");
  await dialog.getByLabel("Aktivitet", { exact: true }).fill("Leverans");
  await start.fill("2027-01-12");
  await click("Tillämpa");
  await click("Bekräfta ändring");
  const startCell = page.getByLabel("Start Leverans", { exact: true });
  await expect(startCell).toHaveValue("2027-01-12");
  const warnings: string[] = [];
  page.on("dialog", (d) => {
    warnings.push(d.message());
    d.accept();
  });
  await startCell.fill("2027-01-13");
  await startCell.press("Enter");
  await expect(startCell).toHaveValue("2027-01-12");
  expect(warnings[0]).toContain("2027-01-06 – 2027-01-12");
  await click("Massredigera");
  await click("Markera alla (2)");
  await dialog.getByLabel("Önskad start", { exact: true }).check();
  const bulk = dialog.getByLabel("Ny önskad start", { exact: true });
  await expect(bulk).toHaveAttribute("min", "2027-01-06");
  await expect(bulk).toHaveAttribute("max", "2027-01-12");
  await bulk.fill("2027-01-04");
  await expect(bulk).toHaveValue("");
  await expect(dialog.getByRole("alert")).toContainText(
    "2027-01-06 – 2027-01-12",
  );
});

for (const width of [1440, 390])
  test(
    "Tid och kostnad, rapportering och Excel " + width,
    async ({ page, context }) => {
      await page.setViewportSize({ width, height: 870 });
      page.setDefaultTimeout(11000);
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("dialog", (d) => {
        if (d.type() === "alert") errors.push(d.message());
        d.accept();
      });
      const click = (name: string) =>
        page.getByRole("button", { name, exact: true }).first().click();
      const nav = async () => {
        if (width === 390)
          await page.getByTitle("Meny", { exact: true }).click();
        await page.getByTitle("Tid och kostnad", { exact: true }).click();
      };
      await page.goto("./");
      await page.waitForSelector("h1");
      if (width === 390) {
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        await context.setOffline(true);
        await page.reload();
      }
      await click("Skapa nytt projekt");
      await page.getByLabel("Projektnamn").fill("Monteringscell");
      await click("3. Faser");
      await click("Ny fas");
      await page.getByLabel("Fasnamn").fill("Förberedelser");
      await click("Nästa");
      await click("Skapa projekt");
      await nav();
      const dialog = page.getByRole("dialog");
      await click("Hantera resurser");
      await click("+ Ny resurs");
      await dialog.getByLabel("Namn", { exact: true }).fill("Kim");
      const rates = dialog.getByLabel("Timkostnad (kr/h)");
      await rates.first().fill("-7");
      await click("Tillämpa");
      await expect(dialog.getByRole("alert")).toContainText("kr/h");
      await rates.first().fill("600,50");
      await click("+ Ny resurs");
      await dialog.getByLabel("Namn", { exact: true }).last().fill("Alex");
      await click("Tillämpa");
      await click("Ny aktivitet");
      await dialog
        .getByLabel("Aktivitet", { exact: true })
        .fill("Ta fram ritning");
      await dialog.getByLabel("Kim", { exact: true }).check();
      await dialog.getByLabel("Alex", { exact: true }).check();
      await dialog.getByLabel("Planerade timmar").fill("8");
      await click("Tillämpa");
      const row = page.locator(".costTask").first();
      const overview = page.locator(".costOverview");
      await expect(row).toContainText("Pris saknas");
      await expect(overview).toContainText("2 402 kr*");
      await expect(page.locator(".costWarning")).toContainText("4 h");
      await click("Hantera resurser");
      await rates.last().fill("399,50");
      await click("Tillämpa");
      await expect(page.locator(".costWarning")).toHaveCount(0);
      await expect(overview).toContainText("4 000 kr");
      await click("Rapportera tid");
      const estimate = dialog.getByLabel("Uppskattade timmar");
      await estimate.fill("4");
      await expect(dialog).toContainText("2 000 kr");
      await dialog
        .getByRole("button", { name: /Använd planerade arbetsdagar/ })
        .click();
      await expect(estimate).toHaveValue("8");
      const added = dialog.getByLabel("Timmar att lägga till");
      await added.fill("-1");
      await expect(dialog.getByRole("alert")).toBeVisible();
      await expect(
        dialog.getByRole("button", { name: "Tillämpa rapport" }),
      ).toBeDisabled();
      await added.fill("2,5");
      await expect(dialog).toContainText("1 250 kr");
      await page.screenshot({ path: "/tmp/px-time-" + width + ".png" });
      await click("Tillämpa rapport");
      await click("Rapportera tid");
      await added.fill("1.5");
      await click("Tillämpa rapport");
      await expect(row).toContainText("2 000 kr");
      await page.getByTitle("Ångra", { exact: true }).click();
      await expect(row).toContainText("1 250 kr");
      await page.getByTitle("Gör om", { exact: true }).click();
      await click("Rapportera tid");
      await click("Ange totalt utfall");
      await dialog.getByLabel("Totalt arbetade timmar").fill("9");
      await click("Tillämpa rapport");
      await expect(overview).toContainText("+500 kr");
      await expect(row).toContainText("4 500 kr");
      await page.screenshot({ path: "/tmp/px-cost-" + width + ".png" });
      expect(
        await page
          .locator(".costPage")
          .evaluate((e) => e.scrollWidth <= e.clientWidth),
      ).toBe(true);
      const filter = page.getByLabel("Sök aktivitet eller resurs");
      await filter.fill("Ingen träff");
      await expect(row).toHaveCount(0);
      await expect(overview).toContainText("4 500 kr");
      await filter.fill("Alex");
      await expect(row).toContainText("Ta fram ritning");
      await click("Ta fram ritning");
      await expect(dialog.getByLabel("Faktiska timmar")).toHaveValue("9");
      await expect(dialog.getByLabel("Procent")).toHaveValue("0");
      await click("Avbryt");
      const dl = page.waitForEvent("download");
      await page.getByTitle("Exportera Excel", { exact: true }).click();
      const book = await dl;
      await page.reload();
      await page.locator("input[type=file]").setInputFiles({
        name: "tid.xlsx",
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: await (
          await import("node:fs/promises")
        ).readFile((await book.path())!),
      });
      await click("Importera");
      await nav();
      await expect(row).toContainText("4 500 kr");
      await expect(overview).toContainText("4 000 kr");
      await click("Ta fram ritning");
      await click("Duplicera");
      await expect(page.locator(".costTask")).toHaveCount(2);
      await expect(overview).toContainText("8 000 kr");
      await expect(overview).toContainText("4 500 kr");
      await expect(page.locator(".costTask").last()).toContainText("0 h");
      expect(errors).toEqual([]);
    },
  );

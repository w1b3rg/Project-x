import { test, expect } from "@playwright/test";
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
    await click("Nästa");
    await click("Nästa");
    await click("Ny fas");
    await page.getByLabel("Fasnamn").fill("Förberedelser");
    await click("Nästa");
    await click("Skapa projekt");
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
    await page
      .locator("input[type=file]")
      .setInputFiles({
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
  await expect(page.getByLabel("Slut A", { exact: true })).toHaveValue("2027-01-06");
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

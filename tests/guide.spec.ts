import { test, expect } from "@playwright/test";

// Hosted Linux runners include Chrome with the MP4 codecs.
if (process.env.CI && !process.env.ENGINE) test.use({ channel: "chrome" });

test.describe("Videoguide", () => {
  for (const width of [1440, 390]) {
    test(
      "kapitel, svensk textning och frågor " + width,
      async ({ page, context }) => {
        await page.setViewportSize({ width, height: 850 });
        await page.goto("./");
        await page.waitForSelector("h1");
        await page.evaluate(async () => {
          await navigator.serviceWorker.ready;
        });
        if (width === 390) {
          await context.setOffline(true);
          await page.reload();
          const ranges = await page.evaluate(async () =>
            Promise.all(
              ["0-1", "-2", "99999999-"].map(async (range) => {
                const response = await fetch("./guide-sv.mp4", {
                  headers: { Range: "bytes=" + range },
                });
                return [
                  response.status,
                  (await response.arrayBuffer()).byteLength,
                ];
              }),
            ),
          );
          expect(ranges).toEqual([
            [206, 2],
            [206, 2],
            [416, 0],
          ]);
        } else {
          await page
            .locator("input[type=file]")
            .setInputFiles("/tmp/check.xlsx");
          await page.getByText("Importera", { exact: true }).click();
          await expect(
            page.getByText("Övning", { exact: true }).first(),
          ).toBeVisible();
        }
        await page
          .locator("header")
          .getByTitle("Hjälp", { exact: true })
          .click();
        const video = page.locator("video");
        const time = () =>
          video.evaluate((v) => (v as HTMLVideoElement).currentTime);
        const chapters = page.locator(".chapters button");
        await expect(chapters).toHaveCount(9);
        await page.locator(".cover button").click();
        await expect.poll(time).toBeGreaterThan(0.1);
        expect(
          await video.evaluate((v) => (v as HTMLVideoElement).duration),
        ).toBeCloseTo(292.5, 0);
        const cc = page.getByTitle("Svensk textning");
        if ((await cc.getAttribute("aria-pressed")) !== "true")
          await cc.click();
        await expect(cc).toHaveAttribute("aria-pressed", "true");
        await chapters.nth(3).click();
        await expect.poll(time).toBeGreaterThan(83);
        await expect
          .poll(() =>
            video.evaluate(
              (v) => (v as HTMLVideoElement).textTracks[0].activeCues?.length,
            ),
          )
          .toBe(1);
        await page.getByText("Testa dig själv", { exact: true }).click();
        await expect(video).toHaveJSProperty("paused", true);
        await page
          .locator(".practice")
          .getByText("SS", { exact: true })
          .click();
        await expect(page.locator(".practice p")).toContainText("Inte riktigt");
        await page
          .locator(".practice")
          .getByText("FS", { exact: true })
          .click();
        await expect(page.locator(".practice p")).toContainText("Rätt!");
        await page.getByText("Fortsätt filmen").click();
        await expect(video).toHaveJSProperty("paused", false);
        await page.getByLabel("Uppspelningshastighet").selectOption("1.5");
        await expect(video).toHaveJSProperty("playbackRate", 1.5);
        await page.getByTitle("Nästa kapitel").click();
        await expect(chapters.nth(4)).toHaveAttribute("aria-current", "step");
        await chapters.last().click();
        await page.locator(".steps summary").click();
        await page.locator(".steps button").last().click();
        await expect.poll(time).toBeGreaterThanOrEqual(286.99);
        await page.getByTitle("Spela om kapitlet").click();
        await expect.poll(time).toBeLessThan(260);
        await page.locator(".quickHelp summary").click();
        await expect(page.locator(".quickHelp h3").first()).toBeVisible();
        const element = await video.elementHandle();
        await page.keyboard.press("Escape");
        await expect(video).toHaveCount(0);
        await expect
          .poll(() => element!.evaluate((v) => (v as HTMLVideoElement).paused))
          .toBe(true);
        if (width === 1440)
          await expect(
            page.getByText("Övning", { exact: true }).first(),
          ).toBeVisible();
      },
    );
  }
});

test("Videoguide kan gå offline under första uppspelningen", async ({
  page,
  context,
}) => {
  // Deterministically start the film before the first installation.
  await page.addInitScript(() => {
    const workers = navigator.serviceWorker;
    const register = workers.register.bind(workers);
    workers.register = async (...args) => {
      await new Promise<void>((resolve) =>
        window.addEventListener("install-guide", () => resolve(), {
          once: true,
        }),
      );
      return register(...args);
    };
  });
  await page.goto("./");
  await page.getByTitle("Hjälp", { exact: true }).click();
  await page.locator(".cover button").click();
  const video = page.locator("video");
  const time = () => video.evaluate((v) => (v as HTMLVideoElement).currentTime);
  await expect.poll(time).toBeGreaterThan(0.5);
  await page.evaluate(async () => {
    const workers = navigator.serviceWorker;
    const controlled = new Promise<void>((resolve) =>
      workers.addEventListener("controllerchange", () => resolve(), {
        once: true,
      }),
    );
    window.dispatchEvent(new Event("install-guide"));
    await controlled;
  });
  await context.setOffline(true);
  await expect.poll(time).toBeGreaterThan(1);
  await page.locator(".chapters button").last().click();
  await expect.poll(time).toBeGreaterThan(253.1);
  await page.locator(".chapters button").first().click();
  await expect.poll(time).toBeLessThan(5);
  await expect(video).toHaveJSProperty("paused", false);
});

import { test, expect, type Page, type TestInfo } from "@playwright/test";
import { coverage, readyIds } from "../../stories/catalogue";
import { verifyStoryCoverage } from "../../tools/coverage";

async function open(page: Page, info: TestInfo, id: string) {
  const theme = info.project.name.endsWith("dark") ? "dark" : "light";
  await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};palette:patrol`);
  await expect(page.locator("#preview-stage")).toHaveAttribute("data-scenario", id);
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

test.beforeEach(async ({ page, context }) => {
  expect(context.browser()?.version()).toBe("151.0.7922.34");
  page.on("pageerror", (error) => {
    throw error;
  });
  await context.route("**/*", async (route) => {
    expect(new URL(route.request().url()).origin).toBe("http://127.0.0.1:5193");
    await route.continue();
  });
});
test.afterEach(async ({ page }) => {
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual([]);
  expect(await page.evaluate(() => "enduragentAuth" in window)).toBe(false);
});
async function tokenColor(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}
async function timelineChecks(page: Page, id: string) {
  const stage = page.locator("#preview-stage");
  if (id.endsWith("dividers")) {
    const day = stage.getByRole("separator", { name: "Today · Thu 10 Dec" });
    await expect(day.locator("span").nth(1)).toHaveCSS("font-size", "12px");
    await expect(day.locator("span").nth(1)).toHaveCSS("font-weight", "500");
    await expect(day.locator("span").first()).toHaveCSS("height", "1px");
    const week = stage.getByRole("separator", { name: "Week 2 · 7–13 Dec" });
    await expect(week).toHaveCSS("border-top-width", "1px");
    await expect(week).toHaveCSS("padding-top", "10px");
    await expect(week.locator("span").first()).toHaveCSS("text-transform", "uppercase");
    await expect(week.locator("span").first()).toHaveCSS("letter-spacing", "0.3px");
    await expect(week.locator("span").first()).toHaveCSS(
      "color",
      await tokenColor(page, "--ink-2"),
    );
  }
  if (id.endsWith("status")) {
    await expect(stage.getByRole("status")).toHaveCount(3);
    const retry = stage.getByRole("button", { name: "Try again" });
    await expect(retry).toHaveCSS("height", "28px");
    await expect(retry).toHaveCSS("font-size", "12px");
  }
  if (id.endsWith("jump-and-receipts")) {
    const pill = stage.getByRole("button", { name: "Jump to latest" });
    await expect(pill).toHaveCSS("height", "32px");
    await expect(pill).toHaveCSS("border-radius", "9999px");
    await expect(pill).toHaveCSS("background-color", await tokenColor(page, "--surface"));
    expect(await pill.evaluate((element) => getComputedStyle(element).boxShadow)).not.toBe("none");
    const dot = stage
      .getByText("Riding as planned · Long ride, 1 h 40 min")
      .locator("..")
      .locator("span")
      .first();
    await expect(dot).toHaveCSS("width", "7px");
    await expect(dot).toHaveCSS("background-color", await tokenColor(page, "--ok"));
  }
  if (id.endsWith("find")) {
    const bar = stage.getByRole("search");
    await expect(bar).toHaveCSS("height", "52px");
    const field = bar.getByRole("textbox", { name: "Search your conversation" });
    const counter = bar.getByRole("status");
    await field.focus();
    await expect(field.locator("..")).toHaveCSS(
      "border-top-color",
      await tokenColor(page, "--brand"),
    );
    await expect(counter).toHaveText("2 of 9");
    await page.keyboard.press("Enter");
    await expect(counter).toHaveText("3 of 9");
    await page.keyboard.press("Shift+Enter");
    await expect(counter).toHaveText("2 of 9");
    await field.fill("");
    await expect(bar.getByRole("button", { name: "Next match" })).toBeDisabled();
    await expect(bar.getByRole("button", { name: "Done" })).toHaveCSS("height", "32px");
  }
  if (id.endsWith("jump-to-date")) {
    const grid = stage.getByRole("grid", { name: "December 1998" });
    const selected = grid.getByRole("button", { name: "3 December, has messages" });
    await expect(selected).toHaveCSS("height", "36px");
    await expect(selected).toHaveCSS("background-color", await tokenColor(page, "--brand-soft"));
    await expect(stage.getByRole("button", { name: "Next month" })).toBeDisabled();
    await grid.getByRole("button", { name: "11 December" }).click({ force: true });
    await expect(selected.locator("..")).toHaveAttribute("aria-selected", "true");
    await selected.focus();
    await page.keyboard.press("ArrowRight");
    await expect(grid.getByRole("button", { name: "4 December, has messages" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      grid.getByRole("button", { name: "4 December, has messages" }).locator(".."),
    ).toHaveAttribute("aria-selected", "true");
  }
  if (id.endsWith("card-rows")) {
    const facts = stage.locator('[data-slot="facts-row"]');
    await expect(facts.nth(0).getByRole("term")).toHaveCount(4);
    await expect(facts.nth(1).getByRole("term")).toHaveCount(3);
    await expect(facts.nth(0).getByRole("definition").first()).toHaveCSS("font-size", "14px");
    await expect(facts.nth(0).getByRole("definition").first()).toHaveCSS("font-weight", "600");
    const primary = stage.getByRole("button", { name: "Ride as planned" });
    await expect(primary).toHaveCSS("height", "32px");
    await expect(primary).toHaveCSS("background-color", await tokenColor(page, "--brand"));
    await expect(stage.getByRole("button", { name: "Not now" })).toBeDisabled();
  }
}
for (const id of readyIds)
  test(`${id} renders`, async ({ page }, info) => {
    await open(page, info, id);
    if (id.startsWith("shared-select")) {
      await expect(page.getByRole("combobox", { name: "Training day" })).toBeVisible();
      if (id.endsWith("disabled")) await expect(page.getByRole("combobox")).toBeDisabled();
    } else if (id.startsWith("shared-inline")) {
      await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
      if (id.endsWith("busy"))
        await expect(page.getByRole("button", { name: "Cancel", exact: true })).toBeDisabled();
      if (id.endsWith("disabled"))
        await expect(
          page.getByRole("button", { name: "Remove all credentials", exact: true }),
        ).toBeDisabled();
    }
    if (id.startsWith("shared-select") || id.startsWith("shared-inline"))
      await expect(page.locator("#preview-stage")).toHaveScreenshot(`${id}.png`);
    else {
      if (id.endsWith("dialogs")) {
        await page.getByRole("button", { name: "Open dialog" }).click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("button", { name: "Open dialog" })).toBeFocused();
      }
      if (id.endsWith("popovers")) {
        await page.getByRole("button", { name: "Open popover" }).click();
        await expect(page.locator('[data-slot="popover-content"]')).toBeVisible();
        await page.keyboard.press("Escape");
      }
      if (id.startsWith("shared-info-tooltip")) {
        const trigger = page.locator('[data-slot="info-tooltip-trigger"]');
        const content = page.locator('[data-slot="info-tooltip-content"]');
        await trigger.hover();
        await expect(content).toBeVisible();
        await page.mouse.move(0, 0);
        await expect(content).toHaveCount(0);
        await page.locator("#preview-stage").click({ position: { x: 4, y: 4 } });
        await page.keyboard.press("Tab");
        await expect(trigger).toBeFocused();
        await expect(content).toBeVisible();
        if (id.endsWith("default")) {
          await page.keyboard.press("Enter");
          await expect(content).toBeVisible();
          await page.keyboard.press("Escape");
          await expect(content).toHaveCount(0);
          await expect(trigger).toBeFocused();
          await trigger.hover();
          await expect(content).toBeVisible();
          await page.waitForTimeout(600);
          await trigger.click();
          await page.mouse.move(0, 0);
          await expect(content).toBeVisible();
          await expect(trigger).toBeFocused();
          await trigger.click();
          await page.mouse.move(0, 0);
          await expect(content).toHaveCount(0);
        } else {
          await page.keyboard.press("Tab");
          await expect(page.getByRole("link", { name: "How to get those rides" })).toBeFocused();
          await page.keyboard.press("Escape");
          await expect(content).toHaveCount(0);
          await expect(trigger).toBeFocused();
          await trigger.click();
          await expect(page).toHaveURL(/#hidden-rides$/);
          await expect(content).toHaveCount(0);
          await page.mouse.move(0, 0);
        }
        await trigger.hover();
        await expect(content).toHaveCSS("width", "252px");
        await expect(content).toHaveCSS("border-radius", "6px");
        await expect(content).toHaveCSS("font-size", "12px");
        if (id.endsWith("link-trigger")) expect((await content.boundingBox())?.x).toBe(8);
      }
      if (id.startsWith("shared-timeline")) await timelineChecks(page, id);
      await info.attach("representative", {
        body: await page.locator("#preview-stage").screenshot(),
        contentType: "image/png",
      });
    }
  });
test("Select icon inset and keyboard focus", async ({ page }, info) => {
  await open(page, info, "shared-select--default");
  const trigger = page.getByRole("combobox");
  await expect(trigger.locator("svg")).toHaveCount(1);
  const inset = await trigger.evaluate((element) => {
    const icon = element.querySelector("svg");
    if (!icon) throw Error("Missing icon");
    const style = getComputedStyle(element);
    return {
      actual: element.getBoundingClientRect().right - icon.getBoundingClientRect().right,
      expected: parseFloat(style.paddingRight) + parseFloat(style.borderRightWidth),
    };
  });
  expect(inset.actual).toBeCloseTo(inset.expected, 1);
  await expect(trigger).toHaveScreenshot("select.png");
  await trigger.press("ArrowDown");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
});
test("Confirmation Cancel focus and action order", async ({ page }, info) => {
  await open(page, info, "shared-inline-confirmation--default");
  const cancel = page.getByRole("button", { name: "Cancel", exact: true });
  await expect(cancel).toBeFocused();
  const buttons = page.locator("[data-inline-confirmation] button");
  expect(await buttons.allTextContents()).toEqual(["Cancel", "Remove all credentials"]);
  const left = await buttons.nth(0).boundingBox();
  const right = await buttons.nth(1).boundingBox();
  if (!left || !right) throw Error("Missing actions");
  expect(left.x + left.width).toBeLessThanOrEqual(right.x);
  await expect(page.locator("[data-inline-confirmation]")).toHaveScreenshot("confirmation.png");
});
test("Exact ready catalogue and build identity", async ({ page, request }, info) => {
  expect(
    verifyStoryCoverage(await (await request.get("/index.json")).json(), coverage).readyIds,
  ).toEqual(readyIds);
  expect(await (await request.get("/preview-source.json")).json()).toMatchObject({
    mode: "build",
    graphCoverage: "complete-build",
  });
  await open(page, info, readyIds[0]);
});

import { seedPortal, checkPortal } from "./check-portal.mjs";
import assert from "node:assert/strict";
import { randomBytes, createHash } from "node:crypto";
import { chromium, webkit } from "playwright-core";
import { URI } from "otpauth";
import jsQR from "jsqr";

export async function checkAuthenticator(db, origin) {
  const school = {
    name: "Ji Do Kwan",
    address: "School",
    phone: "12345678",
    timezone: "America/Managua",
    locale: "es-NI",
    adultAge: 18,
    correctionHours: 24,
  };
  await db
    .prepare('INSERT INTO "dojang-core_school_settings"(id,config) VALUES(1,?)')
    .bind(JSON.stringify(school))
    .run();
  await seedPortal(db);
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const phone = engine === webkit;
      const context = await browser.newContext({
        viewport: phone
          ? { width: 390, height: 844 }
          : { width: 1366, height: 900 },
        isMobile: phone,
        hasTouch: phone,
      });
      const page = await context.newPage();
      const hydrationErrors = [];
      page.on("pageerror", (e) => {
        if (/hydrat|Minified React error/i.test(e.message))
          hydrationErrors.push(e.message);
      });
      page.setDefaultTimeout(8500);
      await page.route(
        /\/((assets|photography|icons|fonts)\/[^/]+|manifest\.webmanifest|trazos\.svg|ji-do-kwan\.png)$/,
        (route) =>
          route.fulfill({
            path:
              ".cloudflare/output/v1/workers/default/assets" +
              new URL(route.request().url()).pathname,
          }),
      );
      const email = phone
        ? "mobile-user@example.test"
        : "authenticator-check-longer-address@example.test";
      const password = crypto.randomUUID();
      const token = randomBytes(32).toString("hex");
      await db
        .prepare(
          `INSERT INTO "dojang-core_invitation"(id,email,role,token_hash,expires) VALUES(?,?,'admin',?,?)`,
        )
        .bind(
          crypto.randomUUID(),
          email,
          createHash("sha256").update(token).digest("hex"),
          Date.now() + 600000,
        )
        .run();
      await page.goto(origin + "/#invite=" + token);
      await page.getByLabel("Nombre").fill("Test");
      await page.getByLabel("Contraseña").fill(password);
      await page.getByRole("button", { name: "Aceptar invitación" }).click();
      await page.getByText("Acceso activado. Inicia sesión.").waitFor();
      await page.getByRole("link", { name: "Volver" }).click();
      const fillPassword = () =>
        page.locator("input[name=password]").fill(password);
      async function login() {
        await page.locator("main.login input[name=email]").fill(email);
        await fillPassword();
        await page.getByRole("button", { name: "Ingresar" }).click();
      }
      if (process.env.PORTAL_SHOTS) {
        await page.locator("main.login input[name=email]").waitFor();
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path:
            ".cloudflare/frontend/login-" + (phone ? "phone" : "wide") + ".png",
        });
      }
      await login();
      async function screen(text) {
        await page.getByRole("heading", { name: text, exact: true }).waitFor();
        await page.evaluate(() => document.fonts.ready);
        assert.ok(
          await page.evaluate(() => {
            const panel = document.querySelector(
              ".panel, .workspace .canvas, main > h1",
            );
            const bounds = panel.getBoundingClientRect();
            return (
              bounds.left >= 0 &&
              bounds.right <= window.innerWidth &&
              panel.scrollWidth <= panel.clientWidth
            );
          }),
          "Screen overflow on " + text,
        );
      }
      const click = (name) =>
        page.getByRole("button", { name, exact: name !== "Mi cuenta" }).click();
      await screen("Protege tu cuenta");
      await click("Cerrar sesión");
      await login();
      await screen("Protege tu cuenta");
      await page.locator("input[name=password]").fill("wrong-password");
      await click("Continuar");
      await page.getByRole("alert").waitFor();
      await fillPassword();
      await click("Continuar");
      await screen("Vincula tu autenticador");
      const png = await page
        .getByRole("img", { name: "Código QR para vincular tu autenticador" })
        .screenshot();
      const image = await page.evaluate(async (src) => {
        const img = new Image();
        img.src = "data:image/png;base64," + src;
        await img.decode();
        const canvas = document.createElement("canvas");
        const w = (canvas.width = img.width),
          h = (canvas.height = img.height);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        return { w, h, pixels: Array.from(ctx.getImageData(0, 0, w, h).data) };
      }, png.toString("base64"));
      const qr = jsQR(new Uint8ClampedArray(image.pixels), image.w, image.h);
      assert.ok(qr, "QR must decode from the rendered image");
      const totp = URI.parse(qr.data);
      assert.ok(totp.label.includes(email));
      if (phone) await page.setViewportSize({ width: 320, height: 640 });
      await click("Usar una clave en este teléfono");
      await screen("Vincula tu autenticador");
      assert.ok(
        (await page.locator(".manual-key code").innerText()) ===
          new URL(qr.data).searchParams.get("secret"),
      );
      await click("Usar el código QR");
      const code = page.locator("input[name=code]");
      const invalid = String((Number(totp.generate()) + 1) % 1000000).padStart(
        6,
        "0",
      );
      await code.fill(invalid);
      await click("Verificar código");
      await page.getByRole("alert").waitFor();
      const current = totp.generate();
      await code.fill(current.slice(0, 3) + " " + current.slice(3));
      await click("Verificar código");
      await screen("Guarda tus códigos");
      assert.equal(await page.locator(".setup-qr").count(), 0);
      const backups = await page
        .locator(".recovery-codes code")
        .allTextContents();
      assert.ok(backups.length > 0);
      await click("Ya guardé mis códigos");
      await screen("Alumnos");
      assert.equal(
        (
          await db
            .prepare(
              'SELECT two_factor_enabled FROM "dojang-core_user" WHERE email=?',
            )
            .bind(email)
            .first()
        ).two_factor_enabled,
        1,
      );
      await page.context().clearCookies();
      await page.goto(origin);
      await login();
      await screen("Verifica tu acceso");
      await click("Usar un código de recuperación");
      await code.fill(backups[0]);
      await click("Verificar código");
      await screen("Alumnos");
      assert.equal(await page.locator('a[href^="/files/card/"]').count(), 0);
      // A signed-in visitor leaves the login document as soon as the session resolves.
      // A frame event can also be the previous page finishing hydration.
      // Wait for the new document, then prove its event handlers are attached.
      const redirected = page.waitForResponse(
        (response) =>
          response.request().isNavigationRequest() &&
          response.url() === origin + "/portal",
      );
      await page.evaluate(() => location.assign("/#class=unused"));
      const documentResponse = await redirected;
      assert.equal(documentResponse.status(), 200);
      await documentResponse.finished();
      await page.waitForURL(origin + "/portal");
      await screen("Alumnos");
      await click("Mi cuenta");
      await page
        .getByRole("dialog")
        .getByRole("button", { name: "Cerrar", exact: true })
        .click();
      await page.getByRole("dialog").waitFor({ state: "hidden" });
      await page.reload();
      await screen("Alumnos");
      assert.equal(await page.getByText("Confirmar asistencia").count(), 0);

      const html = await page.request.get(origin + "/portal");
      assert.equal(html.status(), 200);
      assert.match(html.headers()["cache-control"] ?? "", /no-store/);
      const markup = (await html.text()).replace(
        /<script[^>]*>[\s\S]*?<\/script>/g,
        "",
      );
      assert.ok(
        markup.includes('aria-label="Principal"'),
        "SSR navigation missing",
      );
      assert.ok(markup.includes("Camila Castillo"), "SSR directory missing");
      assert.deepEqual(hydrationErrors, []);
      // Compare the API and portal with the same student.
      const search = await page.request.post(origin + "/rpc/v1/students/list", {
        headers: { origin },
        data: { json: { search: "Lucía" } },
      });
      assert.equal(search.status(), 200);
      const { items } = (await search.json()).json;
      assert.equal(items.length, 1);
      const href = "/files/card/" + items[0].studentId + "?format=letter";
      const download = await page.request.get(origin + href);
      assert.equal(download.status(), 200);
      assert.match(download.headers()["content-type"], /application\/pdf/);
      const { extractText } = await import("unpdf");
      const { text } = await extractText(new Uint8Array(await download.body()));
      assert.equal(text.length, 2);
      assert.match(text[0], /Lucía/);
      assert.match(text[1], /Fecha de emisión/);
      await checkPortal({ page, email, phone, db, click, origin });
      assert.deepEqual(hydrationErrors, []);
      await click("Mi cuenta");
      await click("Cerrar sesión");
      await page.locator("main.login input[name=email]").waitFor();
      console.log(
        engine.name(),
        "Invitation, authenticator QR, recovery, sign-in, three portal views, attendance, cards and sign-out passed",
      );
    } finally {
      await browser.close();
    }
  }
}

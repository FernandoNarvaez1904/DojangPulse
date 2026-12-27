import jsQR from "jsqr";
import assert from "node:assert/strict";
import { AxeBuilder } from "@axe-core/playwright";
import { Temporal } from "@js-temporal/polyfill";

export async function seedPortal(db) {
  const names = [
    "Mateo Díaz",
    "Sofía Cruz",
    "Isabel Ruiz",
    "Lucas Luna",
    "Santiago León",
    "María Ríos",
    "Nicolás Sáenz",
    "Valentina Lara",
    "Adrián Vargas",
    "Elena Solís",
    "Mateo Silva",
    "Alma Reyes",
    "Ana López",
    "Daniel Torres",
    "Luis Mena",
    "Andrea Pérez",
    "Camila Castillo",
    "Diego Martínez",
    "Pedro Castillo",
  ];
  const day = Temporal.Now.zonedDateTimeISO("America/Managua").startOfDay();
  const times = [16, 17, 18].map(
    (hour, i) =>
      day.add({ days: i ? 1 : 0 }).with({ hour, minute: 0 }).epochMilliseconds,
  );
  const statements = [
    "INSERT INTO @persons(firstName,lastName,currentRank,birthDate) SELECT 'Lucía','López',id,'2012-02-29' FROM @ranks WHERE code='GUP_4'",
    "INSERT INTO @user(id,name,email,role) VALUES('operator','Admin','operator@example.test','admin')",
    "INSERT INTO @persons(firstName,lastName,currentRank,birthDate,isCoach) VALUES('Carlos','Vega',1,'1990-10-10',1)",
    ...names.map(
      (n) =>
        "INSERT INTO @persons(firstName,lastName,currentRank,birthDate) VALUES('" +
        n.split(" ").join("','") +
        "',1,'2013-06-04')",
    ),
    "INSERT INTO @membership(public_id,person_id,plan,monthly_fee_minor,currency,starts_on) SELECT initial_membership,id,'Regular',3500,'USD','2025-01-01' FROM @persons WHERE isCoach=0 ORDER BY id",
    "INSERT INTO @fee(membership_id,period,due_on,amount_minor) VALUES(1,'2025-01','2025-01-01',3500)",
    "INSERT INTO @groups(name) VALUES('Juvenil avanzado'),('Adultos'),('Cintas negras')",
    ...times.map(
      (t, i) =>
        "INSERT INTO @classSession(coach_id,start_time,end_time,state) VALUES(2," +
        t +
        "," +
        (t + 3600000) +
        ",'" +
        (i ? "scheduled" : "active") +
        "')",
    ),
    "INSERT INTO @classSessionGroup(session_id,group_id) SELECT id,id FROM @classSession",
    "INSERT INTO @personGroup(personId,groupId) SELECT id,1 FROM @persons WHERE isCoach=0",
    "INSERT INTO @class_roster(session_id,person_id) SELECT 1,id FROM @persons WHERE isCoach=0",
    "INSERT INTO @attendance(session_id,person_id,status) SELECT 1,id,CASE id WHEN 17 THEN 'absent' WHEN 18 THEN 'excused' ELSE 'present' END FROM @persons WHERE id BETWEEN 3 AND 18",
    "INSERT INTO @contacts(name,phone) VALUES('Ana García','00000000')",
    "INSERT INTO @personContact(person_id,contact_id,relationship,guardian,emergency) VALUES(1,1,'Madre',1,1)",
  ];
  await db.batch(
    statements.map((s) =>
      db.prepare(s.replace(/(?<!\w)@(\w+)/g, '"dojang-core_$1"')),
    ),
  );
}
export async function checkPortal({ db, page, email, origin, phone, click }) {
  const sql = (s, ...args) =>
    db.prepare(s.replace(/(?<!\w)@(\w+)/g, '"dojang-core_$1"')).bind(...args);
  const { id } = await sql("SELECT id FROM @user WHERE email=?", email).first();
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      name + " overflows",
    );
    if (process.env.PORTAL_SHOTS)
      await page.screenshot({ path: ".cloudflare/frontend/" + name + ".png" });
  };
  const checkHome = async (name) => {
    await page.getByRole("heading", { name, exact: true }).waitFor();
    assert.equal(
      await page
        .locator("nav")
        .getByRole("button", { name: "Hoy", exact: true })
        .count(),
      0,
    );
  };
  await checkHome("Alumnos");
  async function serverPage(search, expected) {
    const response = await page.request.get(origin + "/portal?" + search);
    assert.equal(response.status(), 200);
    assert.match(response.headers()["cache-control"] ?? "", /no-store/);
    const markup = (await response.text()).replace(
      /<script[^>]*>[\s\S]*?<\/script>/g,
      "",
    );
    assert.ok(markup.includes(expected), search + " SSR missing " + expected);
    assert.ok(
      !markup.includes('data-slot="skeleton"'),
      search + " SSR placeholder",
    );
    return markup;
  }
  const first = (
    await sql("SELECT student_id FROM @registration WHERE person_id=1").first()
  ).student_id;
  for (const [path, label] of [
    ["page=grupos", "Juvenil avanzado"],
    ["page=clases&day=2040-03-02", "Sin clases para este período."],
    ["page=ajustes", "America/Managua"],
    ["page=expediente&id=" + first, "Sin ficha registrada."],
    ["page=cuentas", "operator@example.test"],
    ["page=grados", "Negro · 9.º Dan"],
    ["page=turnos", "Aún no hay registros."],
  ])
    await serverPage(path, label);
  const original = page.viewportSize();
  for (const height of [750, 852, 725]) {
    await page.setViewportSize({ width: 393, height });
    const tabs = await page.locator("nav").boundingBox();
    const content = await page.locator(".canvas").boundingBox();
    assert.ok(Math.abs(tabs.y + tabs.height - height) <= 1);
    assert.ok(Math.abs(content.y + content.height - tabs.y) <= 1);
    if (height === 852 && phone) await shot("tabs-mobile");
  }
  await page.setViewportSize(original);
  // Hold real responses so even a fast local D1 run exercises the pending UI.
  async function hold(pattern) {
    let release;
    const ready = new Promise((resolve) => {
      release = resolve;
    });
    await page.route(
      pattern,
      async (route) => {
        await ready;
        await route.continue();
      },
      { times: 1 },
    );
    return release;
  }
  // Direct entry on Más starts with a cold directory cache.
  await page.goto(origin + "/portal?page=mas");
  await page.getByRole("heading", { name: "Más", exact: true }).waitFor();
  const releaseClasses = await hold("**/rpc/v1/classes/list");
  try {
    await click("Clases");
    await checkHome("Clases");
    await page.locator('[data-loading="agenda"]').waitFor();
    assert.ok(await page.getByLabel("Fecha", { exact: true }).isEnabled());
    await click("Más");
    await checkHome("Más");
  } finally {
    releaseClasses();
  }
  const releaseDirectory = await hold("**/rpc/v1/students/list");
  try {
    await click("Alumnos");
    await checkHome("Alumnos");
    assert.ok(
      await page.getByRole("button", { name: "Nuevo alumno" }).isEnabled(),
    );
    assert.ok(await page.getByLabel("Buscar alumno").isEditable());
    assert.ok(await page.getByRole("button", { name: "Filtros" }).isEnabled());
    await page.locator('[data-loading="directory"]').waitFor();
    assert.equal(
      await page
        .locator(
          '.heading [data-slot="skeleton"], .toolbar [data-slot="skeleton"], .shell [data-slot="skeleton"]',
        )
        .count(),
      0,
    );
    await shot(
      phone ? "directory-pending-mobile" : "directory-pending-desktop",
    );
  } finally {
    releaseDirectory();
  }
  await checkHome("Alumnos");
  await page
    .getByRole("button", { name: /Camila Castillo/ })
    .first()
    .waitFor();
  await click("Más");
  await page.getByRole("heading", { name: "Más", exact: true }).waitFor();
  await click("Alumnos");
  await checkHome("Alumnos");
  assert.equal(await page.locator('[data-slot="skeleton"]').count(), 0);
  const releaseRanks = await hold("**/rpc/v1/ranks/list");
  const started = Date.now();
  await click("Nuevo alumno");
  const dialog = page.getByRole("dialog");
  let height;
  const field = dialog.locator('[data-loading="select"]');
  try {
    await field.waitFor();
    assert.ok(Date.now() - started >= 200, "premature loading skeleton");
    height = await field.evaluate((node) => node.offsetHeight);
    assert.equal(
      await dialog.getByRole("button", { name: "Guardar" }).isDisabled(),
      true,
    );
    await dialog.locator('[name="firstName"]').fill("Prueba");
    await field.scrollIntoViewIfNeeded();
    await shot(phone ? "field-mobile" : "field-desktop");
  } finally {
    releaseRanks();
  }

  const rank = dialog.locator('select[name="rankId"]');
  await rank.waitFor();
  assert.ok(
    Math.abs((await rank.evaluate((node) => node.offsetHeight)) - height) <= 2,
  );
  assert.equal(
    await dialog.locator('[name="firstName"]').inputValue(),
    "Prueba",
  );
  await dialog.locator('[name="firstName"]').fill("");
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  await click("Más");
  await page.getByRole("button", { name: "Exámenes", exact: true }).waitFor();
  assert.equal(
    await page.getByRole("button", { name: /^(Auditoría|Torneos)$/ }).count(),
    0,
  );
  const prefetch = page.waitForRequest((r) => r.url().endsWith("/ranks/list"));
  await page.getByRole("button", { name: "Requisitos de ascenso" }).focus();
  await prefetch;
  await click("Requisitos de ascenso");
  await page.getByText("Negro · 9.º Dan", { exact: true }).waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: /^(Agregar|Subir grado|Bajar grado)$/ })
      .count(),
    0,
  );
  await click("Más");
  await click("Exámenes");
  await click("Ciclos por grado");
  await page
    .getByText("Rojo Avanzado · 1.º Gup → Rojo y negro · 1.º Poom")
    .waitFor();
  await click("Cerrar");
  await click("Nuevo examen");
  const title = phone ? "Prueba móvil" : "Prueba de escritorio";
  await page.getByLabel("Nombre", { exact: true }).fill(title);
  const editor = page.getByRole("dialog");
  await editor.locator('[data-slot="input"][name="name"]').waitFor();
  await click("Cerrar");
  const warning = page.getByRole("alertdialog");
  await warning.getByRole("button", { name: "Cancelar" }).click();
  await warning.waitFor({ state: "hidden" });
  assert.equal(
    await editor.getByLabel("Nombre", { exact: true }).inputValue(),
    title,
  );
  const date = Temporal.Now.plainDateISO("America/Managua")
    .add({ days: phone ? 25 : 24 })
    .toString();
  await page.getByLabel("Fecha", { exact: true }).fill(date);
  await page.getByLabel(/Criterios y pesos/).fill("Técnica 60\nPoomsae 40");
  // A mutation refreshes this list. Keep both empty and populated results
  // visible on the two browser passes until the updated request resolves.
  const previous = page
    .getByText(
      phone ? "Prueba de escritorio" : "No hay exámenes programados.",
      { exact: true },
    )
    .first();
  await previous.waitFor();
  const releaseRefresh = await hold("**/rpc/v1/examinations/list");
  const refreshing = page.waitForRequest((r) =>
    r.url().endsWith("/examinations/list"),
  );
  try {
    await click("Guardar");
    await refreshing;
    await page.getByRole("dialog").waitFor({ state: "hidden" });
    assert.ok(await previous.isVisible());
    assert.equal(await page.locator(".canvas [data-loading]").count(), 0);
  } finally {
    releaseRefresh();
  }
  assert.equal(
    (await sql("SELECT date FROM @examination WHERE name=?", title).first())
      .date,
    date,
  );
  await page.getByText(title, { exact: true }).first().click();
  await click("Inscribir alumno");
  const applicantCode = (
    await sql("SELECT student_id FROM @registration WHERE person_id=1").first()
  ).student_id;
  await page
    .getByLabel("Código del alumno", { exact: true })
    .fill(applicantCode);
  await click("Continuar");
  const target = page.getByLabel("Grado al que aspira");
  assert.equal(await target.inputValue(), "GUP_3");
  assert.equal(await target.locator("option").count(), 2);
  await click("Guardar");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  if (!phone) {
    await click("Clases");
    await page.getByLabel("Período").selectOption("week");
    await page.locator(".calendar").getByText("Juvenil avanzado").waitFor();
    await page.getByLabel("Período").selectOption("month");
    await page.locator(".calendar").getByText("Juvenil avanzado").waitFor();
  }
  await click("Alumnos");
  await click("Filtros");
  const archived = page.getByRole("checkbox", { name: "Archivados" });
  await page.getByText("Archivados", { exact: true }).click();
  assert.equal(await archived.isChecked(), true);
  await archived.click();
  assert.equal(await archived.isChecked(), false);
  await click("Filtros");
  await page.getByLabel("Buscar alumno").fill("ZZZ-no-result");
  await page.getByText("No se encontraron alumnos.", { exact: true }).waitFor();
  assert.equal(await page.locator("[data-loading]").count(), 0);
  const lookup = page.waitForResponse(
    (r) =>
      r.url().endsWith("/students/list") &&
      r.request().postData()?.includes("López"),
  );
  const releaseList = await hold("**/rpc/v1/students/list");
  try {
    await page.getByLabel("Buscar alumno").fill("López");
    await page.locator('[data-loading="directory"]').waitFor();
    await shot(phone ? "rows-mobile" : "rows-desktop");
  } finally {
    releaseList();
  }
  await lookup;
  await page
    .getByRole("button", { name: /Lucía López/ })
    .first()
    .click();
  await page.getByText("Vista rápida").waitFor();
  await page.getByText("Ana García").waitFor();
  await shot(phone ? "student-phone" : "students");
  await click("Abrir expediente");
  await page.getByRole("heading", { name: "Ficha médica" }).waitFor();
  await page.getByRole("heading", { name: "Emergencias" }).waitFor();
  await page.getByText("Sin ficha registrada.").waitFor();
  assert.equal(new URL(page.url()).searchParams.get("page"), "expediente");
  if (process.env.PORTAL_SHOTS)
    await page
      .locator("[data-sonner-toast]")
      .first()
      .waitFor({ state: "hidden" });
  await shot(phone ? "record-mobile" : "record-desktop");
  await click("Ver carné");
  await page
    .getByRole("img", { name: "Código de barras" })
    .evaluate((img) => img.decode());
  await click("Cerrar");
  await click("Registrar pago");
  await click("Cobrar");
  const amount = page.getByLabel("Monto en USD");
  await amount.fill("100");
  assert.ok(
    await page.getByRole("button", { name: "Revisar pago" }).isDisabled(),
  );
  await amount.fill("5,00");
  await click("Revisar pago");
  await shot(phone ? "payment-mobile" : "payment-desktop");
  await click("Confirmar pago");
  await page.getByRole("heading", { name: "Pago registrado" }).waitFor();
  await click("Listo");
  assert.equal(
    (
      await db
        .prepare('SELECT sum(amount_minor) n FROM "dojang-core_payment"')
        .first()
    ).n,
    phone ? 1000 : 500,
  );
  await sql(
    "UPDATE @user SET role='coach,guardian', name='Carlos Vega' WHERE id=?",
    id,
  ).run();
  await sql("UPDATE @persons SET user_id=? WHERE id=2", id).run();
  await sql("INSERT INTO @guardian_access VALUES(?,1,1)", id).run();
  for (const [view, label] of [
    ["coach", "Clases"],
    ["guardian", "Ver carné"],
  ]) {
    await sql("UPDATE @user SET role=? WHERE id=?", view, id).run();
    const response = await page.request.get(origin + "/portal");
    const text = (await response.text()).replace(
      /<script[^>]*>[\s\S]*?<\/script>/g,
      "",
    );
    assert.ok(text.includes(label), view + " SSR missing");
    assert.ok(!text.includes("Camila Castillo"));
    if (view === "guardian") {
      const card = await serverPage("page=carne", "Código de barras");
      assert.ok(!card.includes("Camila Castillo"));
      assert.ok(
        !(
          await serverPage("page=cuentas", "Esta sección no está disponible")
        ).includes("operator@example.test"),
      );
    }
  }
  await sql("UPDATE @user SET role='coach,guardian' WHERE id=?", id).run();
  await page.goto(origin + "/portal");
  await page
    .getByRole("button", { name: "Responsable", exact: true })
    .waitFor();
  assert.equal(await page.getByText("Oficina", { exact: true }).count(), 0);
  await click("Responsable");
  await page.getByText("Lucía López", { exact: true }).first().waitFor();
  await click("Carné");
  await page
    .getByRole("img", { name: "Código de barras" })
    .evaluate((img) => img.decode());
  assert.equal(await page.locator('a[href^="/files/card/"]').count(), 0);
  const publicLink = await page
    .getByText("Abrir carné público")
    .getAttribute("href");
  const qrImage = await page
    .getByRole("img", { name: "QR", exact: true })
    .evaluate(async (img) => {
      await img.decode();
      const canvas = document.createElement("canvas");
      const w = (canvas.width = canvas.height = Math.round(img.width) + 48);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, w, w);
      ctx.drawImage(img, 24, 24, w - 48, w - 48);
      return { w, pixels: Array.from(ctx.getImageData(0, 0, w, w).data) };
    });
  assert.equal(
    jsQR(new Uint8ClampedArray(qrImage.pixels), qrImage.w, qrImage.w)?.data,
    publicLink,
  );
  const idResponse = await page.request.get(publicLink, {
    headers: { cookie: "" },
  });
  assert.equal(idResponse.status(), 200);
  assert.match(await idResponse.text(), /Lucía L\./);
  assert.equal(
    (
      await page.request.get(
        origin +
          "/files/card/" +
          (
            await sql(
              "SELECT student_id FROM @registration WHERE person_id=1",
            ).first()
          ).student_id,
      )
    ).status(),
    403,
  );
  await shot(phone ? "digital-mobile" : "digital-desktop");
  await click("Mi cuenta");
  await click("Entrenador");
  await checkHome("Clases");
  const sizes = phone
    ? [
        [320, 640],
        [430, 932],
        [844, 390],
        [768, 1024],
        [390, 844],
      ]
    : [
        [1024, 768],
        [1440, 900],
        [1920, 1080],
        [1366, 900],
      ];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.getByText("Juvenil avanzado", { exact: true }).first().waitFor();
    await shot("coach-" + width);
  }
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  await page.getByText("Juvenil avanzado", { exact: true }).first().click();
  await page.locator(".mark-buttons").first().waitFor();
  const present = page
    .locator(".mark-buttons")
    .first()
    .getByText("Presente", { exact: true });
  await page.context().setOffline(true);
  await page
    .getByText(/Sin conexión/)
    .first()
    .waitFor();
  assert.ok(await present.isDisabled());
  await page.context().setOffline(false);
  const change = page.waitForResponse((r) =>
    r.url().endsWith("/attendance/record"),
  );
  await present.click();
  assert.equal((await change).status(), 200);
  assert.equal(
    (
      await db
        .prepare('SELECT count(*) n FROM "dojang-core_attendance"')
        .first()
    ).n,
    17,
  );
  const code = (
    await db
      .prepare(
        'SELECT student_id FROM "dojang-core_registration" WHERE person_id=21',
      )
      .first()
  ).student_id;
  await page
    .locator(".roster-view")
    .getByRole("button", { name: "Escanear", exact: true })
    .click();
  const reader = page.getByLabel(/Lector USB/);
  await reader.fill(code);
  await reader.press("Enter");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(
    (
      await db
        .prepare(
          'SELECT method FROM "dojang-core_attendance" WHERE person_id=21',
        )
        .first()
    ).method,
    "barcode",
  );
  await click("Opciones de Lucía López");
  await click("Expediente · Emergencias");
  await page.getByText("Ana García", { exact: true }).waitFor();
  assert.equal(await page.getByText("Ficha médica").count(), 0);
  await page
    .locator(".student-file")
    .getByRole("button", { name: "Volver" })
    .click();
  await click("Opciones de Luis Mena");
  await click("Corregir asistencia");
  await page.getByLabel("Estado").selectOption(phone ? "absent" : "excused");
  await page.getByLabel("Motivo").fill("Corrección de prueba");
  await click("Guardar");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(
    (
      await db
        .prepare(
          'SELECT status FROM "dojang-core_attendance" WHERE person_id=17',
        )
        .first()
    ).status,
    phone ? "absent" : "excused",
  );
  assert.equal(await page.getByText("QR de clase").count(), 0);
  await sql("UPDATE @persons SET user_id=NULL WHERE user_id=?", id).run();
  await sql("UPDATE @user SET role='student' WHERE id=?", id).run();
  await sql("UPDATE @persons SET user_id=? WHERE id=1", id).run();
  await page.goto(origin + "/portal");
  await page.getByText("Ver carné", { exact: true }).waitFor();
  assert.equal(await page.getByText("Escanear QR de clase").count(), 0);
  await click("Horario");
  await page
    .getByText(/Juvenil avanzado/)
    .first()
    .waitFor();
  await click("Progreso");
  await page.getByRole("heading", { name: "Progreso" }).waitFor();
  await sql("UPDATE @persons SET user_id=NULL WHERE user_id=?", id).run();
  await db
    .prepare(
      'DELETE FROM "dojang-core_attendance" WHERE person_id NOT BETWEEN 3 AND 18',
    )
    .run();
  assert.deepEqual(
    audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
    [],
  );
}

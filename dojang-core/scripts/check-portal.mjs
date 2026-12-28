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
  times[0] = Math.max(day.epochMilliseconds, Date.now() - 600000);
  const statements = [
    "INSERT INTO @persons(firstName,lastName,currentRank,birthDate) SELECT 'Lucía','López',id,'2012-02-29' FROM @ranks WHERE code='GUP_4'",
    "INSERT INTO @user(id,name,email,role) VALUES('operator','Admin','operator@example.test','admin')",
    ...names.map(
      (n, i) =>
        "INSERT INTO @persons(id,firstName,lastName,currentRank,birthDate) VALUES(" +
        (i + 3) +
        ",'" +
        n.split(" ").join("','") +
        "',1,'2013-06-04')",
    ),
    "INSERT INTO @groups(name) VALUES('Juvenil avanzado'),('Adultos'),('Cintas negras')",
    ...times.map(
      (t, i) =>
        "INSERT INTO @classSession(start_time,end_time,state) VALUES(" +
        t +
        "," +
        (t + 3600000) +
        ",'" +
        (i ? "scheduled" : "active") +
        "')",
    ),
    "INSERT INTO @classSessionGroup(session_id,group_id) SELECT id,id FROM @classSession",
    "INSERT INTO @personGroup(personId,groupId) SELECT id,1 FROM @persons",
    "INSERT INTO @personGroup(personId,groupId) VALUES(3,2)",
    "INSERT INTO @class_roster(session_id,person_id) SELECT 1,id FROM @persons",
    "INSERT INTO @attendance(session_id,person_id,status) SELECT 1,id,CASE id WHEN 17 THEN 'absent' WHEN 18 THEN 'excused' ELSE 'present' END FROM @persons WHERE id BETWEEN 3 AND 18",
    `INSERT INTO @classSession(start_time,end_time,state) VALUES(${day.add({ hours: 8 }).epochMilliseconds},${day.add({ hours: 9 }).epochMilliseconds},'completed')`,
    "INSERT INTO @classSessionGroup(session_id,group_id) VALUES(4,3)",
    "INSERT INTO @class_roster(session_id,person_id) SELECT 4,id FROM @persons WHERE id BETWEEN 3 AND 8",
    "INSERT INTO @attendance(session_id,person_id,status) SELECT 4,id,CASE id WHEN 4 THEN 'absent' WHEN 6 THEN 'excused' ELSE 'present' END FROM @persons WHERE id BETWEEN 3 AND 8",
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
    ["page=expediente&id=" + first, "Editar ficha médica"],
    ["page=cuentas", "operator@example.test"],
    ["page=grados", "Negro · 9.º Dan"],
    ["page=turnos", phone ? "Juvenil avanzado" : "Aún no hay registros."],
  ])
    await serverPage(path, label);
  await shot(phone ? "directory-phone" : "directory-wide");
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
  const start = phone ? "Más" : "Configuración";
  await page.goto(origin + "/portal?page=" + (phone ? "mas" : "ajustes"));
  if (!phone)
    assert.equal(
      await page.getByRole("button", { name: "Más", exact: true }).count(),
      0,
    );
  await page.getByRole("heading", { name: start, exact: true }).waitFor();
  await shot(phone ? "more-phone" : "settings-wide");
  // Sample the moving indicator in both directions, including resuming navigation.
  await page.evaluate(() => {
    const marker = document.querySelector(".tab-marker");
    window.tabTravel = [];
    marker.addEventListener("transitionrun", (event) => {
      if (event.propertyName !== "transform") return;
      const animation = marker.getAnimations()[0];
      if (!animation) return;
      const travel = {
        duration: animation.effect.getTiming().duration,
        frames: [],
      };
      window.tabTravel.push(travel);
      function sample() {
        const bounds = marker.getBoundingClientRect();
        travel.frames.push([bounds.left, bounds.top]);
        if (animation.playState === "running") requestAnimationFrame(sample);
      }
      sample();
    });
  });
  const releaseClasses = await hold("**/rpc/v1/classes/list");
  try {
    await click("Clases");
    await checkHome("Clases");
    await page.locator('[data-loading="agenda"]').waitFor();
    assert.ok(await page.getByLabel("Fecha", { exact: true }).isEnabled());
    await page.waitForFunction(
      () =>
        window.tabTravel.length === 1 &&
        !document.querySelector(".tab-marker").getAnimations().length,
    );
    await click(start);
    await checkHome(start);
  } finally {
    releaseClasses();
  }
  await page.waitForFunction(
    () =>
      window.tabTravel.length >= 2 &&
      !document.querySelector(".tab-marker").getAnimations().length,
  );
  const travel = await page.evaluate(() => window.tabTravel);
  const axis = phone ? 0 : 1;
  const distance = (t) => t.frames.at(-1)[axis] - t.frames[0][axis];
  assert.ok(distance(travel[0]) < 0 && distance(travel[1]) > 0);
  assert.ok(travel.every((t) => t.duration > 0 && t.duration <= 300));
  console.log(
    "Tab travel",
    phone ? "phone" : "desktop",
    travel.map((t) => t.frames.length),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  const releaseDirectory = await hold("**/rpc/v1/students/list");
  try {
    await click("Alumnos");
    await checkHome("Alumnos");
    assert.ok(
      await page.evaluate(() =>
        [".page-body", ".tab-marker"].every(
          (selector) =>
            !document.querySelector(selector).getAnimations().length,
        ),
      ),
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    assert.ok(
      await page.getByRole("button", { name: "Nuevo alumno" }).isEnabled(),
    );
    assert.ok(await page.getByLabel("Buscar alumno").isEditable());
    assert.ok(
      await page
        .getByRole("button", { name: "Ordenar por nombre" })
        .isEnabled(),
    );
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
  await click(start);
  await page.getByRole("heading", { name: start, exact: true }).waitFor();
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
  await dialog.evaluate((el) => (el.scrollTop = 0));
  await shot(phone ? "enroll-phone" : "enroll-wide");
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
  if (phone) await click("Más");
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
  if (phone) await click("Más");
  await click("Exámenes");
  await shot(phone ? "exams-phone" : "exams-wide");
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
  await editor.getByText("Rúbrica oficial").waitFor();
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
    const mateo = await sql(
      "SELECT student_id FROM @registration WHERE person_id=3",
    ).first();
    const photoPath = "/files/photo/" + mateo.student_id;
    const upload = await page.request.put(origin + photoPath, {
      headers: { origin, "content-type": "image/jpeg" },
      data: await page.screenshot({
        type: "jpeg",
        clip: { x: 0, y: 0, width: 32, height: 32 },
      }),
    });
    assert.equal(upload.status(), 204);
    await page.getByLabel("Período").selectOption("week");
    await page.locator(".calendar").getByText("Juvenil avanzado").waitFor();
    await page.getByRole("table", { name: "Horario semanal" }).waitFor();
    await page.getByLabel("Período").selectOption("month");
    await page.locator(".calendar").getByText("Juvenil avanzado").waitFor();
    await page
      .locator(".calendar")
      .getByText("Adultos", { exact: true })
      .first()
      .click();
    await page.getByRole("button", { name: "Iniciar clase" }).waitFor();
    await page
      .getByRole("table", { name: "Alumnos inscritos" })
      .getByText("Mateo Díaz")
      .waitFor();
    const photo = page.locator(
      '.expected-students img[src="' + photoPath + '"]',
    );
    await photo.waitFor();
    assert.equal(await photo.evaluate((img) => img.naturalWidth), 32);
    assert.equal(
      await page.getByRole("button", { name: "Presente", exact: true }).count(),
      0,
    );
  }
  await click("Alumnos");
  const archived = page.getByRole("button", {
    name: "Archivados",
    exact: true,
  });
  if (!phone)
    await sql(
      "WITH RECURSIVE n(v) AS (VALUES(101) UNION ALL SELECT v+1 FROM n WHERE v<130) INSERT INTO @persons(firstName,lastName,currentRank,birthDate,archived_at) SELECT 'Prueba','Archivo'||v,1,'2013-06-04',1 FROM n",
    ).run();
  await archived.click();
  await page
    .getByText(/Prueba Archivo101/)
    .first()
    .waitFor();
  const scrollArea = page.locator(phone ? ".canvas" : ".scroll-table");
  await scrollArea.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.waitForFunction(() =>
    document.querySelector(".directory")?.textContent?.includes("Archivo126"),
  );
  await scrollArea.evaluate((el) => (el.scrollTop = 0));
  assert.equal(await archived.getAttribute("aria-pressed"), "true");
  await click("Activos");
  assert.equal(await archived.getAttribute("aria-pressed"), "false");
  await click("Filtros");
  await page.getByLabel("Filtrar por grado").selectOption("GUP_4");
  const groupFilter = page.getByLabel("Filtrar por grupo");
  await groupFilter.selectOption({ label: "Juvenil avanzado" });
  await page
    .getByRole("button", { name: /Lucía López/ })
    .first()
    .waitFor();
  await groupFilter.selectOption("none");
  await page.getByText("No se encontraron alumnos.", { exact: true }).waitFor();
  await click("Limpiar filtros");
  await click("Filtros");
  await page.getByLabel("Buscar alumno").fill("ZZZ-no-result");
  await page.getByText("No se encontraron alumnos.", { exact: true }).waitFor();
  assert.equal(await page.locator("[data-loading]").count(), 0);
  if (process.env.PORTAL_SHOTS)
    await page
      .locator("[data-sonner-toast]")
      .first()
      .waitFor({ state: "hidden" });
  await shot(phone ? "empty-phone" : "empty-wide");
  await click("Limpiar búsqueda");
  assert.equal(await page.getByLabel("Buscar alumno").inputValue(), "");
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
  if (!phone) {
    for (const direction of ["ascending", "descending"]) {
      await page.getByRole("button", { name: "Grado", exact: true }).click();
      await page
        .locator('th[aria-sort="' + direction + '"]')
        .filter({ hasText: "Grado" })
        .waitFor();
    }
    await page.getByRole("button", { name: "Alumno", exact: true }).click();
    await page
      .locator('th[aria-sort="ascending"]')
      .filter({ hasText: "Alumno" })
      .waitFor();
  }
  await page
    .getByRole("button", { name: /Lucía López/ })
    .first()
    .click();
  const recordName = page.getByRole("heading", {
    name: "Lucía López",
    exact: true,
  });
  await recordName.waitFor();
  assert.equal(new URL(page.url()).searchParams.get("page"), "expediente");
  assert.equal(await page.getByText("Vista rápida").count(), 0);
  await page.getByText("Ana García", { exact: true }).first().waitFor();
  await click("Volver");
  const entry = page.getByRole("button", { name: /Lucía López/ }).first();
  await entry.waitFor();
  if (phone)
    assert.ok(await entry.evaluate((node) => node === document.activeElement));
  assert.equal(await page.getByLabel("Buscar alumno").inputValue(), "López");
  if (phone) await entry.click();
  else
    await page
      .getByRole("row")
      .filter({ hasText: "Lucía López" })
      .getByRole("cell")
      .nth(1)
      .click();
  await recordName.waitFor();
  await page.getByRole("heading", { name: "Ficha médica" }).waitFor();
  await page.getByRole("heading", { name: "Emergencias" }).waitFor();
  await click("Editar datos");
  await page.getByLabel("Peso (kg)").fill("54.5");
  await page.getByLabel("Altura (cm)").fill("160.5");
  await click("Guardar");
  await page.getByText("54.5 kg", { exact: true }).waitFor();
  await page.getByText("160.5 cm", { exact: true }).waitFor();
  await click("Editar ficha médica");
  await page
    .getByRole("dialog")
    .getByLabel("Tipo de sangre")
    .selectOption("O-");
  await click("Guardar");
  await page.getByText("O-", { exact: true }).waitFor();
  await click("Editar ficha médica");
  await page.getByRole("dialog").getByLabel("Tipo de sangre").selectOption("");
  await click("Guardar");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  await click("Editar contacto de emergencia");
  const emergencyForm = page.getByRole("dialog");
  await emergencyForm.getByLabel("Nombre").fill("Contacto de prueba");
  await emergencyForm.getByLabel("Teléfono").fill("88880000");
  await click("Guardar");
  await page
    .locator(".record-safety")
    .getByText("Contacto de prueba")
    .waitFor();
  await click("Editar contacto de emergencia");
  await emergencyForm.getByLabel("Nombre").fill("");
  await emergencyForm.getByLabel("Teléfono").fill("");
  await click("Guardar");
  await emergencyForm.waitFor({ state: "hidden" });
  await page
    .locator(".record-safety")
    .getByText("Contacto de prueba")
    .waitFor({ state: "hidden" });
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
  if (phone) await click("Más");
  await click("Informes");
  const report = page.getByRole("table", { name: "Asistencia por alumno" });
  await report.waitFor();
  assert.equal(await report.locator("tbody tr").count(), 6);
  if (process.env.PORTAL_SHOTS)
    await page
      .locator("[data-sonner-toast]")
      .first()
      .waitFor({ state: "hidden" });
  await shot(phone ? "report-phone" : "report-wide");
  await click("Gráfico de asistencia");
  await page.locator(".recharts-surface").first().waitFor();
  if (phone) await click("Más");
  await click("Configuración");
  await page
    .locator(".reading .line")
    .filter({ hasText: "America/Managua" })
    .waitFor();
  await shot(phone ? "settings-phone" : "settings-wide");
  await sql(
    "UPDATE @user SET role='student,guardian', name='Carlos Vega' WHERE id=?",
    id,
  ).run();
  if (!phone)
    await sql("UPDATE @persons SET birthDate='1992-02-29' WHERE id=1").run();
  await sql("INSERT INTO @guardian_access VALUES(?,1,1)", id).run();
  for (const [view, label] of [
    ["admin", "Alumnos"],
    ["guardian", "Código de barras"],
  ]) {
    await sql("UPDATE @user SET role=? WHERE id=?", view, id).run();
    const response = await page.request.get(origin + "/portal");
    const text = (await response.text()).replace(
      /<script[^>]*>[\s\S]*?<\/script>/g,
      "",
    );
    assert.ok(text.includes(label), view + " SSR missing");
    if (view === "guardian") assert.ok(!text.includes("Camila Castillo"));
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
  await sql("UPDATE @persons SET user_id=? WHERE id=1", id).run();
  await sql("UPDATE @user SET role='student,guardian' WHERE id=?", id).run();
  await page.goto(origin + "/portal");
  await checkHome("Carné");
  assert.equal(await page.locator(".student-chooser").count(), 0);
  assert.equal(await page.getByText("Oficina", { exact: true }).count(), 0);
  await page
    .getByRole("img", { name: "Código de barras" })
    .evaluate((img) => img.decode());
  assert.equal(await page.locator('a[href^="/files/card/"]').count(), 0);
  assert.equal(
    await page.locator(".digital-pass .pass-title [data-slot=avatar]").count(),
    1,
  );
  assert.equal(
    await page
      .locator(".digital-pass")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
    true,
  );
  await page.getByText("Registro de asistencia", { exact: true }).waitFor();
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
  assert.match(await idResponse.text(), /Lucía<br>López/);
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
  await click("Privacidad del carné público");
  const privacyDialog = page.getByRole("dialog");
  const birth = privacyDialog.getByRole("checkbox", {
    name: "Fecha de nacimiento",
  });
  const blood = privacyDialog.getByRole("checkbox", { name: "Tipo de sangre" });
  const beforeBirth = await birth.isChecked(),
    beforeBlood = await blood.isChecked();
  await birth.click();
  await blood.click();
  await click("Guardar");
  await privacyDialog.waitFor({ state: "hidden" });
  await click("Privacidad del carné público");
  await blood.waitFor();
  assert.equal(await blood.isChecked(), !beforeBlood);
  assert.equal(await birth.isChecked(), !beforeBirth);
  await privacyDialog.getByRole("button", { name: "Cerrar" }).click();
  await click("Ficha médica y emergencias");
  const guardianForm = page.getByRole("dialog");
  await guardianForm.getByLabel("Teléfono").fill("55551234");
  await guardianForm.getByLabel("Tipo de sangre").selectOption("AB-");
  await click("Guardar");
  await guardianForm.waitFor({ state: "hidden" });
  if (!phone)
    await sql("UPDATE @persons SET birthDate='2012-02-29' WHERE id=1").run();
  assert.deepEqual(
    await sql(
      "SELECT emergency_phone,blood_type FROM @medical WHERE person_id=1",
    ).first(),
    { emergency_phone: "55551234", blood_type: "AB-" },
  );
  await sql(
    "INSERT INTO @personContact(person_id,contact_id,relationship,guardian,emergency) VALUES(3,1,'Madre',1,0)",
  ).run();
  await sql(
    "DELETE FROM @guardian_access WHERE person_id=1 AND user_id=?",
    id,
  ).run();
  await sql("INSERT INTO @guardian_access VALUES(?,3,1)", id).run();
  await page.goto(origin + "/portal");
  const picker = page.locator(".student-chooser");
  await picker.getByRole("heading", { name: "Elige un estudiante" }).waitFor();
  assert.equal(await picker.getByRole("button").count(), 2);
  assert.equal(await picker.locator(".belt").count(), 2);
  assert.equal(await page.getByText("Ver carné").count(), 0);
  if (!phone)
    await picker
      .locator("img")
      .first()
      .evaluate((img) => img.decode());
  await page.locator("header.shell .profile").waitFor();
  await shot(phone ? "choose-mobile" : "choose-wide");
  await picker.getByRole("button", { name: /Mateo Díaz/ }).click();
  await checkHome("Carné");
  await page
    .locator(".pass-title h2")
    .filter({ hasText: /Mateo.*Díaz/ })
    .waitFor();
  await page
    .getByRole("button", { name: "Ficha médica y emergencias" })
    .waitFor();
  await click("Horario");
  await click("Mi cuenta");
  await click("Cambiar estudiante");
  await picker.getByRole("button", { name: /Lucía López/ }).click();
  await checkHome("Carné");
  await page
    .locator(".pass-title h2")
    .filter({ hasText: /Lucía.*López/ })
    .waitFor();
  assert.equal(
    await page
      .getByRole("button", { name: "Ficha médica y emergencias" })
      .count(),
    0,
  );
  await sql(
    "DELETE FROM @guardian_access WHERE person_id=3 AND user_id=?",
    id,
  ).run();
  await sql(
    "DELETE FROM @personContact WHERE person_id=3 AND contact_id=1",
  ).run();
  await page.goto(origin + "/portal");
  await checkHome("Carné");
  await page.getByRole("img", { name: "Código de barras" }).waitFor();
  if (phone) await click("Más");
  await page
    .locator(phone ? ".menu-list" : "nav")
    .getByRole("button", { name: "Insignias", exact: true })
    .click();
  await page.getByRole("heading", { name: "Insignias", exact: true }).waitFor();
  await page
    .getByText(
      phone
        ? "10 clases completadas"
        : "Aquí aparecerán las insignias que obtengas.",
      { exact: true },
    )
    .waitFor();
  await shot(phone ? "badges-phone" : "badges-wide");
  await sql("UPDATE @user SET role='admin' WHERE id=?", id).run();
  await page.goto(origin + "/portal?page=clases");
  await checkHome("Clases");
  await page.locator(phone ? ".compact-month" : ".month-grid").waitFor();
  if (phone) {
    const other = page
      .locator('.compact-month button[aria-pressed="false"]')
      .first();
    await other.click();
    await page.locator(".class-date").getByText("Hoy").click();
  } else assert.equal(await page.getByLabel("Período").inputValue(), "month");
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
    await shot("classes-" + width);
  }
  const audit = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  await page.getByText("Juvenil avanzado", { exact: true }).first().click();
  await page.locator(".mark-buttons").first().waitFor();
  await page
    .locator(".mark-buttons")
    .first()
    .getByRole("button", { name: "Tarde", exact: true })
    .waitFor();
  await shot(phone ? "roster-phone" : "roster-wide");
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
        .prepare(
          'SELECT count(*) n FROM "dojang-core_attendance" WHERE session_id=1',
        )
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
  await page
    .locator(".record-safety")
    .getByText("Ana García", { exact: true })
    .waitFor();
  await page
    .getByRole("heading", { name: "Ficha médica", exact: true })
    .waitFor();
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
  if (phone) await click("Más");
  await click("Cuentas y permisos");
  const accounts = page.getByRole("table", { name: "Cuentas", exact: true });
  await page.getByLabel("Buscar cuenta").fill("operator@example.test");
  await accounts.getByText("operator@example.test", { exact: true }).waitFor();
  await accounts.getByText("operator@example.test", { exact: true }).click();
  await page.getByRole("dialog").waitFor();
  await click("Cerrar");
  await click("Invitaciones");
  await page.getByLabel("Buscar invitación").waitFor();
  if (phone) await click("Más");
  await click("Responsables");
  const contactsTable = page.getByRole("table", { name: "Responsables" });
  await contactsTable.getByText("Ana García", { exact: true }).waitFor();
  assert.equal(
    await contactsTable
      .getByRole("link", { name: "00000000" })
      .first()
      .getAttribute("href"),
    "tel:00000000",
  );
  if (phone) await click("Más");
  await click("Horarios");
  await click("Agregar");
  const weekForm = page.getByRole("dialog");
  await weekForm
    .getByRole("combobox")
    .selectOption({ label: "Juvenil avanzado" });
  for (const name of ["Lunes", "Miércoles"])
    await weekForm.getByRole("button", { name }).click();
  await weekForm.locator("input[type=time]").fill("17:00");
  await weekForm.getByRole("button", { name: "Guardar" }).click();
  const scheduleTable = page.getByRole("table", { name: "Horarios" });
  await scheduleTable.getByText("17:00–18:00").first().waitFor();
  assert.equal(await scheduleTable.locator("[data-slot=avatar]").count(), 0);
  assert.equal(await scheduleTable.locator("thead th").count(), 5);
  assert.equal(await scheduleTable.getByText("Generar clases").count(), 0);
  await scheduleTable
    .getByRole("button", { name: /Editar nombre del horario Juvenil/ })
    .first()
    .click();
  const customName = phone ? "Horario lunes móvil" : "Horario lunes web";
  await weekForm.getByLabel("Nombre del horario").fill(customName);
  await click("Guardar");
  await scheduleTable.getByText(customName, { exact: true }).waitFor();
  await page.getByLabel("Buscar horario").fill("no-such-group");
  await page.getByText("No se encontraron resultados.").waitFor();
  await page.getByLabel("Buscar horario").fill("Juvenil");
  await scheduleTable
    .getByText(/Lun, Mié/)
    .first()
    .waitFor();
  if (phone) await click("Más");
  await click("Grupos");
  const tableGroups = page.getByRole("table", { name: "Grupos" });
  await tableGroups
    .getByText(/Lun, Mié/)
    .first()
    .waitFor();
  assert.equal(await tableGroups.locator("[data-slot=avatar]").count(), 0);
  await tableGroups.getByRole("button", { name: "Juvenil avanzado" }).click();
  await click("Editar nombre del grupo");
  await weekForm.getByLabel("Nombre", { exact: true }).fill("Juvenil temporal");
  await click("Guardar");
  await tableGroups.getByRole("button", { name: "Juvenil temporal" }).click();
  await click("Editar nombre del grupo");
  await weekForm.getByLabel("Nombre", { exact: true }).fill("Juvenil avanzado");
  await click("Guardar");
  await tableGroups.getByRole("button", { name: "Juvenil avanzado" }).click();
  await page
    .getByRole("dialog")
    .locator("[data-slot=avatar]")
    .first()
    .waitFor();
  await page.getByRole("dialog").waitFor();
  await click("Inscribir alumno");
  const finder = page.getByRole("dialog").getByLabel("Buscar alumno");
  await finder.fill("lucia lopez");
  await page.getByText("No hay coincidencias disponibles.").waitFor();
  await click("Cerrar");
  await click("Cerrar");
  await tableGroups
    .getByRole("button", { name: phone ? "Adultos" : "Cintas negras" })
    .click();
  await click("Inscribir alumno");
  const enrollment = page.getByRole("dialog");
  async function selectStudent(search, name, count) {
    await finder.fill(search);
    // The unfiltered list can already contain the student before the debounced search settles.
    const result = enrollment
      .getByRole("button", { name, pressed: false })
      .and(enrollment.locator(".enrollment-choice:only-of-type"));
    await result.click();
    await enrollment.getByRole("button", { name, pressed: true }).waitFor();
    await enrollment.getByText(count + " de 50", { exact: true }).waitFor();
  }
  await selectStudent("lucia lopez", /^Lucía López/, 1);
  await selectStudent("Camila", /^Camila Castillo/, 2);
  await click("Revisar selección");
  await enrollment.getByRole("button", { name: /Quitar Lucía/ }).click();
  await enrollment
    .getByRole("button", { name: "Inscribir 1 alumno" })
    .waitFor();
  await click("Volver");
  await selectStudent("lucia lopez", /^Lucía López/, 2);
  await click("Revisar selección");
  await click("Inscribir 2 alumnos");
  await enrollment.getByRole("button", { name: "Retirar" }).nth(1).waitFor();
  for (const name of ["Lucía López", "Camila Castillo"])
    await enrollment.getByText(name, { exact: true }).waitFor();
  await sql("UPDATE @persons SET user_id=NULL WHERE user_id=?", id).run();
  await sql("UPDATE @user SET role='student' WHERE id=?", id).run();
  await sql("UPDATE @persons SET user_id=? WHERE id=1", id).run();
  await serverPage("", "Código de barras");
  await serverPage("page=hoy", "Código de barras");
  await page.goto(origin + "/portal");
  await checkHome("Carné");
  await page.getByRole("img", { name: "Código de barras" }).waitFor();
  assert.equal(await page.getByText("Escanear QR de clase").count(), 0);
  const medicalButton = page.getByRole("button", {
    name: "Ficha médica y emergencias",
  });
  assert.equal(await medicalButton.count(), 0);
  await sql("UPDATE @persons SET birthDate='1992-02-29' WHERE id=1").run();
  await page.reload();
  await medicalButton.click();
  await page.getByLabel("Alergias").fill("Prueba");
  await page.getByLabel("Teléfono").fill("55555555");
  await click("Guardar");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(
    (
      await sql(
        "SELECT emergency_phone FROM @medical WHERE person_id=1",
      ).first()
    ).emergency_phone,
    "55555555",
  );
  await sql("UPDATE @persons SET birthDate='2012-02-29' WHERE id=1").run();
  await click("Horario");
  await page.locator('.family-month time[aria-current="date"]').waitFor();
  await shot(phone ? "month-mobile" : "month-desktop");
  await click("Mes siguiente");
  await page.locator(".family-month time").first().waitFor();
  assert.equal(
    await page.locator('.family-month time[aria-current="date"]').count(),
    0,
  );
  await click("Mes anterior");
  await page.locator('.family-month time[aria-current="date"]').waitFor();
  await page
    .getByText(/Juvenil avanzado/)
    .filter({ visible: true })
    .first()
    .waitFor();
  if (!phone)
    await sql(
      "INSERT INTO @rankRequirement(public_id,rankId,name,unit,levelNeeded) SELECT lower(hex(randomblob(16))),id,'Taegeuk 6 · Yuk Jang','level',8 FROM @ranks WHERE code='GUP_3'",
    ).run();
  await click("Progreso");
  await page.getByRole("heading", { name: "Progreso" }).waitFor();
  await page.getByText("Preparación para el Shinsa").waitFor();
  await page
    .locator(".progress-summary")
    .getByText("Taegeuk 6 · Yuk Jang", { exact: true })
    .waitFor();
  await page.getByText("0 de 1", { exact: true }).waitFor();
  await page
    .getByText(/Sin evaluar/)
    .first()
    .waitFor();
  await shot(phone ? "shinsa-phone" : "shinsa-wide");
  await page.getByText("Todos los requisitos y evaluaciones").click();
  await page.getByText("Niveles de poomsae").click();
  await page.getByText("Dominado", { exact: true }).waitFor();
  const upcoming = Temporal.Now.zonedDateTimeISO("America/Managua")
    .add({ months: 1 })
    .with({ day: phone ? 11 : 10, hour: 10 }).epochMilliseconds;
  const slot = await sql(
    "INSERT INTO @classSession(start_time,end_time) VALUES(?,?) RETURNING id",
    upcoming,
    upcoming + 3600000,
  ).first();
  await sql(
    "INSERT INTO @classSessionGroup(session_id,group_id) VALUES(?,1)",
    slot.id,
  ).run();
  await page.goto(origin + "/portal?page=horario");
  await click("Mes siguiente");
  await page
    .getByRole("button", { name: /Justificar ausencia/ })
    .first()
    .click();
  await page.getByLabel("Motivo de la ausencia").fill("Viaje familiar");
  await click("Enviar solicitud");
  const pendingCell = page.locator('.family-month [data-status="pending"]');
  await pendingCell.waitFor();
  if (phone) {
    await page.locator(".absence-legend").getByText("Pendiente").waitFor();
    await pendingCell.locator("svg").waitFor();
    assert.equal((await pendingCell.locator("strong").boundingBox()).width, 1);
  } else await pendingCell.getByText("Pendiente").waitFor();
  await shot(phone ? "absence-mobile" : "absence-wide");
  await sql("UPDATE @user SET role='admin' WHERE id=?", id).run();
  await page.goto(origin + "/portal?page=ausencias");
  const inbox = page.getByRole("region", { name: "Solicitudes de ausencia" });
  await inbox.getByText(/Viaje familiar/).waitFor();
  for (const width of phone ? [320, 390] : [1366]) {
    await page.setViewportSize({ width, height: phone ? 844 : 900 });
    const [accept, reject] = await Promise.all(
      ["Aceptar", "Rechazar"].map((name) =>
        inbox.getByRole("button", { name }).boundingBox(),
      ),
    );
    assert.equal(accept.y, reject.y);
    assert.ok(
      accept.x + accept.width <= reject.x && reject.x + reject.width <= width,
    );
  }
  await shot(phone ? "review-mobile" : "review-wide");
  await inbox.locator(".absence-link").first().click();
  await page.getByRole("table", { name: "Alumnos inscritos" }).waitFor();
  await inbox.getByText(/Viaje familiar/).waitFor();
  await shot(phone ? "single-mobile" : "single-wide");
  await inbox
    .getByRole("button", { name: phone ? "Rechazar" : "Aceptar" })
    .click();
  await inbox
    .getByText(phone ? "Ausente" : "Justificada", { exact: true })
    .waitFor();
  await page
    .getByRole("heading", { name: "Solicitudes de ausencia" })
    .evaluate((el) => el.scrollIntoView({ block: "center" }));
  await shot(phone ? "decision-mobile" : "decision-wide");
  assert.equal(
    (
      await sql(
        "SELECT decision FROM @absence_request WHERE session_id=?",
        slot.id,
      ).first()
    ).decision,
    phone ? "absent" : "excused",
  );
  await page.goto(origin + "/portal?page=ausencias");
  await click("Revisadas");
  await inbox
    .getByText(/Viaje familiar/)
    .first()
    .waitFor();
  await shot(phone ? "reviewed-mobile" : "reviewed-wide");
  await sql("UPDATE @user SET role='student' WHERE id=?", id).run();
  {
    const now = Temporal.Now.zonedDateTimeISO("America/Managua").with({
      hour: phone ? 15 : 17,
      minute: 0,
    });
    for (const [n, status] of [
      "present",
      "excused",
      "present",
      "absent",
      "present",
    ].entries()) {
      const start = now.subtract({ days: n + 1 }).epochMilliseconds;
      const past = await sql(
        "INSERT INTO @classSession(state,start_time,end_time) VALUES('completed',?,?) RETURNING id",
        start,
        start + 3600000,
      ).first();
      await sql(
        "INSERT INTO @classSessionGroup(session_id,group_id) VALUES(?,1)",
        past.id,
      ).run();
      await sql(
        "INSERT INTO @class_roster(session_id,person_id) VALUES(?,1)",
        past.id,
      ).run();
      await sql(
        "INSERT INTO @attendance(session_id,person_id,status) VALUES(?,1,?)",
        past.id,
        status,
      ).run();
    }
    if (!phone) {
      await sql(
        "INSERT INTO @milestone(public_id,name,metric,target,window,length,starts_on,repeatable) VALUES(?,?,'classes',10,'months',1,'2025-01-01',0)",
        "a".repeat(32),
        "10 clases completadas",
      ).run();
      await sql(
        "INSERT INTO @badge(public_id,milestone_id,student_id,period_start,period_end,scope,value,actor,recorded_at) VALUES(?,?,1,'2025-01-01','2026-12-31','once',10,?,?)",
        "b".repeat(32),
        "a".repeat(32),
        id,
        now.subtract({ days: 1 }).add({ hours: 1 }).epochMilliseconds,
      ).run();
    }
  }
  await page.goto(origin + "/portal?page=historial");
  await page.getByText("10 clases completadas").waitFor();
  await page.locator(".activity-entry").getByText("Presente").first().waitFor();
  await shot(phone ? "history-mobile" : "history-wide");
  await click("Ausencias");
  await page
    .locator(".activity-entry")
    .getByText("Ausente", { exact: true })
    .first()
    .waitFor();
  await shot(phone ? "history-absence-mobile" : "history-absence-wide");
  await sql("UPDATE @user SET role='admin' WHERE id=?", id).run();
  const record = await sql(
    "SELECT student_id FROM @registration WHERE person_id=1",
  ).first();
  await page.goto(origin + "/portal?page=expediente&id=" + record.student_id);
  await page.getByRole("tab", { name: "Historial" }).click();
  await page.getByText("10 clases completadas").waitFor();
  await page.locator(".activity-entry").getByText("Presente").first().waitFor();
  await shot(phone ? "admin-history-mobile" : "admin-history-wide");
  await click("Ausencias");
  await page
    .locator(".activity-entry")
    .getByText("Ausente", { exact: true })
    .first()
    .waitFor();
  await page.getByRole("tab", { name: "Perfil" }).click();
  await page.getByRole("heading", { name: "Datos personales" }).waitFor();
  await sql("UPDATE @user SET role='student' WHERE id=?", id).run();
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

import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { birthDateLimits, ENTITY_KEYS, RECORD_FIELDS, today } from "../public/js/config/schema.js";
import { pluralize } from "../public/js/utils/formatters.js";
import { validateField } from "../public/js/utils/validators.js";
import { createAcademicServer } from "../server/index.js";

const program = { nombre: "Desarrollo de Software", codigo: "1001", nivel: "Tecnólogo", duracion: 24, estado: true };
const learner = {
  nombres: "María José", apellidos: "Pérez Gómez", documento: "1000100010", telefono: "+573001234567",
  correo: "aprendiz@example.test", fechaNacimiento: "2000-02-29", ciudad: "Neiva", estado: "Activo",
};
const instructor = {
  nombres: "Ana", apellidos: "López", documento: "2000200020", correo: "tutora@example.test",
  especialidad: "Desarrollo de software", estado: true,
};
const course = { nombre: "Introducción a Java", descripcion: "Descripción del contenido", horas: 48, instructorId: 1, estado: "Disponible" };
const enrollment = { aprendizId: "demo_1", cursoId: "1", fechaMatricula: "2025-01-20", estado: "Matriculado" };
const newEnrollment = { ...enrollment, fechaMatricula: today() };
const grade = { matriculaId: "demo_2", nota: 4.5, fecha: "2025-01-21", observacion: "Buen trabajo" };

const valid = {
  programas: program, aprendices: learner, instructores: instructor,
  cursos: course, matriculas: enrollment, calificaciones: grade,
};

async function setup(t) {
  const directory = await mkdtemp(join(tmpdir(), "academica-"));
  const file = join(directory, "fixture.json");
  await writeFile(file, JSON.stringify({
    programas: [],
    aprendices: [{ id: "demo_1", ...learner }],
    instructores: [{ id: "1", ...instructor }, { id: "tutor-2", ...instructor, estado: false, documento: "3000300030", correo: "tutor2@example.test" }],
    cursos: [{ id: "1", ...course }, { id: "2", ...course, nombre: "Bases de datos", estado: "Cerrado" }],
    matriculas: [{ id: "demo_2", ...enrollment, cursoId: 1 }],
    calificaciones: [],
  }));
  const server = await createAcademicServer({ file, log: () => {} });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  t.after(async () => {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections();
    });
    await rm(file);
    await rmdir(directory);
  });

  async function api(path, method = "GET", payload) {
    const response = await fetch(origin + path, {
      method,
      ...(payload === undefined ? {} : { body: JSON.stringify(payload), headers: { "Content-Type": "application/json" } }),
    });
    return { status: response.status, body: await response.json(), location: response.headers.get("location") };
  }

  return { api, origin, file };
}

test("cada campo exige valor y respeta su tipo y sus límites en la API", async (t) => {
  const { api } = await setup(t);
  for (const entity of ENTITY_KEYS) {
    for (const field of RECORD_FIELDS[entity]) {
      const { name } = field;
      const { [name]: unused, ...missing } = valid[entity];
      const mutators = [{ ...valid[entity], [name]: null }, { ...valid[entity], [name]: [] }];
      if (!field.automaticDate) mutators.push(missing);

      if (field.maxLength) {
        mutators.push({ ...valid[entity], [name]: "a".repeat(field.minLength - 1) });
        const character = name === "codigo" ? "9" : "a";
        mutators.push({ ...valid[entity], [name]: character.repeat(field.maxLength + 1) });
        mutators.push({ ...valid[entity], [name]: " ".repeat(field.maxLength) + "a" });
      }
      if (field.options) mutators.push({ ...valid[entity], [name]: "desconocido" });
      if (field.targetEntity) {
        for (const value of ["no-existe", "z".repeat(49), 1.5, -1, Number.MAX_SAFE_INTEGER + 1]) {
          mutators.push({ ...valid[entity], [name]: value });
        }
      }
      if (field.type === "number") {
        for (const value of [field.min - 1, field.max + 1, String(field.min), field.min + field.step / 2]) {
          mutators.push({ ...valid[entity], [name]: value });
        }
      }
      if (field.type === "date") {
        for (const value of ["2025-02-29", "2025-02-30", "1899-12-31", "9999-01-01", "2025-2-1", "2025-01-20T00:00:00Z"]) {
          mutators.push({ ...valid[entity], [name]: value });
        }
      }
      for (const body of mutators) {
        const result = await api("/" + entity, "POST", body);
        assert.equal(result.status, 422, entity + "." + name);
        assert.ok(result.body.fields[name], entity + "." + name);
      }
    }
  }
  for (const [name, value] of [
    ["nombres", "123"], ["nombres", "  "], ["nombres", "\u0301\u0301"], ["nombres", "Ana\u200b"], ["documento", "12a345"], ["telefono", "+5712+12345"],
    ["correo", "a..b@example.test"], ["correo", "persona@-ejemplo.test"],
    ["correo", "a".repeat(65) + "@example.test"], ["ciudad", "\u0000Bogotá"], ["ciudad", "A95---"],
    ["ciudad", "neivaasd".repeat(9)], ["documento", "0000000000"], ["telefono", "+0000000000"],
  ]) {
    const { status, body } = await api("/aprendices", "POST", { ...learner, [name]: value });
    assert.equal(status, 422);
    assert.ok(body.fields[name]);
  }
  for (const codigo of ["ADSO", "12-34", "12e4", "12 34", 1001]) {
    const { status, body } = await api("/programas", "POST", { ...program, codigo });
    assert.equal(status, 422);
    assert.ok(body.fields.codigo);
  }
});

test("CRUD guarda los valores límite, acepta las dos formas de los vínculos y persiste los cambios", async (t) => {
  const { api, file } = await setup(t);
  const codigo = "0" + "9".repeat(19);
  const programResult = await api("/programas", "POST", { ...program, codigo, duracion: 48 });
  assert.equal(programResult.status, 201);
  assert.equal(programResult.body.codigo, codigo);
  const url = programResult.location;
  assert.equal((await api(url)).body.duracion, 48);
  assert.equal((await api(url, "PATCH", { duracion: 1 })).body.duracion, 1);
  assert.equal((await api(url, "PUT", { estado: false })).status, 422);
  assert.equal((await api(url, "PUT", { ...program, estado: false })).body.estado, false);

  const teacher = await api("/instructores", "POST", { ...instructor, nombres: "A".repeat(60), documento: "9".repeat(15), correo: "nueva@example.test" });
  assert.equal(teacher.status, 201);
  const courseResult = await api("/cursos", "POST", { ...course, descripcion: "A".repeat(1000), horas: 500, instructorId: teacher.body.id });
  assert.equal(courseResult.status, 201);
  assert.equal(courseResult.body.instructorId, teacher.body.id);
  assert.equal((await api(courseResult.location, "PATCH", { instructorId: "1", horas: 4 })).body.instructorId, 1);
  assert.equal((await api(courseResult.location, "PATCH", { instructorId: 1 })).body.instructorId, 1);

  const enrollmentResult = await api("/matriculas", "POST", { ...newEnrollment, cursoId: courseResult.body.id });
  assert.equal(enrollmentResult.status, 201);
  assert.equal(enrollmentResult.body.aprendizId, "demo_1");
  const gradeResult = await api("/calificaciones", "POST", {
    ...grade, matriculaId: enrollmentResult.body.id, fecha: today(), nota: 0, observacion: "Línea válida\n".padEnd(1000, "A"),
  });
  assert.equal(gradeResult.status, 201);
  assert.equal((await api(gradeResult.location, "PATCH", { nota: 5 })).body.nota, 5);

  const persisted = JSON.parse(await readFile(file, "utf8"));
  assert.equal(persisted.calificaciones[0].nota, 5);
  assert.equal(persisted.programas[0].estado, false);
  assert.equal((await api(url, "DELETE")).status, 200);
  assert.equal((await api(url)).status, 404);
});

test("evita duplicados, bajas con dependencias y cambios que invalidan el historial", async (t) => {
  const { api, file } = await setup(t);
  const simultaneous = await Promise.all([
    api("/programas", "POST", program),
    api("/programas", "POST", { ...program, codigo: " 1001 " }),
  ]);
  assert.deepEqual(simultaneous.map(({ status }) => status).sort(), [201, 409]);

  assert.equal((await api("/aprendices", "POST", learner)).status, 409);
  assert.equal((await api("/aprendices", "POST", { ...learner, documento: "99999", correo: learner.correo.toUpperCase() })).status, 409);
  assert.equal((await api("/instructores", "POST", instructor)).status, 409);
  assert.equal((await api("/matriculas", "POST", newEnrollment)).status, 409);
  assert.equal((await api("/cursos", "POST", { ...course, instructorId: "tutor-2" })).status, 422);
  assert.equal((await api("/matriculas", "POST", { ...newEnrollment, cursoId: 2 })).status, 422);
  assert.equal((await api("/calificaciones", "POST", { ...grade, fecha: "2025-01-19" })).status, 422);

  assert.equal((await api("/calificaciones", "POST", grade)).status, 201);
  assert.equal((await api("/calificaciones", "POST", grade)).status, 409);
  assert.equal((await api("/matriculas/demo_2", "PATCH", { cursoId: 2, estado: "Finalizado" })).status, 422);
  assert.equal((await api("/matriculas/demo_2", "PATCH", { fechaMatricula: "2025-01-22" })).status, 422);
  const tooYoungAtEnrollment = await api("/aprendices/demo_1", "PATCH", { fechaNacimiento: "2011-01-21" });
  assert.equal(tooYoungAtEnrollment.status, 422);
  assert.match(tooYoungAtEnrollment.body.fields.fechaNacimiento, /en la fecha de sus matrículas/);

  const before = await readFile(file, "utf8");
  for (const url of ["/instructores/1", "/aprendices/demo_1", "/cursos/1", "/matriculas/demo_2"]) {
    assert.equal((await api(url, "DELETE")).status, 409, url);
  }
  assert.equal(await readFile(file, "utf8"), before);

  assert.equal((await api("/instructores/1", "PATCH", { estado: false })).status, 200);
  assert.equal((await api("/cursos/1", "PATCH", { estado: "Cerrado" })).status, 200);
  assert.equal((await api("/matriculas/demo_2", "PATCH", { estado: "Finalizado" })).status, 200);
  assert.equal((await api("/aprendices/demo_1", "PATCH", { estado: "Inactivo" })).status, 200);
  assert.equal((await api("/matriculas/demo_2", "PATCH", { estado: "Matriculado" })).status, 422);
  const [savedGrade] = (await api("/calificaciones")).body;
  assert.equal((await api("/calificaciones/" + savedGrade.id, "DELETE")).status, 200);
  assert.equal((await api("/matriculas/demo_2", "PATCH", { estado: "Retirado" })).status, 200);
  assert.equal((await api("/calificaciones", "POST", grade)).status, 422);
  assert.equal((await api("/matriculas/demo_2", "DELETE")).status, 200);
  assert.equal((await api("/aprendices/demo_1", "DELETE")).status, 200);
});

test("rechaza solicitudes inválidas y aplica el límite de bytes incluso sin Content-Length", async (t) => {
  const { api, origin, file } = await setup(t);
  const before = await readFile(file, "utf8");
  for (const invalid of [{}, [], "texto", null, { id: "elegido", ...program }, { ...program, desconocido: 42 }]) {
    assert.equal((await api("/programas", "POST", invalid)).status, 400);
  }
  assert.equal((await api("/programas", "POST", { ...program, nombre: "é".repeat(9000) })).status, 413);
  assert.equal((await api("/programas/" + "x".repeat(49))).status, 400);
  assert.equal((await api("/programas/" + "x".repeat(300))).status, 414);
  assert.equal((await api("/programas", "DELETE")).status, 405);
  assert.equal((await api("/message.json")).status, 404);

  const jsonHeaders = { "Content-Type": "application/json" };
  for (const [body, headers, code] of [
    ["{mal", jsonHeaders, 400],
    [Buffer.from([0x22, 0xff, 0x22]), jsonHeaders, 400],
    ["{}", { "Content-Type": "text/plain" }, 415],
  ]) {
    assert.equal((await fetch(origin + "/programas", { method: "POST", headers, body })).status, code);
  }

  const status = await new Promise((resolve, reject) => {
    const req = request(origin + "/programas", { method: "POST", headers: jsonHeaders }, (res) => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on("error", reject);
    req.write("a".repeat(10 * 1024));
    req.end("b".repeat(10 * 1024));
  });
  assert.equal(status, 413);
  assert.equal(await readFile(file, "utf8"), before);

  const page = await fetch(origin);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /id="editor-panel"/);
  const module = await fetch(origin + "/js/config/schema.js", { method: "HEAD" });
  assert.equal(module.status, 200);
  assert.match(module.headers.get("content-type"), /javascript/);
});

test("una asignación simultánea a la eliminación del registro relacionado nunca deja vínculos rotos", async (t) => {
  const { api } = await setup(t);
  const newInstructor = await api("/instructores", "POST", {
    ...instructor, correo: "carrera@example.test", documento: "4010101010",
  });
  assert.equal(newInstructor.status, 201);
  const [assignment, deletion] = await Promise.all([
    api("/cursos", "POST", { ...course, instructorId: newInstructor.body.id }),
    api(newInstructor.location, "DELETE"),
  ]);
  assert.ok(
    (assignment.status === 201 && deletion.status === 409) ||
    (assignment.status === 422 && deletion.status === 200)
  );
});

test("la fecha civil se calcula para Colombia y los límites de edad respetan los días bisiestos", () => {
  assert.equal(today(new Date("2026-12-03T04:59:59Z")), "2026-12-02");
  assert.equal(today(new Date("2026-12-03T05:00:00Z")), "2026-12-03");
  assert.equal(birthDateLimits("2024-02-29").max, "2010-02-28");
  assert.equal(birthDateLimits("2026-02-28").max, "2012-02-28");
  assert.equal(birthDateLimits("2026-03-01").max, "2012-03-01");
});

test("la edad mínima y máxima se aplican al día exacto de cumpleaños", async (t) => {
  const { api } = await setup(t);
  const { min, max } = birthDateLimits();
  const record = { ...learner, documento: "3111111111", correo: "limites@example.test" };
  const adjacentDate = (value, offset) => {
    const date = new Date(value);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  };

  for (const [fechaNacimiento, reason] of [
    ["1900-01-01", /máxima/],
    [adjacentDate(min, -1), /máxima/],
    [adjacentDate(max, 1), /al menos/],
    [today(), /al menos/],
  ]) {
    const result = await api("/aprendices", "POST", { ...record, fechaNacimiento });
    assert.equal(result.status, 422);
    assert.match(result.body.fields.fechaNacimiento, reason);
  }
  const young = await api("/aprendices", "POST", { ...record, fechaNacimiento: max });
  assert.equal(young.status, 201);
  assert.equal((await api(young.location, "PATCH", { fechaNacimiento: min })).status, 200);
});

test("las nuevas matrículas usan la fecha local y preservan los vínculos y fechas históricas", async (t) => {
  const { api } = await setup(t);
  const secondCourse = await api("/cursos", "POST", course);
  const { fechaMatricula, ...data } = { ...newEnrollment, cursoId: secondCourse.body.id };

  for (const invalidDate of [enrollment.fechaMatricula, "9999-01-01"]) {
    const result = await api("/matriculas", "POST", { ...data, fechaMatricula: invalidDate });
    assert.equal(result.status, 422);
    assert.ok(result.body.fields.fechaMatricula);
  }
  for (const estado of ["Finalizado", "Retirado"]) {
    const result = await api("/matriculas", "POST", { ...data, estado });
    assert.equal(result.status, 422);
    assert.match(result.body.fields.estado, /iniciar/);
  }

  await api("/instructores/1", "PATCH", { estado: false });
  const unavailable = await api("/matriculas", "POST", data);
  assert.equal(unavailable.status, 422);
  assert.match(unavailable.body.fields.cursoId, /instructor activo/);
  await api("/instructores/1", "PATCH", { estado: true });
  await api("/aprendices/demo_1", "PATCH", { estado: "Inactivo" });
  const inactive = await api("/matriculas", "POST", data);
  assert.equal(inactive.status, 422);
  assert.match(inactive.body.fields.aprendizId, /activo/);
  await api("/aprendices/demo_1", "PATCH", { estado: "Activo" });

  const created = await api("/matriculas", "POST", data);
  assert.equal(created.status, 201);
  assert.equal(created.body.fechaMatricula, fechaMatricula);
  const historical = await api("/matriculas/demo_2", "PATCH", { estado: "Finalizado" });
  assert.equal(historical.status, 200);
  assert.equal(historical.body.fechaMatricula, enrollment.fechaMatricula);

  const editDate = await api("/matriculas/demo_2", "PATCH", { fechaMatricula });
  assert.equal(editDate.status, 422);
  assert.match(editDate.body.fields.fechaMatricula, /no se puede cambiar/);
  const editCourse = await api("/matriculas/demo_2", "PUT", { ...enrollment, cursoId: secondCourse.body.id });
  assert.equal(editCourse.status, 422);
  assert.match(editCourse.body.fields.cursoId, /no se puede cambiar/);

  const originalGrade = await api("/calificaciones", "POST", grade);
  assert.equal(originalGrade.status, 201);
  const moved = await api(originalGrade.location, "PATCH", { matriculaId: created.body.id, fecha: today() });
  assert.equal(moved.status, 422);
  assert.match(moved.body.fields.matriculaId, /no se puede cambiar/);
  for (const invalidDate of [enrollment.fechaMatricula, "9999-01-01"]) {
    const rejected = await api("/calificaciones", "POST", { ...grade, matriculaId: created.body.id, fecha: invalidDate });
    assert.equal(rejected.status, 422);
    assert.ok(rejected.body.fields.fecha);
  }
});

test("la reactivacion de matricula bloqueada reporta el error sobre el campo estado accionable", async (t) => {
  const { api } = await setup(t);
  await api("/matriculas/demo_2", "PATCH", { estado: "Retirado" });

  await api("/aprendices/demo_1", "PATCH", { estado: "Inactivo" });
  const inactiveLearner = await api("/matriculas/demo_2", "PATCH", { estado: "Matriculado" });
  assert.equal(inactiveLearner.status, 422);
  assert.ok(inactiveLearner.body.fields.estado);
  assert.equal(inactiveLearner.body.fields.aprendizId, undefined);
  await api("/aprendices/demo_1", "PATCH", { estado: "Activo" });

  await api("/cursos/1", "PATCH", { estado: "Cerrado" });
  const closedCourse = await api("/matriculas/demo_2", "PATCH", { estado: "Matriculado" });
  assert.equal(closedCourse.status, 422);
  assert.ok(closedCourse.body.fields.estado);
  assert.equal(closedCourse.body.fields.cursoId, undefined);
  await api("/cursos/1", "PATCH", { estado: "Disponible" });

  await api("/instructores/1", "PATCH", { estado: false });
  const inactiveInstructor = await api("/matriculas/demo_2", "PATCH", { estado: "Matriculado" });
  assert.equal(inactiveInstructor.status, 422);
  assert.ok(inactiveInstructor.body.fields.estado);
  await api("/instructores/1", "PATCH", { estado: true });

  const reactivated = await api("/matriculas/demo_2", "PATCH", { estado: "Matriculado" });
  assert.equal(reactivated.status, 200);
  assert.equal(reactivated.body.estado, "Matriculado");
});

test("todas las notas validas de 0.0 a 5.0 con un decimal y pluralizaciones en español pasan sin error", () => {
  const notaField = RECORD_FIELDS.calificaciones.find((field) => field.name === "nota");
  for (let i = 0; i <= 50; i++) {
    assert.equal(validateField(notaField, i / 10), "", `nota ${i / 10}`);
  }
  assert.equal(pluralize(1, "mes", "meses"), "1 mes");
  assert.equal(pluralize(24, "mes", "meses"), "24 meses");
  assert.equal(pluralize(1, "disponible", "disponibles"), "1 disponible");
  assert.equal(pluralize(0, "curso", "cursos"), "0 cursos");
});

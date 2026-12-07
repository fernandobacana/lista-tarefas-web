// Testes da lógica. Rodar com: node --test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
    diasAte, somarDias, hojeISO, grupoDoPrazo, textoPrazo, criarTarefa,
    filtrar, agrupar, cargaPorDia, materias, exemplos,
} from "./tarefas.js";

const HOJE = "2026-12-07";

test("conta dias certo, inclusive virando mês e ano", () => {
    assert.equal(diasAte("2026-12-10", HOJE), 3);
    assert.equal(diasAte("2026-12-01", HOJE), -6);
    assert.equal(diasAte("2027-01-02", "2026-12-30"), 3);
    assert.equal(somarDias("2026-02-27", 2), "2026-03-01");    // 2026 não é bissexto
    assert.equal(somarDias("2028-02-28", 1), "2028-02-29");    // 2028 é
});

test("hojeISO usa a data local", () => {
    assert.equal(hojeISO(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
});

test("separa em grupos pelo prazo", () => {
    const g = (prazo) => grupoDoPrazo({ prazo }, HOJE);
    assert.equal(g("2026-12-06"), "atrasadas");
    assert.equal(g("2026-12-07"), "hoje");
    assert.equal(g("2026-12-08"), "amanha");
    assert.equal(g("2026-12-14"), "semana");
    assert.equal(g("2026-12-15"), "depois");
    assert.equal(g(""), "sem-prazo");
});

test("texto do prazo", () => {
    assert.equal(textoPrazo("2026-12-07", HOJE), "hoje");
    assert.equal(textoPrazo("2026-12-08", HOJE), "amanhã");
    assert.equal(textoPrazo("2026-12-10", HOJE), "em 3 dias");
    assert.equal(textoPrazo("2026-12-06", HOJE), "atrasada desde ontem");
    assert.equal(textoPrazo("2026-12-04", HOJE), "atrasada há 3 dias");
    assert.equal(textoPrazo("", HOJE), "");
});

test("não cria tarefa sem título e tira espaços", () => {
    assert.throws(() => criarTarefa("   "));
    const t = criarTarefa("  Estudar C  ", " Programação ");
    assert.equal(t.titulo, "Estudar C");
    assert.equal(t.materia, "Programação");
    assert.equal(t.feita, false);
    assert.notEqual(criarTarefa("a").id, criarTarefa("a").id);
});

test("filtros", () => {
    const lista = [
        { titulo: "a", materia: "C", prazo: "2026-12-07", feita: false },
        { titulo: "b", materia: "BD", prazo: "2026-12-08", feita: true },
        { titulo: "c", materia: "C", prazo: "", feita: false },
    ];
    assert.equal(filtrar(lista).length, 2);                                   // padrão: pendentes
    assert.equal(filtrar(lista, { situacao: "feitas" }).length, 1);
    assert.equal(filtrar(lista, { situacao: "todas", materia: "C" }).length, 2);
    assert.equal(filtrar(lista, { situacao: "todas", dia: "2026-12-08" })[0].titulo, "b");
});

test("agrupa e ordena por prazo", () => {
    const lista = [
        { titulo: "z", prazo: "2026-12-12" },
        { titulo: "a", prazo: "2026-12-09" },
        { titulo: "x", prazo: "" },
    ];
    const g = agrupar(lista, HOJE);
    assert.deepEqual(g.semana.map((t) => t.titulo), ["a", "z"]);
    assert.equal(g["sem-prazo"].length, 1);
    assert.equal(g.hoje.length, 0);
});

test("carga dos próximos dias ignora as feitas", () => {
    const lista = [
        { prazo: "2026-12-07", feita: false },
        { prazo: "2026-12-07", feita: true },
        { prazo: "2026-12-09", feita: false },
        { prazo: "2026-12-30", feita: false },   // fora dos 14 dias
    ];
    const carga = cargaPorDia(lista, HOJE);
    assert.equal(carga.length, 14);
    assert.equal(carga[0].total, 1);
    assert.equal(carga[2].total, 1);
    assert.equal(carga.reduce((s, d) => s + d.total, 0), 2);
});

test("lista de matérias sem repetir e sem vazio", () => {
    assert.deepEqual(materias([{ materia: "C" }, { materia: "" }, { materia: "BD" }, { materia: "C" }]), ["BD", "C"]);
});

test("exemplos têm prazos relativos a hoje", () => {
    const ex = exemplos(HOJE);
    assert.ok(ex.length >= 8);
    assert.ok(ex.some((t) => grupoDoPrazo(t, HOJE) === "atrasadas" && !t.feita));
    assert.ok(ex.some((t) => grupoDoPrazo(t, HOJE) === "hoje"));
});

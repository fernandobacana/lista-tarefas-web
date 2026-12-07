// Regras da lista de tarefas, sem nada de tela (dá pra testar no Node).
// Datas são strings "AAAA-MM-DD", que é o formato do <input type="date">.

const UM_DIA = 24 * 60 * 60 * 1000;

// "2026-12-07" -> número de dias desde 1970, sem fuso horário atrapalhando
function diaAbsoluto(dataISO) {
    const [a, m, d] = dataISO.split("-").map(Number);
    return Date.UTC(a, m - 1, d) / UM_DIA;
}

export function hojeISO(agora = new Date()) {
    const a = agora.getFullYear();
    const m = String(agora.getMonth() + 1).padStart(2, "0");
    const d = String(agora.getDate()).padStart(2, "0");
    return `${a}-${m}-${d}`;
}

export function somarDias(dataISO, n) {
    const ms = (diaAbsoluto(dataISO) + n) * UM_DIA;
    return new Date(ms).toISOString().slice(0, 10);
}

// quantos dias faltam (negativo = já passou)
export function diasAte(prazo, hoje) {
    return diaAbsoluto(prazo) - diaAbsoluto(hoje);
}

export function grupoDoPrazo(tarefa, hoje) {
    if (!tarefa.prazo) return "sem-prazo";
    const dias = diasAte(tarefa.prazo, hoje);
    if (dias < 0) return "atrasadas";
    if (dias === 0) return "hoje";
    if (dias === 1) return "amanha";
    if (dias <= 7) return "semana";
    return "depois";
}

export const GRUPOS = [
    { id: "atrasadas", titulo: "Atrasadas" },
    { id: "hoje", titulo: "Hoje" },
    { id: "amanha", titulo: "Amanhã" },
    { id: "semana", titulo: "Próximos 7 dias" },
    { id: "depois", titulo: "Mais pra frente" },
    { id: "sem-prazo", titulo: "Sem prazo" },
];

// texto curto do prazo: "hoje", "amanhã", "em 3 dias", "atrasada há 2 dias"
export function textoPrazo(prazo, hoje) {
    if (!prazo) return "";
    const dias = diasAte(prazo, hoje);
    if (dias === 0) return "hoje";
    if (dias === 1) return "amanhã";
    if (dias === -1) return "atrasada desde ontem";
    if (dias < 0) return `atrasada há ${-dias} dias`;
    return `em ${dias} dias`;
}

export function criarTarefa(titulo, materia = "", prazo = "") {
    titulo = titulo.trim();
    if (!titulo) throw new Error("A tarefa precisa de um título");
    return {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        titulo,
        materia: materia.trim(),
        prazo: prazo || "",
        feita: false,
        criadaEm: new Date().toISOString(),
    };
}

// aplica os filtros da tela
export function filtrar(tarefas, { situacao = "pendentes", materia = "", dia = "" } = {}) {
    return tarefas.filter((t) => {
        if (situacao === "pendentes" && t.feita) return false;
        if (situacao === "feitas" && !t.feita) return false;
        if (materia && t.materia !== materia) return false;
        if (dia && t.prazo !== dia) return false;
        return true;
    });
}

// separa por grupo e ordena por prazo dentro de cada um
export function agrupar(tarefas, hoje) {
    const grupos = Object.fromEntries(GRUPOS.map((g) => [g.id, []]));
    for (const t of tarefas) grupos[grupoDoPrazo(t, hoje)].push(t);
    for (const lista of Object.values(grupos)) {
        lista.sort((a, b) => (a.prazo || "9999").localeCompare(b.prazo || "9999") || a.titulo.localeCompare(b.titulo));
    }
    return grupos;
}

// quantas tarefas pendentes vencem em cada um dos próximos N dias
export function cargaPorDia(tarefas, hoje, n = 14) {
    const dias = [];
    for (let i = 0; i < n; i++) {
        const data = somarDias(hoje, i);
        dias.push({ data, total: tarefas.filter((t) => !t.feita && t.prazo === data).length });
    }
    return dias;
}

export function materias(tarefas) {
    return [...new Set(tarefas.map((t) => t.materia).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}

// tarefas de exemplo, com prazos a partir de hoje (botão "ver com exemplos")
export function exemplos(hoje) {
    const t = (titulo, materia, emDias, feita = false) => ({
        ...criarTarefa(titulo, materia, emDias === null ? "" : somarDias(hoje, emDias)),
        feita,
    });
    return [
        t("Entregar lista 5 de exercícios", "Cálculo", -1),
        t("Revisar ponteiros e fread/fwrite", "Programação em C", 0),
        t("Fazer resumo de álgebra relacional", "Banco de Dados", 0),
        t("Prova substitutiva", "Banco de Dados", 3),
        t("Prova substitutiva", "Programação em C", 3),
        t("Prova substitutiva", "Cálculo", 4),
        t("Imprimir pedidos da semana", "Rissetolab", 1),
        t("Ler capítulo de regressão linear", "Ciência de Dados", 9),
        t("Atualizar o README do GitHub", "", null),
        t("Montar slides do Capstone", "Ciência de Dados", -6, true),
    ];
}

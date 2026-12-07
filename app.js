// Parte da tela: lê e grava no localStorage e desenha a lista.
import {
    hojeISO, textoPrazo, criarTarefa, filtrar, agrupar, cargaPorDia,
    materias, exemplos, GRUPOS, grupoDoPrazo,
} from "./tarefas.js";

const CHAVE = "prazos.tarefas";
let tarefas = carregar();
const filtro = { situacao: "pendentes", materia: "", dia: "" };

const $ = (id) => document.getElementById(id);

// ---------- localStorage ----------
// try/catch porque em aba anônima ou com o armazenamento cheio ele pode dar erro
function carregar() {
    try {
        return JSON.parse(localStorage.getItem(CHAVE)) || [];
    } catch {
        return [];
    }
}

function salvar() {
    try {
        localStorage.setItem(CHAVE, JSON.stringify(tarefas));
    } catch {
        $("erro").textContent = "Não deu pra salvar neste navegador. As tarefas somem quando fechar a página.";
    }
}

// ---------- desenho ----------
const nomesDia = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function desenharDias(hoje) {
    const carga = cargaPorDia(tarefas, hoje);
    const maior = Math.max(1, ...carga.map((d) => d.total));
    const ol = $("dias");
    ol.innerHTML = "";

    for (const { data, total } of carga) {
        const [a, m, d] = data.split("-").map(Number);
        const semana = nomesDia[new Date(a, m - 1, d).getDay()];
        const li = document.createElement("li");
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "dia";
        if (data === hoje) botao.classList.add("dia-hoje");
        if (data === filtro.dia) botao.setAttribute("aria-pressed", "true");
        botao.setAttribute("aria-label",
            `${semana} ${d}: ${total === 0 ? "nada" : total + (total === 1 ? " tarefa" : " tarefas")}`);
        // a barrinha cresce com a quantidade de tarefas do dia
        botao.innerHTML = `
            <span class="dia-semana">${semana}</span>
            <span class="dia-numero">${d}</span>
            <span class="dia-barra" style="--carga:${total / maior}"></span>
            <span class="dia-total">${total || ""}</span>`;
        botao.addEventListener("click", () => {
            filtro.dia = filtro.dia === data ? "" : data;
            if (filtro.dia) filtro.situacao = "todas";
            desenhar();
        });
        li.appendChild(botao);
        ol.appendChild(li);
    }
}

function desenharMaterias() {
    const lista = materias(tarefas);
    $("lista-materias").innerHTML = lista.map((m) => `<option value="${escapar(m)}">`).join("");

    const select = $("filtro-materia");
    if (filtro.materia && !lista.includes(filtro.materia)) filtro.materia = "";
    select.innerHTML = `<option value="">Todas as matérias</option>` +
        lista.map((m) => `<option value="${escapar(m)}">${escapar(m)}</option>`).join("");
    select.value = filtro.materia;
}

function itemTarefa(t, hoje) {
    const li = document.createElement("li");
    li.className = "tarefa";
    if (t.feita) li.classList.add("feita");
    const grupo = grupoDoPrazo(t, hoje);
    if (!t.feita && grupo === "atrasadas") li.classList.add("atrasada");

    const prazo = t.prazo
        ? `<span class="prazo">${t.feita ? formatarData(t.prazo) : textoPrazo(t.prazo, hoje)}</span>`
        : "";
    li.innerHTML = `
        <label class="marcar">
            <input type="checkbox" ${t.feita ? "checked" : ""}>
            <span class="titulo">${escapar(t.titulo)}</span>
        </label>
        <span class="info">
            ${t.materia ? `<span class="materia">${escapar(t.materia)}</span>` : ""}
            ${prazo}
        </span>
        <button type="button" class="apagar" aria-label="Apagar: ${escapar(t.titulo)}">Apagar</button>`;

    li.querySelector("input").addEventListener("change", (e) => {
        t.feita = e.target.checked;
        salvar();
        desenhar();
    });
    li.querySelector(".apagar").addEventListener("click", () => {
        tarefas = tarefas.filter((x) => x.id !== t.id);
        salvar();
        desenhar();
    });
    return li;
}

function desenharLista(hoje) {
    const visiveis = filtrar(tarefas, filtro);
    const grupos = agrupar(visiveis, hoje);
    const div = $("lista");
    div.innerHTML = "";

    if (visiveis.length === 0) {
        div.appendChild(vazio());
        return;
    }

    for (const { id, titulo } of GRUPOS) {
        if (grupos[id].length === 0) continue;
        const secao = document.createElement("section");
        secao.className = `grupo grupo-${id}`;
        secao.innerHTML = `<h2>${titulo} <span class="qtd">${grupos[id].length}</span></h2>`;
        const ul = document.createElement("ul");
        grupos[id].forEach((t) => ul.appendChild(itemTarefa(t, hoje)));
        secao.appendChild(ul);
        div.appendChild(secao);
    }
}

function vazio() {
    const p = document.createElement("div");
    p.className = "vazio";
    if (tarefas.length === 0) {
        p.innerHTML = `<p>Nenhuma tarefa ainda. Escreva a primeira ali em cima.</p>
            <button type="button" class="link">Ver com tarefas de exemplo</button>`;
        p.querySelector("button").addEventListener("click", () => {
            tarefas = exemplos(hojeISO());
            salvar();
            desenhar();
        });
    } else if (filtro.situacao === "pendentes" && !filtro.materia && !filtro.dia) {
        p.innerHTML = "<p>Tudo feito por aqui.</p>";
    } else {
        p.innerHTML = `<p>Nada com esses filtros.</p><button type="button" class="link">Limpar filtros</button>`;
        p.querySelector("button").addEventListener("click", () => {
            Object.assign(filtro, { situacao: "pendentes", materia: "", dia: "" });
            desenhar();
        });
    }
    return p;
}

function desenharResumo(hoje) {
    const pendentes = tarefas.filter((t) => !t.feita);
    const atrasadas = pendentes.filter((t) => grupoDoPrazo(t, hoje) === "atrasadas").length;
    const paraHoje = pendentes.filter((t) => t.prazo === hoje).length;
    const partes = [`${pendentes.length} ${pendentes.length === 1 ? "pendente" : "pendentes"}`];
    if (paraHoje) partes.push(`${paraHoje} pra hoje`);
    if (atrasadas) partes.push(`${atrasadas} ${atrasadas === 1 ? "atrasada" : "atrasadas"}`);
    $("resumo").textContent = tarefas.length ? partes.join(", ") : "";
}

function desenharFiltros() {
    document.querySelectorAll("[data-situacao]").forEach((b) => {
        b.setAttribute("aria-pressed", String(b.dataset.situacao === filtro.situacao));
    });
    const aviso = $("filtro-dia");
    if (filtro.dia) {
        aviso.hidden = false;
        aviso.innerHTML = `Mostrando só o dia ${formatarData(filtro.dia)}. <button type="button" class="link">Mostrar todos os dias</button>`;
        aviso.querySelector("button").addEventListener("click", () => {
            filtro.dia = "";
            desenhar();
        });
    } else {
        aviso.hidden = true;
    }
}

function desenhar() {
    const hoje = hojeISO();
    desenharResumo(hoje);
    desenharDias(hoje);
    desenharMaterias();
    desenharFiltros();
    desenharLista(hoje);
}

// ---------- utilidades ----------
function escapar(texto) {
    // o que a pessoa digita vira texto, nunca HTML
    const div = document.createElement("div");
    div.textContent = texto;
    return div.innerHTML.replace(/"/g, "&quot;");
}

function formatarData(iso) {
    const [a, m, d] = iso.split("-");
    return `${d}/${m}/${a}`;
}

// ---------- eventos ----------
$("form-nova").addEventListener("submit", (e) => {
    e.preventDefault();
    try {
        tarefas.push(criarTarefa($("titulo").value, $("materia").value, $("prazo").value));
    } catch (erro) {
        $("erro").textContent = erro.message;
        return;
    }
    $("erro").textContent = "";
    salvar();
    e.target.reset();
    $("titulo").focus();
    desenhar();
});

document.querySelectorAll("[data-situacao]").forEach((b) => {
    b.addEventListener("click", () => {
        filtro.situacao = b.dataset.situacao;
        desenhar();
    });
});

$("filtro-materia").addEventListener("change", (e) => {
    filtro.materia = e.target.value;
    desenhar();
});

$("limpar-feitas").addEventListener("click", () => {
    tarefas = tarefas.filter((t) => !t.feita);
    salvar();
    desenhar();
});

desenhar();

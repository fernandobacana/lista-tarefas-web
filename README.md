# Prazos: lista de tarefas por data de entrega

Lista de tarefas feita em **HTML, CSS e JavaScript puro** (sem framework), pensada pra quem vive de prazo: provas, listas, trabalhos.
As tarefas aparecem separadas por urgência, e no topo uma faixa mostra quantas coisas vencem em cada um dos próximos 14 dias.

**Testar:** https://fernandobacana.github.io/lista-tarefas-web/ (clique em "Ver com tarefas de exemplo" pra ver funcionando)

![Tela da lista de tarefas](captura.png)

## O que faz

- Adiciona tarefa com matéria e prazo (os dois opcionais)
- Separa em **Atrasadas, Hoje, Amanhã, Próximos 7 dias, Mais pra frente** e **Sem prazo**
- Faixa dos próximos 14 dias: a barra de cada dia cresce com a quantidade de tarefas; clicando no dia, a lista mostra só ele
- Filtros por situação (pendentes, feitas, todas) e por matéria
- Salva tudo no `localStorage`, então as tarefas continuam lá quando a página é aberta de novo
- Funciona no celular (a faixa dos dias rola pro lado)

## Como foi feito

O código está dividido em duas partes:

| Arquivo | O que tem |
|---------|-----------|
| `tarefas.js` | As regras: contar dias até o prazo, agrupar, filtrar, carga de cada dia. Não mexe na tela, por isso dá pra testar no Node |
| `app.js` | A parte da tela: desenha a lista, trata os cliques e lê/grava no `localStorage` |
| `index.html` / `style.css` | Estrutura e visual |
| `tarefas.test.mjs` | 10 testes da lógica com o `node:test` |

Algumas coisas que precisei cuidar:

- **Datas sem fuso horário.** Comparar `new Date("2026-12-07")` com a data de hoje dá diferença de um dia no Brasil, porque o JavaScript lê essa string como meia-noite UTC (21h do dia anterior aqui). Por isso as contas de dias usam `Date.UTC` com ano, mês e dia separados.
- **O que a pessoa digita nunca vira HTML.** Os textos passam por uma função `escapar()` antes de entrar na página. Se alguém digitar `<b>oi</b>`, aparece o texto, não negrito.
- **`localStorage` com `try/catch`.** Em aba anônima ou com o armazenamento cheio ele pode dar erro, e a página avisa em vez de quebrar.
- **Acessibilidade.** Todos os campos têm `<label>`, os botões de filtro usam `aria-pressed`, o resumo usa `aria-live` (leitor de tela anuncia quando muda) e tarefa atrasada tem ícone ⚠ além da cor vermelha.

## Rodar localmente

Como `app.js` usa `import`, abrir o `index.html` direto (file://) não funciona. Precisa de um servidor local:

```bash
python -m http.server
# e abrir http://localhost:8000
```

Testes (Node 18 ou mais novo):

```bash
node --test
```

// app.js - javascript que roda no navegador
// chama a API do servidor (fetch) e monta as tabelas na página

// ---------- funções que me ajudam ----------

// atalho pra não escrever document.getElementById toda hora
const $ = (id) => document.getElementById(id);

// troca os caracteres especiais do texto pra ele não virar HTML (evita XSS)
// uso em tudo que vem do banco antes de colocar na tela
function escapar(texto) {
  return String(texto === null || texto === undefined ? "" : texto)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// mostra o valor como dinheiro (R$ 99,90)
function dinheiro(valor) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// troca a data de 2026-11-30 para 30/11/2026 (o banco manda ano-mes-dia)
function formatarData(texto) {
  if (!texto) return "-"; // data_fim pode ser vazia
  const partes = String(texto).substring(0, 10).split("-"); // [ano, mes, dia]
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// o log tem data e hora: 30/11/2026 19:20
function formatarDataHora(texto) {
  if (!texto) return "-";
  return formatarData(texto) + " " + String(texto).substring(11, 16);
}

// chama a API, se o servidor responder com erro eu lanço a mensagem dele
async function api(url, metodo, corpo) {
  const opcoes = { method: metodo || "GET", headers: {} };
  if (corpo !== undefined) {
    opcoes.headers["Content-Type"] = "application/json";
    opcoes.body = JSON.stringify(corpo);
  }
  const resposta = await fetch(url, opcoes);
  const dados = await resposta.json();
  // o fetch não dá erro sozinho quando vem 400 ou 500, então eu confiro
  if (!resposta.ok) throw new Error(dados.erro || "Erro desconhecido");
  return dados;
}

// mostra a mensagem no topo (tipo = "ok" ou "erro") e some depois de 5 segundos
let temporizador = null;
function avisar(mensagem, tipo) {
  const caixa = $("aviso");
  caixa.textContent = mensagem;
  caixa.className = "aviso " + tipo;
  clearTimeout(temporizador);
  temporizador = setTimeout(() => caixa.classList.add("escondido"), 5000);
}

// linha que aparece quando a tabela está vazia
function vazio(colunas) {
  return '<tr><td class="vazio" colspan="' + colunas + '">Nada cadastrado ainda.</td></tr>';
}

// ---------- abas ----------
// cada aba tem a função que carrega os dados dela
const carregadores = {
  alunos: carregarAlunos,
  planos: carregarPlanos,
  matriculas: carregarMatriculas,
  treinos: carregarTreinos,
  auditoria: carregarAuditoria,
  seguranca: () => {},
};

async function mostrarAba(nome) {
  // esconde todas e mostra só a escolhida
  document.querySelectorAll("main > section").forEach((s) => s.classList.remove("visivel"));
  document.querySelectorAll("nav button").forEach((b) => b.classList.remove("ativa"));
  $("aba-" + nome).classList.add("visivel");
  document.querySelector('nav button[data-aba="' + nome + '"]').classList.add("ativa");
  try {
    await carregadores[nome](); // carrega de novo toda vez que abro a aba
  } catch (erro) {
    avisar(erro.message, "erro");
  }
}

document.querySelectorAll("nav button").forEach((botao) => {
  botao.addEventListener("click", () => mostrarAba(botao.dataset.aba));
});

// ---------- ALUNOS ----------
async function carregarAlunos() {
  const busca = encodeURIComponent($("busca-aluno").value.trim());
  const alunos = await api("/api/alunos?busca=" + busca);
  $("tabela-alunos").innerHTML = alunos.length
    ? alunos.map((a) =>
        "<tr>" +
        "<td>" + a.id_aluno + "</td>" +
        "<td>" + escapar(a.nome) + "</td>" +
        "<td>" + escapar(a.cpf) + "</td>" +
        "<td>" + escapar(a.telefone || "-") + "</td>" +
        '<td class="acoes">' +
        // guardo os dados do aluno no próprio botão (data-) pra usar quando clicar em editar
        '<button data-acao="editar" data-id="' + a.id_aluno + '" data-nome="' + escapar(a.nome) +
        '" data-cpf="' + escapar(a.cpf) + '" data-telefone="' + escapar(a.telefone || "") + '">Editar</button>' +
        '<button class="perigo" data-acao="excluir" data-id="' + a.id_aluno + '">Excluir</button>' +
        "</td></tr>"
      ).join("")
    : vazio(5);
}

// volta o formulário ao normal (sai do modo edição)
function limparFormAluno() {
  $("form-aluno").reset();
  $("aluno-id").value = "";
  $("aluno-cpf").disabled = false; // o cpf só dá pra digitar no cadastro
  $("btn-salvar-aluno").textContent = "Cadastrar";
  $("btn-cancelar-aluno").hidden = true;
}

$("form-aluno").addEventListener("submit", async (evento) => {
  evento.preventDefault(); // não deixa a página recarregar
  const id = $("aluno-id").value;
  const dados = {
    nome: $("aluno-nome").value,
    cpf: $("aluno-cpf").value,
    telefone: $("aluno-telefone").value,
  };
  try {
    if (id) {
      // tem id, então estou editando
      await api("/api/alunos/" + id, "PUT", dados);
      avisar("Aluno atualizado!", "ok");
    } else {
      await api("/api/alunos", "POST", dados);
      avisar("Aluno cadastrado!", "ok");
    }
    limparFormAluno();
    await carregarAlunos();
  } catch (erro) {
    avisar(erro.message, "erro");
  }
});

$("btn-cancelar-aluno").addEventListener("click", limparFormAluno);
$("busca-aluno").addEventListener("input", () => carregarAlunos().catch((e) => avisar(e.message, "erro")));

// os botões Editar e Excluir são criados pelo javascript, então escuto o clique na tabela toda
$("tabela-alunos").addEventListener("click", async (evento) => {
  const botao = evento.target.closest("button");
  if (!botao) return;
  if (botao.dataset.acao === "editar") {
    // preenche o formulário com os dados do aluno
    $("aluno-id").value = botao.dataset.id;
    $("aluno-nome").value = botao.dataset.nome;
    $("aluno-cpf").value = botao.dataset.cpf;
    $("aluno-cpf").disabled = true;
    $("aluno-telefone").value = botao.dataset.telefone;
    $("btn-salvar-aluno").textContent = "Salvar alterações";
    $("btn-cancelar-aluno").hidden = false;
    $("aluno-nome").focus();
  }
  if (botao.dataset.acao === "excluir") {
    if (!confirm("Excluir este aluno?")) return;
    try {
      await api("/api/alunos/" + botao.dataset.id, "DELETE");
      avisar("Aluno excluído.", "ok");
      await carregarAlunos();
    } catch (erro) {
      avisar(erro.message, "erro");
    }
  }
});

// ---------- PLANOS ----------
async function carregarPlanos() {
  // os dois pedidos não dependem um do outro, então faço juntos
  const [planos, professores] = await Promise.all([api("/api/planos"), api("/api/professores")]);
  $("plano-professor").innerHTML = professores
    .map((p) => '<option value="' + p.id_professor + '">' + escapar(p.nome) + "</option>")
    .join("");
  $("tabela-planos").innerHTML = planos.length
    ? planos.map((p) =>
        "<tr><td>" + p.id_plano + "</td><td>" + escapar(p.nome_plano) + "</td><td>" + escapar(p.descricao || "-") +
        "</td><td>" + p.duracao + " meses</td><td>" + dinheiro(p.valor) + "</td><td>" + escapar(p.professor) + "</td></tr>"
      ).join("")
    : vazio(6);
}

$("form-plano").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  try {
    await api("/api/planos", "POST", {
      nome_plano: $("plano-nome").value,
      descricao: $("plano-descricao").value,
      duracao: $("plano-duracao").value,
      valor: $("plano-valor").value,
      id_professor: $("plano-professor").value,
    });
    $("form-plano").reset();
    avisar("Plano cadastrado!", "ok");
    await carregarPlanos();
  } catch (erro) {
    avisar(erro.message, "erro");
  }
});

// ---------- MATRÍCULAS ----------
async function carregarMatriculas() {
  // preenche as caixas de escolha do formulário
  const [alunos, planos] = await Promise.all([api("/api/alunos"), api("/api/planos")]);
  $("matricula-aluno").innerHTML = alunos
    .map((a) => '<option value="' + a.id_aluno + '">' + escapar(a.nome) + "</option>").join("");
  $("matricula-plano").innerHTML = planos
    .map((p) => '<option value="' + p.id_plano + '">' + escapar(p.nome_plano) + " - " + dinheiro(p.valor) + "</option>").join("");

  // se a caixinha "só ativas" estiver marcada mostro a tabela da view
  const soAtivas = $("so-ativas").checked;
  $("tabela-todas").hidden = soAtivas;
  $("tabela-ativas").hidden = !soAtivas;

  if (soAtivas) {
    const ativas = await api("/api/matriculas/ativas");
    $("corpo-ativas").innerHTML = ativas.length
      ? ativas.map((m) =>
          "<tr><td>" + escapar(m.aluno) + "</td><td>" + escapar(m.nome_plano) + "</td><td>" +
          formatarData(m.data_inicio) + "</td><td>" + formatarData(m.data_fim) + "</td></tr>"
        ).join("")
      : vazio(4);
  } else {
    const matriculas = await api("/api/matriculas");
    $("corpo-matriculas").innerHTML = matriculas.length
      ? matriculas.map((m) =>
          "<tr><td>" + m.id_matricula + "</td><td>" + escapar(m.aluno) + "</td><td>" + escapar(m.nome_plano) +
          "</td><td>" + formatarData(m.data_inicio) + "</td><td>" + formatarData(m.data_fim) +
          '</td><td class="status status-' + escapar(m.status) + '">' + escapar(m.status) +
          "</td><td>" + dinheiro(m.valor_matricula) + "</td>" +
          '<td class="acoes">' +
          '<button data-id="' + m.id_matricula + '" data-status="ATIVA">Ativar</button>' +
          '<button data-id="' + m.id_matricula + '" data-status="INATIVA">Inativar</button>' +
          '<button class="perigo" data-id="' + m.id_matricula + '" data-status="CANCELADA">Cancelar</button>' +
          "</td></tr>"
        ).join("")
      : vazio(8);
  }
}

$("so-ativas").addEventListener("change", () => carregarMatriculas().catch((e) => avisar(e.message, "erro")));

$("form-matricula").addEventListener("submit", async (evento) => {
  evento.preventDefault();
  try {
    await api("/api/matriculas", "POST", {
      id_aluno: $("matricula-aluno").value,
      id_plano: $("matricula-plano").value,
    });
    avisar("Matrícula feita (procedure sp_matricular_aluno)!", "ok");
    await carregarMatriculas();
  } catch (erro) {
    avisar(erro.message, "erro");
  }
});

// clique nos botões de status (Ativar, Inativar, Cancelar)
$("corpo-matriculas").addEventListener("click", async (evento) => {
  const botao = evento.target.closest("button");
  if (!botao) return;
  try {
    await api("/api/matriculas/" + botao.dataset.id + "/status", "PUT", { status: botao.dataset.status });
    avisar("Status alterado. O gatilho registrou na auditoria.", "ok");
    await carregarMatriculas();
  } catch (erro) {
    avisar(erro.message, "erro");
  }
});

// ---------- TREINOS ----------
async function carregarTreinos() {
  const treinos = await api("/api/treinos");
  $("tabela-treinos").innerHTML = treinos.length
    ? treinos.map((t) =>
        "<tr><td>" + t.id_treino + "</td><td>" + escapar(t.nome) + "</td><td>" + escapar(t.objetivo || "-") +
        "</td><td>" + escapar(t.professor) + "</td><td>" + t.qtd_exercicios + "</td>" +
        '<td class="acoes"><button data-id="' + t.id_treino + '" data-nome="' + escapar(t.nome) + '">Ver exercícios</button></td></tr>'
      ).join("")
    : vazio(6);
}

$("tabela-treinos").addEventListener("click", async (evento) => {
  const botao = evento.target.closest("button");
  if (!botao) return;
  try {
    const exercicios = await api("/api/treinos/" + botao.dataset.id + "/exercicios");
    $("titulo-detalhe").textContent = "Exercícios do " + botao.dataset.nome;
    $("tabela-exercicios").innerHTML = exercicios.length
      ? exercicios.map((e) =>
          "<tr><td>" + escapar(e.nome) + "</td><td>" + escapar(e.grupo_muscular) + "</td><td>" + e.series +
          "</td><td>" + e.repeticoes + "</td><td>" + e.carga + "</td></tr>"
        ).join("")
      : vazio(5);
    $("detalhe-treino").hidden = false;
  } catch (erro) {
    avisar(erro.message, "erro");
  }
});

// ---------- AUDITORIA ----------
async function carregarAuditoria() {
  const logs = await api("/api/auditoria");
  $("tabela-auditoria").innerHTML = logs.length
    ? logs.map((l) =>
        "<tr><td>" + l.id_log + "</td><td>" + l.id_matricula + "</td><td>" + escapar(l.status_antigo) +
        "</td><td>" + escapar(l.status_novo) + "</td><td>" + escapar(l.usuario) + "</td><td>" + formatarDataHora(l.data_hora) + "</td></tr>"
      ).join("")
    : vazio(6);
}

// ---------- SEGURANÇA (sql injection) ----------
async function rodarDemo(tipo) {
  try {
    const resultado = await api("/api/demo/" + tipo + "?nome=" + encodeURIComponent($("demo-nome").value));
    const linhas = resultado.linhas || [];
    $("demo-saida").textContent =
      "SQL executado:\n" + resultado.sql +
      (resultado.parametros ? "\n\nParâmetros: " + JSON.stringify(resultado.parametros) : "") +
      "\n\nLinhas devolvidas: " + linhas.length + "\n" +
      linhas.map((l) => "- #" + l.id_aluno + " " + l.nome).join("\n");
  } catch (erro) {
    avisar(erro.message, "erro");
  }
}
$("btn-vulneravel").addEventListener("click", () => rodarDemo("vulneravel"));
$("btn-seguro").addEventListener("click", () => rodarDemo("seguro"));

// ---------- começo ----------
mostrarAba("alunos");
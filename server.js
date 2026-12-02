// server.js
// Servidor web (Express). Ele recebe os pedidos do navegador, chama os DAOs e devolve JSON.

const express = require("express");
const path = require("path");

// os DAOs (cada um cuida do SQL de uma parte do banco)
const alunoDAO = require("./dao/AlunoDAO");
const professorDAO = require("./dao/ProfessorDAO");
const planoDAO = require("./dao/PlanoDAO");
const matriculaDAO = require("./dao/MatriculaDAO");
const treinoDAO = require("./dao/TreinoDAO");
const logDAO = require("./dao/LogDAO");

const app = express();
app.use(express.json()); // faz o Express entender o corpo das requisições em JSON
app.use(express.static(path.join(__dirname, "public"))); // serve a pasta public (a página do site)

// ---------- funções auxiliares ----------

// converte o erro do MySQL numa mensagem que o usuário entende
function responderErro(res, erro) {
  console.error("Erro:", erro.code, erro.sqlMessage || erro.message); // o detalhe fica só no terminal
  if (erro.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ erro: "Já existe um registro com esse valor (CPF repetido, por exemplo)." });
  }
  if (erro.code === "ER_ROW_IS_REFERENCED_2") {
    return res.status(409).json({ erro: "Não dá para excluir: este registro é usado em outra tabela (aluno com matrícula, por exemplo)." });
  }
  if (erro.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ erro: "Referência inválida: o aluno, plano ou professor não existe." });
  }
  if (erro.code === "ER_SIGNAL_EXCEPTION") {
    return res.status(400).json({ erro: erro.sqlMessage }); // mensagem do gatilho
  }
  if (erro.errno === 3819 || erro.errno === 4025) {
    return res.status(400).json({ erro: "Valor inválido: o banco recusou (regra CHECK)." }); // 3819 = MySQL, 4025 = MariaDB
  }
  res.status(500).json({ erro: "Erro no servidor. Veja o terminal." });
}

// embrulha cada rota num try/catch, para eu não repetir isso em todas
function rota(funcao) {
  return async (req, res) => {
    try {
      await funcao(req, res);
    } catch (erro) {
      responderErro(res, erro);
    }
  };
}

// transforma o :id da URL em número; devolve null se não for um número inteiro positivo
function lerId(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

// ---------- alunos ----------
app.get("/api/alunos", rota(async (req, res) => {
  res.json(await alunoDAO.listar(req.query.busca));
}));

app.post("/api/alunos", rota(async (req, res) => {
  const nome = String(req.body.nome || "").trim();
  const cpf = String(req.body.cpf || "").trim();
  const telefone = String(req.body.telefone || "").trim() || null; // vazio vira NULL no banco
  if (!nome || nome.length > 100) return res.status(400).json({ erro: "Informe o nome (até 100 letras)." });
  if (!/^\d{11}$/.test(cpf)) return res.status(400).json({ erro: "O CPF precisa ter 11 números." });
  if (telefone && telefone.length > 15) return res.status(400).json({ erro: "O telefone pode ter no máximo 15 caracteres." });
  const id = await alunoDAO.inserir(nome, cpf, telefone);
  res.status(201).json({ id: id });
}));

app.put("/api/alunos/:id", rota(async (req, res) => {
  const id = lerId(req.params.id);
  const nome = String(req.body.nome || "").trim();
  const telefone = String(req.body.telefone || "").trim() || null;
  if (!id) return res.status(400).json({ erro: "Id inválido." });
  if (!nome || nome.length > 100) return res.status(400).json({ erro: "Informe o nome (até 100 letras)." });
  if (telefone && telefone.length > 15) return res.status(400).json({ erro: "O telefone pode ter no máximo 15 caracteres." });
  const alterados = await alunoDAO.atualizar(id, nome, telefone);
  if (alterados === 0) return res.status(404).json({ erro: "Aluno não encontrado." });
  res.json({ ok: true });
}));

app.delete("/api/alunos/:id", rota(async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido." });
  const apagados = await alunoDAO.remover(id);
  if (apagados === 0) return res.status(404).json({ erro: "Aluno não encontrado." });
  res.json({ ok: true });
}));

// ---------- professores e planos ----------
app.get("/api/professores", rota(async (req, res) => {
  res.json(await professorDAO.listar());
}));

app.get("/api/planos", rota(async (req, res) => {
  res.json(await planoDAO.listar());
}));

app.post("/api/planos", rota(async (req, res) => {
  const nomePlano = String(req.body.nome_plano || "").trim();
  const descricao = String(req.body.descricao || "").trim() || null;
  const duracao = Number(req.body.duracao);
  const valor = Number(req.body.valor);
  const idProfessor = lerId(req.body.id_professor);
  if (!nomePlano || nomePlano.length > 50) return res.status(400).json({ erro: "Informe o nome do plano (até 50 letras)." });
  if (!Number.isInteger(duracao) || duracao <= 0) return res.status(400).json({ erro: "A duração precisa ser um número inteiro de meses maior que zero." });
  if (!(valor > 0)) return res.status(400).json({ erro: "O valor precisa ser maior que zero." });
  if (!idProfessor) return res.status(400).json({ erro: "Escolha o professor responsável." });
  const id = await planoDAO.inserir(nomePlano, descricao, duracao, valor, idProfessor);
  res.status(201).json({ id: id });
}));

// ---------- matrículas ----------
app.get("/api/matriculas", rota(async (req, res) => {
  res.json(await matriculaDAO.listar());
}));

app.get("/api/matriculas/ativas", rota(async (req, res) => {
  res.json(await matriculaDAO.listarAtivasPelaView());
}));

app.post("/api/matriculas", rota(async (req, res) => {
  const idAluno = lerId(req.body.id_aluno);
  const idPlano = lerId(req.body.id_plano);
  if (!idAluno || !idPlano) return res.status(400).json({ erro: "Escolha o aluno e o plano." });
  await matriculaDAO.matricular(idAluno, idPlano);
  res.status(201).json({ ok: true });
}));

app.put("/api/matriculas/:id/status", rota(async (req, res) => {
  const id = lerId(req.params.id);
  const status = String(req.body.status || "");
  if (!id) return res.status(400).json({ erro: "Id inválido." });
  if (!["ATIVA", "INATIVA", "CANCELADA"].includes(status)) return res.status(400).json({ erro: "Status inválido." });
  const alterados = await matriculaDAO.mudarStatus(id, status);
  if (alterados === 0) return res.status(404).json({ erro: "Matrícula não encontrada." });
  res.json({ ok: true });
}));

// ---------- treinos e auditoria ----------
app.get("/api/treinos", rota(async (req, res) => {
  res.json(await treinoDAO.listar());
}));

app.get("/api/treinos/:id/exercicios", rota(async (req, res) => {
  const id = lerId(req.params.id);
  if (!id) return res.status(400).json({ erro: "Id inválido." });
  res.json(await treinoDAO.listarExercicios(id));
}));

app.get("/api/auditoria", rota(async (req, res) => {
  res.json(await logDAO.listar());
}));

// ---------- demonstração de SQL injection (aba "Segurança") ----------
app.get("/api/demo/seguro", rota(async (req, res) => {
  res.json(await alunoDAO.buscarExatoSeguro(String(req.query.nome || "")));
}));

app.get("/api/demo/vulneravel", rota(async (req, res) => {
  res.json(await alunoDAO.buscarExatoVULNERAVEL(String(req.query.nome || "")));
}));

// ---------- ligar o servidor ----------
const PORTA = 3000;
app.listen(PORTA, () => {
  console.log("Servidor rodando em http://localhost:" + PORTA);
});

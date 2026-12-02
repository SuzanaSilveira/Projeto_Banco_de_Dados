// dao/AlunoDAO.js
// DAO (Data Access Object): todo o SQL da tabela aluno fica aqui dentro.
// O resto do sistema só chama os métodos e nunca escreve SQL.

const pool = require("../db"); // o pool de conexões criado no db.js

class AlunoDAO {
  // lista os alunos; se vier um texto de busca, traz só quem tem esse texto no nome
  async listar(busca) {
    // o ? é um parâmetro: o valor vai separado do SQL, então nunca vira comando (evita SQL injection)
    const [linhas] = await pool.execute(
      "SELECT id_aluno, nome, cpf, telefone FROM aluno WHERE nome LIKE ? ORDER BY nome",
      ["%" + String(busca || "") + "%"] // % = qualquer coisa antes e depois; busca vazia traz todos
    );
    return linhas;
  }

  // cadastra um aluno novo e devolve o id que o banco gerou
  async inserir(nome, cpf, telefone) {
    const [resultado] = await pool.execute(
      "INSERT INTO aluno (nome, cpf, telefone) VALUES (?, ?, ?)",
      [nome, cpf, telefone]
    );
    return resultado.insertId;
  }

  // altera nome e telefone (o CPF eu não deixo mudar); devolve quantas linhas foram alteradas
  async atualizar(id, nome, telefone) {
    const [resultado] = await pool.execute(
      "UPDATE aluno SET nome = ?, telefone = ? WHERE id_aluno = ?",
      [nome, telefone, id]
    );
    return resultado.affectedRows;
  }

  // apaga um aluno; dá erro de chave estrangeira se ele tiver matrícula
  async remover(id) {
    const [resultado] = await pool.execute("DELETE FROM aluno WHERE id_aluno = ?", [id]);
    return resultado.affectedRows;
  }

  // ---- as duas buscas abaixo existem só para a demonstração de SQL injection ----

  // SEGURA: o nome vai como parâmetro
  async buscarExatoSeguro(nome) {
    const sql = "SELECT id_aluno, nome FROM aluno WHERE nome = ?";
    const [linhas] = await pool.execute(sql, [nome]);
    return { sql: sql, parametros: [nome], linhas: linhas };
  }

  // VULNERÁVEL: eu junto o texto digitado direto no SQL (de propósito, para mostrar o ataque)
  async buscarExatoVULNERAVEL(nome) {
    const sql = "SELECT id_aluno, nome FROM aluno WHERE nome = '" + nome + "'";
    const [linhas] = await pool.query(sql); // query executa o texto do jeito que ele está
    return { sql: sql, linhas: linhas };
  }
}

// exporto já um objeto pronto (uma instância), para o server.js só usar
module.exports = new AlunoDAO();

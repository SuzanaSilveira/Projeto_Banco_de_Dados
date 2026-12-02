// dao/PlanoDAO.js
// SQL da tabela plano
const pool = require("../db");

class PlanoDAO {
  // lista os planos já com o nome do professor responsável (JOIN)
  async listar() {
    const [linhas] = await pool.execute(
      `SELECT p.id_plano, p.nome_plano, p.descricao, p.duracao, p.valor, pr.nome AS professor
       FROM plano p
       JOIN professor pr ON pr.id_professor = p.id_professor
       ORDER BY p.valor`
    );
    return linhas;
  }

  async inserir(nomePlano, descricao, duracao, valor, idProfessor) {
    const [resultado] = await pool.execute(
      "INSERT INTO plano (nome_plano, descricao, duracao, valor, id_professor) VALUES (?, ?, ?, ?, ?)",
      [nomePlano, descricao, duracao, valor, idProfessor]
    );
    return resultado.insertId;
  }
}

module.exports = new PlanoDAO();

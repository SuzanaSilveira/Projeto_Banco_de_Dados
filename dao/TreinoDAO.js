// dao/TreinoDAO.js
// SQL de treino e treino_exercicio
const pool = require("../db");

class TreinoDAO {
  // lista os treinos; a quantidade de exercícios vem da FUNÇÃO fn_total_exercicios do banco
  async listar() {
    const [linhas] = await pool.execute(
      `SELECT t.id_treino, t.nome, t.objetivo, pr.nome AS professor,
              fn_total_exercicios(t.id_treino) AS qtd_exercicios
       FROM treino t
       JOIN professor pr ON pr.id_professor = t.id_professor
       ORDER BY t.id_treino`
    );
    return linhas;
  }

  // exercícios de um treino (passa pela tabela do N:M, treino_exercicio)
  async listarExercicios(idTreino) {
    const [linhas] = await pool.execute(
      `SELECT e.nome, e.grupo_muscular, te.series, te.repeticoes, te.carga
       FROM treino_exercicio te
       JOIN exercicio e ON e.id_exercicio = te.id_exercicio
       WHERE te.id_treino = ?
       ORDER BY e.nome`,
      [idTreino]
    );
    return linhas;
  }
}

module.exports = new TreinoDAO();

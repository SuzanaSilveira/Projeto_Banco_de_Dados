// dao/MatriculaDAO.js
// SQL da tabela matricula. Aqui também uso a VIEW e a PROCEDURE que criei no banco.
const pool = require("../db");

class MatriculaDAO {
  // todas as matrículas, com o nome do aluno e do plano (JOIN)
  async listar() {
    const [linhas] = await pool.execute(
      `SELECT m.id_matricula, a.nome AS aluno, p.nome_plano, m.data_inicio, m.data_fim,
              m.status, m.valor_matricula
       FROM matricula m
       JOIN aluno a ON a.id_aluno = m.id_aluno
       JOIN plano p ON p.id_plano = m.id_plano
       ORDER BY m.id_matricula`
    );
    return linhas;
  }

  // só as ativas: aqui eu uso a VIEW vw_matriculas_ativas (o JOIN já está dentro dela)
  async listarAtivasPelaView() {
    const [linhas] = await pool.execute(
      "SELECT aluno, nome_plano, data_inicio, data_fim FROM vw_matriculas_ativas"
    );
    return linhas;
  }

  // matricula um aluno chamando a PROCEDURE: ela calcula a data final e o valor sozinha
  async matricular(idAluno, idPlano) {
    await pool.execute("CALL sp_matricular_aluno(?, ?)", [idAluno, idPlano]);
  }

  // muda o status; o GATILHO trg_audita_status grava essa mudança na tabela log_matricula
  async mudarStatus(idMatricula, status) {
    const [resultado] = await pool.execute(
      "UPDATE matricula SET status = ? WHERE id_matricula = ?",
      [status, idMatricula]
    );
    return resultado.affectedRows;
  }
}

module.exports = new MatriculaDAO();

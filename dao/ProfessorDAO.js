// dao/ProfessorDAO.js
// Só lista os professores (usado no formulário de planos)
const pool = require("../db");

class ProfessorDAO {
  async listar() {
    const [linhas] = await pool.execute("SELECT id_professor, nome, cref FROM professor ORDER BY nome");
    return linhas;
  }
}

module.exports = new ProfessorDAO();

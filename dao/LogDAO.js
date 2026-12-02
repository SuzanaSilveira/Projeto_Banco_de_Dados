// dao/LogDAO.js
// Lê a tabela de auditoria que o gatilho preenche
const pool = require("../db");

class LogDAO {
  async listar() {
    const [linhas] = await pool.execute(
      "SELECT id_log, id_matricula, status_antigo, status_novo, usuario, data_hora FROM log_matricula ORDER BY id_log DESC"
    );
    return linhas;
  }
}

module.exports = new LogDAO();

// db.js - aqui eu faço a conexão com o banco
// usei mysql2 com promise pra poder usar async/await

const mysql = require("mysql2/promise");

// criei um pool (várias conexões prontas) em vez de uma conexão só
const pool = mysql.createPool({
  host: "127.0.0.1",          // meu computador (usei o número porque o localhost deu problema)
  port: 3306,                 // porta padrão do mysql
  user: "app_academia",       // usuário que criei no sql (não usei o root)
  password: "Senha#Forte123",      // senha que criei no sql
  database: "academia",       // é o USE academia do workbench
  connectionLimit: 5,         // no máximo 5 conexões abertas
  dateStrings: true,          // sem isso a data vinha com horário e fuso, ficava feia
  allowPublicKeyRetrieval: true, // o mysql 8 pede isso pro usuário novo logar sem SSL (deu erro PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED), como é meu computador mesmo não tem problema
});

// exporto o pool pros DAOs usarem
module.exports = pool;
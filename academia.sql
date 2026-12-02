-- TRABALHO DE BANCO DE DADOS - SISTEMA DE ACADEMIA

-- TOPICO 2 e 3 - MER (item 1) e MODELO RELACIONAL (item 2)
-- o desenho do MER está no arquivo MER_Academia_Atividade_6.drawio.pdf
-- relacionamentos do MER e como virou tabela:
--   ALUNO     1:N  MATRICULA  (realiza)       -> matricula.id_aluno (FK)
--   PLANO     1:N  MATRICULA  (possui)        -> matricula.id_plano (FK)
--   PROFESSOR 1:N  PLANO      (possui)        -> plano.id_professor (FK)
--   PROFESSOR 1:N  TREINO     (elabora)       -> treino.id_professor (FK)
--   TREINO    N:M  EXERCICIO  (composto por)  -> tabela nova treino_exercicio
-- regra que usei: cada entidade vira uma tabela, no 1:N a chave do lado 1 vai pro lado N
-- e no N:M cria uma tabela no meio com chave primária composta
-- participação total (lado N é obrigatório) virou NOT NULL na chave estrangeira:
-- matricula precisa de aluno e plano, plano precisa de professor, treino precisa de professor

-- TOPICO 10 - DDL: criação do banco e das tabelas (item 5)
DROP DATABASE IF EXISTS academia;
CREATE DATABASE academia CHARACTER SET utf8mb4;
USE academia;

-- primeiro as tabelas que não dependem de ninguém (as tabelas pai)
CREATE TABLE aluno (
    id_aluno INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf CHAR(11) NOT NULL UNIQUE,
    telefone VARCHAR(15)
);
CREATE TABLE professor (
    id_professor INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cref VARCHAR(20) NOT NULL UNIQUE
);
-- plano depende de professor
CREATE TABLE plano (
    id_plano INT AUTO_INCREMENT PRIMARY KEY,
    nome_plano VARCHAR(50) NOT NULL,
    descricao VARCHAR(255),
    duracao INT NOT NULL,           -- em meses
    valor DECIMAL(10,2) NOT NULL,
    id_professor INT NOT NULL,      -- participação total
    CONSTRAINT chk_plano_valor CHECK (valor > 0),
    CONSTRAINT chk_plano_duracao CHECK (duracao > 0),
    FOREIGN KEY (id_professor) REFERENCES professor(id_professor)
);
CREATE TABLE exercicio (
    id_exercicio INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    grupo_muscular VARCHAR(50) NOT NULL
);
-- agora as tabelas filhas
CREATE TABLE matricula (
    id_matricula INT AUTO_INCREMENT PRIMARY KEY,
    data_inicio DATE NOT NULL,
    data_fim DATE,
    status VARCHAR(20) NOT NULL,
    valor_matricula DECIMAL(10,2) NOT NULL,   -- preço do plano no dia da matrícula
    id_aluno INT NOT NULL,                    -- participação total
    id_plano INT NOT NULL,                    -- participação total
    CONSTRAINT chk_matricula_status CHECK (status IN ('ATIVA','INATIVA','CANCELADA')),
    FOREIGN KEY (id_aluno) REFERENCES aluno(id_aluno),
    FOREIGN KEY (id_plano) REFERENCES plano(id_plano)
);
CREATE TABLE treino (
    id_treino INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    objetivo VARCHAR(100),
    id_professor INT NOT NULL,                -- participação total
    FOREIGN KEY (id_professor) REFERENCES professor(id_professor)
);
-- tabela do N:M entre treino e exercicio
-- series, repeticoes e carga ficam aqui porque dependem do par (treino, exercicio)
CREATE TABLE treino_exercicio (
    id_treino INT NOT NULL,
    id_exercicio INT NOT NULL,
    series INT NOT NULL,
    repeticoes INT NOT NULL,
    carga DECIMAL(5,2),
    PRIMARY KEY (id_treino, id_exercicio),
    CONSTRAINT chk_te_valores CHECK (series > 0 AND repeticoes > 0),
    FOREIGN KEY (id_treino) REFERENCES treino(id_treino) ON DELETE CASCADE,
    FOREIGN KEY (id_exercicio) REFERENCES exercicio(id_exercicio)
);
-- tabela de auditoria, quem grava nela é o gatilho (topico 19)
CREATE TABLE log_matricula (
    id_log INT AUTO_INCREMENT PRIMARY KEY,
    id_matricula INT,
    status_antigo VARCHAR(20),
    status_novo VARCHAR(20),
    usuario VARCHAR(100),
    data_hora DATETIME DEFAULT CURRENT_TIMESTAMP
);
SHOW TABLES;

-- exemplo de ALTER e DROP (faço numa coluna e numa tabela de teste pra não estragar nada)
ALTER TABLE aluno ADD COLUMN email VARCHAR(100);
ALTER TABLE aluno MODIFY COLUMN email VARCHAR(150) NOT NULL DEFAULT 'sem@email.com';
DESCRIBE aluno;
ALTER TABLE aluno DROP COLUMN email;

CREATE TABLE teste_drop (id INT);
DROP TABLE teste_drop;

-- TOPICO 11 - DML: INSERT, UPDATE e DELETE (item 6)
-- primeiro insiro nas tabelas pai e depois nas filhas, senão a chave estrangeira dá erro
INSERT INTO aluno (nome, cpf, telefone) VALUES
('Maria', '12345678901', '47999990000'),
('João', '98765432100', '47988880000'),
('Cecilia', '11122233344', '47977770000'),
('Francisco', '55566677788', NULL);

INSERT INTO professor (nome, cref) VALUES
('Carlos', '123456-G/SC'),
('Fernanda', '654321-G/SC'),
('Paulo', '111222-G/SC');

INSERT INTO plano (nome_plano, descricao, duracao, valor, id_professor) VALUES
('Mensal', 'Acesso livre por 1 mês', 1, 99.90, 1),
('Trimestral', 'Acesso livre por 3 meses', 3, 269.90, 2),
('Anual', 'Acesso livre por 12 meses', 12, 899.90, 3);

INSERT INTO exercicio (nome, grupo_muscular) VALUES
('Supino reto', 'Peito'),
('Supino inclinado', 'Peito'),
('Remada curvada', 'Costas'),
('Agachamento', 'Pernas'),
('Rosca direta', 'Bíceps');

INSERT INTO matricula (data_inicio, data_fim, status, valor_matricula, id_aluno, id_plano) VALUES
('2026-10-01', '2026-11-01', 'ATIVA', 99.90, 1, 1),
('2026-09-01', '2026-12-01', 'ATIVA', 269.90, 2, 2),
('2026-08-01', '2027-08-01', 'ATIVA', 899.90, 3, 3),
('2026-05-01', '2026-06-01', 'INATIVA', 99.90, 4, 1);

INSERT INTO treino (nome, objetivo, id_professor) VALUES
('Treino A - Superior', 'Hipertrofia', 1),
('Treino B - Inferior', 'Força', 2);

INSERT INTO treino_exercicio (id_treino, id_exercicio, series, repeticoes, carga) VALUES
(1, 1, 4, 10, 40.00),
(1, 2, 3, 12, 30.00),
(2, 4, 4, 10, 60.00);

-- UPDATE: olho antes, altero com WHERE na chave primária, olho depois
SELECT * FROM aluno WHERE id_aluno = 4;
UPDATE aluno SET telefone = '47966660000' WHERE id_aluno = 4;
SELECT * FROM aluno WHERE id_aluno = 4;

-- DELETE: crio um aluno de teste e apago só ele (sem WHERE apagaria todo mundo)
INSERT INTO aluno (nome, cpf) VALUES ('Aluno Teste', '00000000000');
SELECT * FROM aluno WHERE cpf = '00000000000';
DELETE FROM aluno WHERE cpf = '00000000000';
SELECT * FROM aluno WHERE cpf = '00000000000';   -- tem que vir vazio

-- TOPICO 9 - SQL BÁSICO: SELECT, WHERE, ORDER BY (item 6)
SELECT nome, cpf FROM aluno;
SELECT * FROM matricula WHERE status = 'ATIVA' AND valor_matricula > 50;
SELECT nome FROM aluno WHERE nome LIKE 'M%' ORDER BY nome ASC;
SELECT * FROM plano ORDER BY valor DESC LIMIT 3;

-- TOPICO 12 - JUNÇÕES, SUBCONSULTA E AGREGAÇÃO (item 6)
-- INNER JOIN (só aparece quem tem match nas três tabelas)
SELECT a.nome, p.nome_plano, m.status
FROM aluno a
JOIN matricula m ON m.id_aluno = a.id_aluno
JOIN plano p ON p.id_plano = m.id_plano;

-- LEFT JOIN (todos os alunos, mesmo sem matrícula)
SELECT a.nome, m.status FROM aluno a LEFT JOIN matricula m ON m.id_aluno = a.id_aluno;

-- RIGHT JOIN (todos os planos, mesmo sem matrícula)
SELECT p.nome_plano, m.id_matricula FROM matricula m RIGHT JOIN plano p ON p.id_plano = m.id_plano;

-- FULL JOIN: o MySQL não tem, então faço LEFT JOIN + UNION + RIGHT JOIN
SELECT a.nome, m.id_matricula FROM aluno a LEFT JOIN matricula m ON m.id_aluno = a.id_aluno
UNION
SELECT a.nome, m.id_matricula FROM aluno a RIGHT JOIN matricula m ON m.id_aluno = a.id_aluno;

-- subconsulta: alunos em plano mais caro que a média (resolve de dentro pra fora)
SELECT nome FROM aluno WHERE id_aluno IN (
    SELECT m.id_aluno FROM matricula m
    JOIN plano p ON p.id_plano = m.id_plano
    WHERE p.valor > (SELECT AVG(valor) FROM plano));

-- agregação: GROUP BY agrupa e HAVING filtra os grupos (WHERE filtra antes de agrupar)
SELECT p.nome_plano, COUNT(*) AS qtd, SUM(m.valor_matricula) AS total
FROM matricula m
JOIN plano p ON p.id_plano = m.id_plano
GROUP BY p.nome_plano
HAVING COUNT(*) >= 1;

-- TESTES DE ERRO (têm que dar erro, tiro o -- e rodo um de cada vez)
-- TESTE DE ERRO (CHECK):    INSERT INTO plano (nome_plano, duracao, valor, id_professor) VALUES ('Teste', 1, -5, 1);
-- TESTE DE ERRO (UNIQUE):   INSERT INTO aluno (nome, cpf) VALUES ('X', '12345678901');
-- TESTE DE ERRO (NOT NULL): INSERT INTO aluno (nome, cpf) VALUES (NULL, '99988877766');
-- TESTE DE ERRO (FK):       INSERT INTO matricula (data_inicio, status, valor_matricula, id_aluno, id_plano) VALUES ('2026-10-01', 'ATIVA', 99.90, 999, 1);


-- TOPICO 6 e 7 - ÁLGEBRA RELACIONAL (item 4)
-- as 3 consultas do trabalho

-- consulta 1 (seleção): matrículas ativas
-- σ status = 'ATIVA' (matricula)
SELECT * FROM matricula WHERE status = 'ATIVA';

-- consulta 2 (junção + seleção + projeção): aluno e plano das matrículas ativas
SELECT a.nome, p.nome_plano
FROM matricula m
JOIN aluno a ON a.id_aluno = m.id_aluno
JOIN plano p ON p.id_plano = m.id_plano
WHERE m.status = 'ATIVA';

-- consulta 3 (diferença): professores que têm plano mas não têm treino
SELECT id_professor FROM plano
WHERE id_professor NOT IN (SELECT id_professor FROM treino);

-- os outros operadores que vimos em aula
-- projeção  π nome, cpf (aluno)
SELECT nome, cpf FROM aluno;
-- união  π id_professor (plano) ∪ π id_professor (treino)
SELECT id_professor FROM plano UNION SELECT id_professor FROM treino;
-- interseção  π id_professor (plano) ∩ π id_professor (treino)
SELECT id_professor FROM plano WHERE id_professor IN (SELECT id_professor FROM treino);
-- produto cartesiano  aluno × plano (cada aluno com cada plano)
SELECT a.nome, p.nome_plano FROM aluno a CROSS JOIN plano p;
-- junção natural  aluno ⋈ matricula (junta pela coluna de mesmo nome, id_aluno)
SELECT * FROM aluno NATURAL JOIN matricula;
-- theta join (a condição não é igualdade)
SELECT m.id_matricula, m.valor_matricula, p.nome_plano, p.valor
FROM matricula m JOIN plano p ON m.valor_matricula >= p.valor;
-- junção externa (todos os professores, mesmo sem treino)
SELECT p.nome AS professor, t.nome AS treino
FROM professor p LEFT JOIN treino t ON t.id_professor = p.id_professor;
-- divisão: treinos que têm TODOS os exercícios de Peito
-- o SQL não tem divisão, então conto os de Peito do treino e comparo com o total de Peito
SELECT te.id_treino
FROM treino_exercicio te
JOIN exercicio e ON e.id_exercicio = te.id_exercicio
WHERE e.grupo_muscular = 'Costas'
GROUP BY te.id_treino
HAVING COUNT(DISTINCT te.id_exercicio) = (SELECT COUNT(*) FROM exercicio WHERE grupo_muscular = 'Costas');


-- TOPICO 13 - WINDOW FUNCTION E CTE
-- window function: ranking da carga dentro de cada treino
SELECT t.nome AS treino, e.nome AS exercicio, te.carga,
       RANK() OVER (PARTITION BY t.id_treino ORDER BY te.carga DESC) AS posicao
FROM treino_exercicio te
JOIN treino t ON t.id_treino = te.id_treino
JOIN exercicio e ON e.id_exercicio = te.id_exercicio;

-- CTE (WITH): uma consulta temporária com nome, deixa a consulta de baixo mais fácil de ler
WITH ativas AS (
    SELECT id_aluno, id_plano FROM matricula WHERE status = 'ATIVA'
)
SELECT a.nome, p.nome_plano
FROM ativas x
JOIN aluno a ON a.id_aluno = x.id_aluno
JOIN plano p ON p.id_plano = x.id_plano;


-- TOPICO 17 - VIEW (item 7)
-- a recepção usa pra ver as matrículas ativas sem escrever o JOIN
CREATE VIEW vw_matriculas_ativas AS
SELECT a.nome AS aluno, p.nome_plano, m.data_inicio, m.data_fim
FROM matricula m
JOIN aluno a ON a.id_aluno = m.id_aluno
JOIN plano p ON p.id_plano = m.id_plano
WHERE m.status = 'ATIVA';

SELECT * FROM vw_matriculas_ativas;

-- view que esconde CPF e telefone (é de uma tabela só, então aceita UPDATE)
CREATE VIEW vw_aluno_publico AS SELECT id_aluno, nome FROM aluno;

SELECT * FROM vw_aluno_publico;
UPDATE vw_aluno_publico SET nome = 'Maria S. Silva' WHERE id_aluno = 1;
SELECT * FROM aluno WHERE id_aluno = 1;

-- TOPICO 18 - PROCEDURE E FUNÇÃO (item 8)
-- o DELIMITER troca o ; por $$ pra o Workbench não achar que o comando acabou no primeiro ;
DELIMITER $$

-- procedure: matricula um aluno (começa hoje, termina pela duração do plano, pega o valor do plano)
CREATE PROCEDURE sp_matricular_aluno (IN p_id_aluno INT, IN p_id_plano INT)
BEGIN
    DECLARE v_valor DECIMAL(10,2);
    DECLARE v_duracao INT;
    SELECT valor, duracao INTO v_valor, v_duracao FROM plano WHERE id_plano = p_id_plano;
    INSERT INTO matricula (data_inicio, data_fim, status, valor_matricula, id_aluno, id_plano)
    VALUES (CURDATE(), DATE_ADD(CURDATE(), INTERVAL v_duracao MONTH), 'ATIVA', v_valor, p_id_aluno, p_id_plano);
END$$

-- função: devolve quantos exercícios um treino tem (função sempre devolve um valor)
CREATE FUNCTION fn_total_exercicios (p_id_treino INT) RETURNS INT
DETERMINISTIC READS SQL DATA
BEGIN
    DECLARE v_total INT;
    SELECT COUNT(*) INTO v_total FROM treino_exercicio WHERE id_treino = p_id_treino;
    RETURN v_total;
END$$

DELIMITER ;

-- matricula o Francisco (aluno 4) no plano Mensal (plano 1)
CALL sp_matricular_aluno(4, 1);
SELECT * FROM matricula WHERE id_aluno = 4;
SELECT nome, fn_total_exercicios(id_treino) AS qtd_exercicios FROM treino;

-- TOPICO 19 - GATILHOS / TRIGGERS (item 9)
-- OLD é a linha antes da mudança e NEW é a linha depois
DELIMITER $$

-- auditoria: quando o status da matrícula muda, grava no log
CREATE TRIGGER trg_audita_status AFTER UPDATE ON matricula
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status THEN
        INSERT INTO log_matricula (id_matricula, status_antigo, status_novo, usuario)
        VALUES (OLD.id_matricula, OLD.status, NEW.status, CURRENT_USER());
    END IF;
END$$

-- regra: a data final não pode ser antes da inicial (BEFORE porque tem que barrar antes de gravar)
CREATE TRIGGER trg_valida_datas BEFORE INSERT ON matricula
FOR EACH ROW
BEGIN
    IF NEW.data_fim IS NOT NULL AND NEW.data_fim < NEW.data_inicio THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'data_fim anterior a data_inicio';
    END IF;
END$$

DELIMITER ;

UPDATE matricula SET status = 'CANCELADA' WHERE id_matricula = 3;
SELECT * FROM log_matricula;
-- TESTE DE ERRO (trigger): INSERT INTO matricula (data_inicio, data_fim, status, valor_matricula, id_aluno, id_plano) VALUES ('2026-10-10', '2026-10-01', 'ATIVA', 99.90, 1, 1);


-- INDICE COM EXPLAIN (item 10)
-- com só 4 alunos o MySQL ignora o índice, então gero 10.000 alunos de teste
SET SESSION cte_max_recursion_depth = 20000;
INSERT INTO aluno (nome, cpf)
WITH RECURSIVE seq AS (
    SELECT 1 AS n UNION ALL SELECT n + 1 FROM seq WHERE n < 10000
)
SELECT CONCAT('Aluno ', n), LPAD(n + 100000000, 11, '0') FROM seq;

SELECT COUNT(*) AS total_alunos FROM aluno;

-- antes do índice: type = ALL (lê a tabela toda) e rows perto de 10000
EXPLAIN SELECT * FROM aluno WHERE nome = 'Aluno 5000';

CREATE INDEX idx_aluno_nome ON aluno(nome);

-- depois do índice: type = ref, key = idx_aluno_nome e rows = 1
EXPLAIN SELECT * FROM aluno WHERE nome = 'Aluno 5000';
SHOW INDEX FROM aluno;

-- apago os alunos de teste (o índice continua) e volto o contador de ids
DELETE FROM aluno WHERE cpf BETWEEN '00100000000' AND '00100999999';
ALTER TABLE aluno AUTO_INCREMENT = 5;
SELECT COUNT(*) AS total_alunos_apos_limpeza FROM aluno;


-- TOPICO 16 - TRANSAÇÕES / ACID (item 11)
-- com ROLLBACK: nada é gravado
START TRANSACTION;
INSERT INTO aluno (nome, cpf) VALUES ('Pedro', '22233344455');
SELECT COUNT(*) AS total_dentro_da_transacao FROM aluno;
ROLLBACK;
SELECT COUNT(*) AS total_depois_do_rollback FROM aluno;

-- com COMMIT: grava o aluno e a matrícula dele juntos (LAST_INSERT_ID pega o id do Pedro)
START TRANSACTION;
INSERT INTO aluno (nome, cpf) VALUES ('Pedro', '22233344455');
INSERT INTO matricula (data_inicio, data_fim, status, valor_matricula, id_aluno, id_plano)
VALUES (CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 MONTH), 'ATIVA', 99.90, LAST_INSERT_ID(), 1);
COMMIT;
SELECT * FROM aluno;
SELECT * FROM matricula;


-- TOPICO 14 e 15 - NORMALIZAÇÃO, BCNF E DESNORMALIZAÇÃO (item 3)
-- 1FN: cada campo tem um valor só, por isso os exercícios não ficam numa lista, cada um é uma linha em treino_exercicio
-- 2FN: series, repeticoes e carga dependem do par treino + exercicio, não só do exercicio,
--      então ficam em treino_exercicio (o mesmo exercício pode ter séries diferentes em treinos diferentes)
-- 3FN: o valor do plano fica na tabela plano. A matrícula guarda valor_matricula porque é o preço
--      do dia em que o aluno se matriculou (se o plano ficar mais caro depois, a matrícula antiga não muda)

-- tabela sem normalizar, só pra mostrar o problema (exercicios é uma lista e o valor do plano se repetiria)
CREATE TABLE tabela_unica_ruim (
    id_aluno INT, nome VARCHAR(100), plano VARCHAR(50), valor_plano DECIMAL(10,2),
    treino VARCHAR(50), exercicios VARCHAR(255)
);
INSERT INTO tabela_unica_ruim VALUES (1, 'Maria', 'Mensal', 99.90, 'A', 'Supino reto, Supino inclinado');
SELECT * FROM tabela_unica_ruim;
DROP TABLE tabela_unica_ruim;

-- BCNF: aula(aluno, modalidade, professor) com professor -> modalidade
-- professor determina a modalidade mas não é chave da tabela, então separo em duas tabelas
CREATE TABLE professor_modalidade (
    id_professor INT PRIMARY KEY,
    modalidade VARCHAR(50) NOT NULL,
    FOREIGN KEY (id_professor) REFERENCES professor(id_professor)
);
CREATE TABLE aluno_professor (
    id_aluno INT,
    id_professor INT,
    PRIMARY KEY (id_aluno, id_professor),
    FOREIGN KEY (id_aluno) REFERENCES aluno(id_aluno),
    FOREIGN KEY (id_professor) REFERENCES professor(id_professor)
);

-- desnormalização de propósito: guardo o total de exercícios dentro de treino pra não precisar contar toda vez
-- (ganha velocidade na leitura, mas o número pode ficar desatualizado se mexerem em treino_exercicio)
ALTER TABLE treino ADD COLUMN total_exercicios INT NOT NULL DEFAULT 0;
UPDATE treino t SET total_exercicios =
    (SELECT COUNT(*) FROM treino_exercicio te WHERE te.id_treino = t.id_treino)
WHERE t.id_treino > 0;
SELECT id_treino, nome, total_exercicios FROM treino;


-- TOPICO 3 - GENERALIZAÇÃO / ESPECIALIZAÇÃO (versão ilustrativa)
-- os dados em comum (nome e cpf) ficam em pessoa, e aluno e professor são especializações dela
CREATE TABLE pessoa (
    id_pessoa INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    cpf CHAR(11) NOT NULL UNIQUE
);
CREATE TABLE aluno_esp (
    id_pessoa INT PRIMARY KEY,
    FOREIGN KEY (id_pessoa) REFERENCES pessoa(id_pessoa)
);
CREATE TABLE professor_esp (
    id_pessoa INT PRIMARY KEY,
    cref VARCHAR(20) NOT NULL UNIQUE,
    FOREIGN KEY (id_pessoa) REFERENCES pessoa(id_pessoa)
);

-- TOPICO 20 - USUÁRIO DA APLICAÇÃO (item 12)
-- o programa (app Node) não usa o root, usa um usuário com poucas permissões
-- ele não tem DROP, CREATE nem ALTER
CREATE USER IF NOT EXISTS 'app_academia'@'localhost' IDENTIFIED BY 'Senha#Forte123';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON academia.* TO 'app_academia'@'localhost';
FLUSH PRIVILEGES;

-- TOPICO 1 e 8 - CONCEITOS BÁSICOS E SGBD
-- esquema = a estrutura (DESCRIBE) e instância = os dados que estão lá agora (SELECT)
DESCRIBE aluno;
SELECT * FROM aluno;
SELECT VERSION();
SHOW ENGINES;      -- InnoDB é o que aceita transação e chave estrangeira
SHOW DATABASES;

-- catálogo do SGBD: o MySQL guarda a descrição dos bancos no information_schema
SELECT table_name, engine, table_rows
FROM information_schema.tables
WHERE table_schema = 'academia';

-- chaves primárias de cada tabela (prova do item 2)
SELECT table_name, column_name
FROM information_schema.key_column_usage
WHERE table_schema = 'academia' AND constraint_name = 'PRIMARY';

-- chaves estrangeiras (quem aponta pra quem)
SELECT table_name, column_name, referenced_table_name, referenced_column_name
FROM information_schema.key_column_usage
WHERE table_schema = 'academia' AND referenced_table_name IS NOT NULL;
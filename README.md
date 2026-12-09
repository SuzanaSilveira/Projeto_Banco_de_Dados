# Sistema de Academia: Projeto de Banco de Dados

Trabalho da disciplina de **Banco de Dados** (Engenharia de Computação, 2026/2).
Eu modelei e implementei o banco de dados de uma academia: alunos, planos, matrículas, professores, treinos e exercícios. O projeto vai do modelo conceitual (MER) até um site que acessa o banco.

**Autor:** Suzana Silveira
**Professora:** Wilcilene
**Data:** dezembro de 2026

---

## Sumário

1. [O que o sistema faz](#1-o-que-o-sistema-faz)
2. [Tecnologias](#2-tecnologias)
3. [Arquivos do projeto](#3-arquivos-do-projeto)
4. [Como executar](#4-como-executar)
5. [Modelagem](#5-modelagem)
6. [Itens mínimos do trabalho](#6-itens-mínimos-do-trabalho)
7. [Álgebra relacional](#7-álgebra-relacional)
8. [Decisões que tomei](#8-decisões-que-tomei)
9. [Dificuldades e limitações](#9-dificuldades-e-limitações)

---

## 1. O que o sistema faz

A academia precisa controlar quem está matriculado, em qual plano, e quais treinos os professores montam. O banco guarda:

- **Alunos**, com nome, CPF e telefone;
- **Planos** (mensal, trimestral, anual), com duração, valor e o professor responsável;
- **Matrículas**, ligando um aluno a um plano, com datas e status (ATIVA, INATIVA ou CANCELADA);
- **Professores**, com o registro profissional (CREF);
- **Treinos**, elaborados por um professor;
- **Exercícios**, que compõem os treinos com séries, repetições e carga.

## 2. Tecnologias

| Tecnologia | Uso |
| --- | --- |
| MySQL 8.0 | Sistema gerenciador de banco de dados |
| MySQL Workbench | Executar o SQL e gerar o diagrama |
| draw.io | Desenho do MER |
| Node.js (LTS) | Aplicação que acessa o banco |
| Express | Servidor do site (rotas da API) |
| `mysql2` | Driver do MySQL para Node.js |
| HTML, CSS e JavaScript | Páginas do site (pasta `public`) |

## 3. Arquivos do projeto

| Arquivo | Conteúdo |
| --- | --- |
| `MER_Academia_Atividade_6.drawio.pdf` | Modelo Entidade-Relacionamento |
| `academia.sql` | Criação do banco, dados, consultas, índice, transações, view, procedure, função, gatilhos e usuário da aplicação |
| `app_academia_dao.js` | Demonstração no terminal: driver, pool, padrão DAO e SQL injection |
| `academia-app/` | Site completo (Node + Express + `mysql2`), descrito na seção 4.3 |
| `README.md` | Este arquivo |

## 4. Como executar

### 4.1 Criar o banco

1. Instale o **MySQL Server 8.0** e o **MySQL Workbench**.
2. Abra o Workbench e conecte em `Local instance MySQL80` com a senha do `root`.
3. Abra o arquivo: **File → Open SQL Script** → `academia.sql`.
4. Execute o arquivo inteiro com **Ctrl + Shift + Enter**, sem selecionar nada.
5. Atualize o painel **Schemas** e confira se o banco `academia` apareceu.

O script começa com `DROP DATABASE IF EXISTS academia;`, então posso executá-lo quantas vezes precisar e ele recria tudo do zero.

Para demonstrar uma parte só, seleciono as linhas com o mouse e executo com **Ctrl + Shift + Enter**. As linhas que começam com `-- TESTE DE ERRO` são comandos que **devem falhar**, para provar que as regras funcionam. Para rodá-los, tiro o `-- ` e executo cada um sozinho.

### 4.2 Rodar a demonstração no terminal

Com o banco já criado:

```
npm install mysql2
node app_academia_dao.js
```

A aplicação usa o usuário `app_academia`, que o próprio script SQL cria (linhas 476-481). A senha do script (`Senha#Forte123`) é só para este trabalho, em ambiente local.

### 4.3 Rodar o site

Com o banco já criado, na pasta `academia-app`:

```
npm install
npm start
```

Abra `http://localhost:3000`. O menu tem as abas **Alunos**, **Planos**, **Matrículas**, **Treinos**, **Auditoria** e **Segurança**. A aba Auditoria mostra o `log_matricula` preenchido pelo gatilho, e a aba Segurança repete a demonstração do SQL injection.

Se o site não conectar:

- `Access denied`: a senha do `db.js` está diferente da senha do usuário `app_academia` no MySQL.
- `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`: falta `allowPublicKeyRetrieval: true` no `db.js` (já está no arquivo entregue).

Estrutura do site:

| Pasta ou arquivo | Função |
| --- | --- |
| `db.js` | Cria o pool de conexões, com o usuário `app_academia` |
| `server.js` | Servidor Express: recebe o pedido do navegador, chama o DAO e devolve JSON |
| `dao/` | Uma classe por tabela (`AlunoDAO`, `PlanoDAO`, `MatriculaDAO`, `TreinoDAO`, `ProfessorDAO`, `LogDAO`) |
| `public/` | Páginas do site: `index.html`, `app.js` e `estilo.css` |

Caminho de um pedido: navegador (`app.js`, `fetch`) → rota no `server.js` → DAO (SQL com `?`) → pool do `db.js` → MySQL, e a resposta volta pelo mesmo caminho. A lista de alunos sai em ordem alfabética pelo nome (`ORDER BY nome`), porque é como a recepção procura; por isso a coluna `#` (o id) não aparece em ordem.

## 5. Modelagem

### 5.1 Modelo conceitual (MER)

O MER tem 6 entidades e os relacionamentos abaixo.

| Relacionamento | Entidades | Cardinalidade |
| --- | --- | --- |
| realiza | ALUNO e MATRÍCULA | 1:N |
| possui | PLANO e MATRÍCULA | 1:N |
| possui | PROFESSOR e PLANO | 1:N |
| elabora | PROFESSOR e TREINO | 1:N |
| composto por | TREINO e EXERCÍCIO | N:M |

**Participação.** Considerei participação **total** do lado N dos relacionamentos 1:N: toda matrícula tem um aluno e um plano, todo plano tem um professor e todo treino foi elaborado por um professor. Isso aparece no banco como `NOT NULL` na chave estrangeira. O lado 1 tem participação parcial, porque um aluno pode existir sem matrícula e um professor sem treino (o professor 3, Paulo, tem plano e nenhum treino). No N:M entre treino e exercício, os dois lados são parciais, porque o banco não obriga nenhum deles.

### 5.2 Modelo relacional

Regras que apliquei na conversão do MER:

- Cada **entidade** virou uma **tabela**.
- Em cada relacionamento **1:N**, a chave primária do lado 1 virou **chave estrangeira** no lado N.
- O relacionamento **N:M** virou uma **tabela associativa** (`treino_exercicio`) com chave primária composta.

| Tabela | Chave primária | Chaves estrangeiras |
| --- | --- | --- |
| `aluno` | `id_aluno` | |
| `professor` | `id_professor` | |
| `plano` | `id_plano` | `id_professor` → `professor` |
| `exercicio` | `id_exercicio` | |
| `matricula` | `id_matricula` | `id_aluno` → `aluno`, `id_plano` → `plano` |
| `treino` | `id_treino` | `id_professor` → `professor` |
| `treino_exercicio` | (`id_treino`, `id_exercicio`) | `id_treino` → `treino`, `id_exercicio` → `exercicio` |
| `log_matricula` | `id_log` | (tabela de auditoria dos gatilhos) |

Chaves candidatas além da primária: `cpf` em `aluno` e `cref` em `professor`, ambas com `UNIQUE`.

## 6. Itens mínimos do trabalho

Onde cada item do enunciado está implementado. Os números são **linhas do arquivo `academia.sql`**. O arquivo está organizado pelos 12 itens e tem um índice no topo (linhas 8-20) com a linha onde cada item começa.

| # | Item | Onde está |
| --- | --- | --- |
| 1 | Modelagem conceitual (MER) | PDF do MER; relacionamentos e participação comentados nas linhas 22-34 |
| 2 | Modelo relacional (PK e FK) | Mapeamento nas linhas 24-34; chaves estrangeiras 65, 84-85, 93 e 106-107; PK composta 104; consultas das chaves no banco nas linhas 498-505 |
| 3 | Normalização (3FN) | Justificativa nas linhas 419-424; `treino_exercicio` 98-109; tabela não normalizada de exemplo 426-432 |
| 4 | Álgebra relacional | Seção 7 deste README; as 3 consultas nas linhas 232-247; demais operadores nas linhas 249-273 |
| 5 | DDL | `CREATE TABLE` 42-119; `UNIQUE` 45 e 52; `CHECK` 63-64, 83 e 105; `ALTER TABLE` 123-126 e 396 |
| 6 | DML | `INSERT` 134-169; `UPDATE` 174; `DELETE` 180; `WHERE` e `ORDER BY` 186-188; `JOIN` 192-207; subconsulta 210-213; `GROUP BY` e `HAVING` 216-220 |
| 7 | View | `vw_matriculas_ativas` 296-303; `vw_aluno_publico` 306-310 |
| 8 | Função e procedure | Procedure `sp_matricular_aluno` 318-325; função `fn_total_exercicios` 328-334; chamadas 339-342 |
| 9 | Gatilho | `trg_audita_status` 349-356; `trg_valida_datas` 359-365; teste 369-371 |
| 10 | Índice | 374-397 (`EXPLAIN` antes na 386, `CREATE INDEX` na 388, `EXPLAIN` depois na 391) |
| 11 | Transação | `ROLLBACK` 402-406; `COMMIT` 409-415 |
| 12 | Conexão aplicação-BD | Usuário `app_academia` em 476-481; driver, pool e consulta parametrizada em `academia-app/db.js` e `dao/`; demonstração no terminal em `app_academia_dao.js` |

### Contexto de uso de cada item

**View.** A `vw_matriculas_ativas` junta aluno, plano e matrícula e mostra só as matrículas ativas. É o que a recepção consulta no dia a dia sem escrever o `JOIN`. A `vw_aluno_publico` mostra só `id_aluno` e `nome`, escondendo CPF e telefone, e por ter uma única tabela aceita `UPDATE`.

**Procedure e função.** A `sp_matricular_aluno(aluno, plano)` cria a matrícula já com a data de hoje, a data final calculada pela duração do plano e o valor do plano. Assim a regra fica num lugar só. A função `fn_total_exercicios(treino)` devolve quantos exercícios um treino tem e pode ser usada dentro de um `SELECT`.

**Gatilhos.** O `trg_audita_status` roda depois de um `UPDATE` em `matricula` e grava em `log_matricula` o status antigo, o novo, o usuário e a hora. O `trg_valida_datas` roda antes do `INSERT` e bloqueia uma matrícula com data final anterior à inicial.

**Índice.** Busquei alunos pelo nome, que é a consulta mais comum na recepção. Com 4 alunos o MySQL nem usaria um índice, então o script insere 10.000 alunos de teste. Antes do índice o `EXPLAIN` mostra `type = ALL` (lê a tabela toda, 10004 linhas no meu teste). Depois de criar `idx_aluno_nome`, mostra `type = ref` com 1 linha. O índice é uma B-tree, boa para igualdade e para faixas. O custo é espaço extra e escritas um pouco mais lentas. Depois dos testes, o script apaga os alunos de teste.

**Transação.** Mostrei os dois caminhos. No primeiro, insiro um aluno, conto 5 e dou `ROLLBACK`: a contagem volta a 4. No segundo, insiro o aluno e a matrícula dele juntos e dou `COMMIT`. O `ROLLBACK` desfaz o aluno, mas o contador do `AUTO_INCREMENT` já tinha avançado, por isso o id 5 fica pulado e o Pedro entra com o id 6.

- **Atomicidade:** os dois comandos valem juntos ou nenhum vale; o `ROLLBACK` prova isso.
- **Consistência:** as regras (`CHECK`, `FOREIGN KEY`, `UNIQUE`) valem antes e depois da transação.
- **Isolamento:** outra conexão não enxerga o aluno antes do `COMMIT`.
- **Durabilidade:** depois do `COMMIT` os dados continuam gravados mesmo se o servidor cair.

## 7. Álgebra relacional

Três consultas do projeto escritas em álgebra relacional.

**Consulta 1: matrículas ativas** (seleção)

```
σ status = 'ATIVA' (matricula)
```

```sql
SELECT * FROM matricula WHERE status = 'ATIVA';
```

**Consulta 2: aluno e plano das matrículas ativas** (junção, seleção e projeção)

```
π aluno.nome, plano.nome_plano (
    σ matricula.status = 'ATIVA' (
        (aluno ⋈ aluno.id_aluno = matricula.id_aluno matricula)
        ⋈ matricula.id_plano = plano.id_plano plano
    )
)
```

```sql
SELECT a.nome, p.nome_plano
FROM matricula m
JOIN aluno a ON a.id_aluno = m.id_aluno
JOIN plano p ON p.id_plano = m.id_plano
WHERE m.status = 'ATIVA';
```

Lendo de dentro para fora: primeiro junto aluno com matrícula pela chave do aluno, depois junto o resultado com plano pela chave do plano. Em seguida filtro só as matrículas ativas (σ) e por fim mantenho apenas as duas colunas pedidas (π). O SQL escreve na ordem `FROM/JOIN`, `WHERE`, `SELECT`, que corresponde a essas três etapas. Esta consulta é a mesma que está na view `vw_matriculas_ativas` (linhas 296-301).

**Consulta 3: professores que têm plano mas não têm treino** (diferença)

```
π id_professor (plano) − π id_professor (treino)
```

```sql
SELECT id_professor FROM plano
WHERE id_professor NOT IN (SELECT id_professor FROM treino);
```

O resultado é o professor 3 (Paulo), que tem um plano e nenhum treino.

## 8. Decisões que tomei

**Séries, repetições e carga ficam em `treino_exercicio`.** No MER eu desenhei esses três atributos ligados a EXERCÍCIO, mas na conversão para o modelo relacional movi para a tabela associativa. O mesmo exercício pode ter 4 séries de 10 em um treino e 3 de 12 em outro, então esses valores dependem do **par** treino + exercício e não só do exercício. Se ficassem em `exercicio`, o banco repetiria o exercício a cada treino (anomalia de atualização). Isso é a **2FN**: nenhum atributo depende de só parte da chave composta.

**O valor do plano fica em `plano`, e `matricula` guarda o `valor_matricula`.** Pela 3FN, o preço do plano depende do plano, e não da matrícula, por isso ele está em `plano`. Já o `valor_matricula` é o preço cobrado **no dia** da matrícula: se o plano ficar mais caro depois, as matrículas antigas continuam com o valor que o aluno pagou. É uma redundância consciente.

**Telefone como atributo simples.** No MER o telefone é um atributo de ALUNO, então ficou como coluna de `aluno`. Se um aluno puder ter vários telefones, o certo seria uma tabela separada (1FN).

**Aluno e treino não se relacionam.** No meu MER o treino é elaborado por um professor, mas não aponta para um aluno. Segui o desenho. Para ligar o treino a um aluno, o certo seria alterar o MER antes.

**Usuário da aplicação com poucos privilégios.** O programa não usa o `root`. O usuário `app_academia` só pode `SELECT`, `INSERT`, `UPDATE`, `DELETE` e `EXECUTE` no banco `academia`. Não pode apagar tabelas nem alterar a estrutura.

**Consulta parametrizada.** Na aplicação, os valores vão separados do SQL, com `?`. Para demonstrar o problema, deixei também uma versão **vulnerável** que concatena texto. Com a entrada `x' OR '1'='1`, a versão vulnerável devolve todos os alunos, e a segura devolve vazio, porque procura um aluno com esse nome.

### A aplicação (`app_academia_dao.js` e `academia-app`)

| Parte | O que faz |
| --- | --- |
| Driver `mysql2` | Faz a ponte entre o Node.js e o MySQL |
| Pool de conexões | Mantém até 5 conexões abertas e reaproveita, em vez de abrir uma por pedido |
| `AlunoDAO` | Reúne o SQL da tabela `aluno`: inserir, buscar, atualizar, remover |
| `MatriculaDAO` | Lê a view `vw_matriculas_ativas` e chama a procedure `sp_matricular_aluno` |
| `main()` (terminal) | Demonstra a busca, o ataque, o CRUD e a listagem |
| `server.js` (site) | Rotas da API (`/api/alunos`, `/api/matriculas`, `/api/auditoria` e outras) que chamam os DAOs |

O **DAO** (*Data Access Object*) isola o acesso ao banco em classes. O resto do programa só chama métodos como `inserir()`, sem escrever SQL. Se o banco mudar, só o DAO muda.

**Opções de conexão no `db.js`.** `dateStrings: true` faz a data chegar como texto (`2026-10-01`), sem horário nem mudança de dia por fuso. `allowPublicKeyRetrieval: true` é exigido pelo MySQL 8 para o usuário novo logar sem SSL, e uso o endereço `127.0.0.1` porque o `localhost` deu problema na minha máquina.

## 9. Dificuldades e limitações

- A fonte de dados é pequena e fictícia, só para demonstração.
- A divisão da álgebra relacional também não existe no SQL. Simulei com `GROUP BY` e `HAVING COUNT` (linhas 267-273).
- As tabelas de generalização (`pessoa`, `aluno_esp`, `professor_esp`, linhas 458-474) estão na seção de extras do SQL e não fazem parte dos 12 itens nem do fluxo principal do sistema.
- A senha do usuário da aplicação está escrita no código (`db.js` e `app_academia_dao.js`). Num sistema real ela ficaria em uma variável de ambiente.
- O site não tem login: qualquer pessoa que abrir `http://localhost:3000` usa todas as telas. Para o trabalho ele roda só no meu computador.
- Testei o script e o site num servidor MariaDB 10.11, que é parecido com o MySQL 8 mas não idêntico. Por isso rodo o script de novo no MySQL 8 do Workbench antes de apresentar.
- O script usa `SET SESSION cte_max_recursion_depth`, que existe no MySQL 8. Em MariaDB o nome da variável é outro.

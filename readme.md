<div align="center">
  <img src="src/app/assets/header.png" alt="holistic Banner" width="100%">

# Holistic

> Por Ísis Karoline, Marcus Fonsêca e Pedro Mendes

[![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)](https://www.prisma.io/)
[![Better Auth](https://img.shields.io/badge/Better_Auth-FF4500?style=for-the-badge&logo=auth0&logoColor=white)](https://www.better-auth.com/)

</div>

---
## Sobre o Projeto

O **Holistic** é uma plataforma única para organização pessoal, integrando calendário, lista de tarefas inteligente com subtarefas e progresso, e um sistema de rotinas para automação de hábitos. O sistema funciona via navegador e conta com suporte para dispositivos móveis.

---

## Funcionalidades disponíveis

O Holistic reúne tarefas, eventos e uma grade semanal de rotina. As funcionalidades abaixo foram conferidas na interface e nos serviços do projeto.

### 1. Tarefas e subtarefas

É possível criar, editar e excluir tarefas com título, descrição, horários previstos, prioridade, frequência, subtarefas e etiquetas. O intervalo entre início e término é usado como duração estimada pelo ajuste; por exemplo, das 17h às 19h corresponde a 120 minutos.

- **Acompanhamento:** subtarefas podem ser adicionadas, removidas e marcadas como concluídas. O progresso é calculado pela proporção de subtarefas concluídas.
- **Conclusão:** a tarefa principal não pode ser concluída enquanto houver subtarefas pendentes. Ao completar a última subtarefa, o sistema atualiza o status da tarefa principal.
- **Prioridade:** o formulário oferece Normal, Baixa e Alta. O serviço de ajuste também reconhece Média, embora essa opção não esteja disponível no formulário padrão.
- **Ajuste automático:** cada tarefa pode ter essa opção ativada ou desativada; por padrão, ela vem desativada.

### 2. Ajuste automático

O projeto tem um serviço que redistribui tarefas elegíveis. Quando o serviço é executado, considera tarefas não concluídas, marcadas para ajuste automático, com prioridade diferente de Normal e planejadas para o dia anterior. Eventos ocupam horários e não são alterados por esse processo.

| Prioridade | Peso usado pelo serviço |
| ---------- | ----------------------- |
| Normal | 0 |
| Baixa | 10 |
| Média | 25 |
| Alta | 50 |

O limite é fixo em 100 pontos por dia. O serviço procura o primeiro horário livre entre 06h e 23h, respeitando a duração estimada e os eventos existentes. Se a duração não estiver definida, usa a diferença entre os horários ou, como último recurso, 60 minutos. Sem vaga no dia, procura nos dias seguintes, por no máximo 90 dias.

Uma data final em um dia diferente da data de criação funciona como prazo e limita a busca quando ainda está no futuro. Se a data final for no mesmo dia da criação, o serviço a interpreta como uma preferência de horário, não como um prazo limite. Se o prazo já passou, o serviço ainda pode tentar alocar a tarefa no dia atual.

**Exemplo:** uma tarefa Alta pendente de ontem pesa 50 pontos. Se as tarefas já planejadas para hoje somam 75, ela não cabe no limite de 100; o serviço procura o próximo dia com pontuação disponível e um intervalo de horário livre.

**Limite atual:** o ajuste está disponível pela rota autenticada `/api/ajuste-automatico`, mas o projeto não contém um agendador que a execute automaticamente à meia-noite nem aciona o ajuste ao criar uma tarefa. A capacidade diária de 100 pontos também não é configurável pela interface.

### 3. Eventos

Eventos representam compromissos com data e horário fixos, como reuniões, aulas ou feriados. Podem ser criados, editados e excluídos, e incluem título, descrição, horário, local e frequência. O formulário valida que o término não seja anterior ao início. Também é possível criar um evento de dia inteiro, sem informar horários.

Os eventos não são movidos pelo ajuste automático, mas podem ser deslocados manualmente no calendário. O local informado aparece na agenda.

### 4. Calendário e agenda diária

- **Calendário mensal:** apresenta tarefas e eventos no mês, permite abrir os itens de um dia e arrastar itens para outra data. Ao mover um item, o calendário preserva o horário e a duração; tarefas concluídas não podem ser movidas.
- **Seleção no calendário:** permite selecionar vários itens e excluí-los em conjunto após uma confirmação.
- **Sinalização de prazos:** tarefas podem receber indicadores de atrasada, vence hoje ou urgente, conforme a proximidade do término.
- **Filtro de ajuste automático:** o calendário pode mostrar apenas tarefas marcadas para ajuste. Esse filtro não executa o ajuste; apenas filtra a visualização.
- **Agenda diária:** permite navegar para o dia anterior ou seguinte, exibe tarefas e eventos em ordem cronológica e pagina os resultados.
- **Ações na agenda:** é possível selecionar itens, editar um item por vez e excluir vários de uma vez. Tarefas podem ser concluídas; subtarefas podem ser expandidas e marcadas individualmente. Eventos podem ser editados e excluídos.

### 5. Grade semanal de rotina

A tela Rotina organiza tarefas e eventos marcados como rotina em uma grade de 30 em 30 minutos, das 06h às 22h. Ao clicar em um horário, o formulário preenche o dia e o intervalo; também é possível editar ou excluir compromissos existentes.

Os blocos da rotina aceitam cores predefinidas ou uma cor personalizada. Se o horário escolhido sobrepuser outro compromisso do mesmo dia, o formulário informa o conflito e não permite salvar até que o horário seja alterado.

### 6. Busca e etiquetas

Na agenda diária, a busca por termo procura palavras no título ou na descrição de tarefas e eventos. A busca por etiqueta é uma opção separada e, na interface atual, filtra tarefas. É possível informar várias etiquetas separadas por vírgula; o resultado inclui tarefas que tenham **ao menos uma** das etiquetas informadas.

As etiquetas pertencem a um usuário, podem receber uma cor e podem ser selecionadas ou criadas durante o preenchimento de uma tarefa. A criação de etiquetas e sua associação a eventos não está disponível nos formulários atuais.

### 7. Comandos por voz

O comando de voz permite criar até cinco tarefas ou eventos em uma solicitação. O sistema transcreve o áudio, interpreta os dados e apresenta uma confirmação antes de salvar. É possível revisar o que foi identificado, e comandos ambíguos podem ser refeitos ou preenchidos pelo formulário.

Também é possível pedir a exclusão de tarefas, eventos ou ambos. Antes de excluir, o sistema apresenta uma prévia dos itens encontrados e exige confirmação. A exclusão em massa não é aceita e comandos de edição por voz não são suportados.

Datas relativas consideram o dia atual: se o dia da semana mencionado já ocorreu ou é o dia atual, o sistema considera a semana seguinte. Horários vagos como “de manhã”, “de tarde” e “de noite” são interpretados como 09h, 14h e 20h. Para tarefas com horário de início, se não houver duração nem término, o sistema usa uma hora; para eventos por voz, um término omitido também recebe uma hora de duração.

### 8. Produtividade

O perfil apresenta um gráfico de rendimento de tarefas nos períodos mensal, semestral ou anual. A visão mensal agrupa por semana; as outras agrupam por mês. O painel mostra rendimento geral, quantidade concluída e total de tarefas, e permite visualizar resultados por etiqueta ou por prioridade.

O cálculo considera o progresso de cada tarefa: concluídas contam como 100%; tarefas com subtarefas contam pela proporção concluída; tarefas sem subtarefas e ainda não concluídas contam como 0%.

**Exemplo:** em um período com 10 tarefas, 5 concluídas e 2 com metade das subtarefas concluídas, o rendimento é 60%: `(5 + 0,5 + 0,5) / 10`.

O gráfico considera tarefas criadas dentro do período escolhido. O código atual não bloqueia a edição de itens com mais de 30 dias.

### 9. Conta e perfil

É possível criar uma conta com nome, e-mail e senha (mínimo de seis caracteres), entrar com e-mail e senha e sair da conta. As páginas de agenda, calendário e perfil exigem autenticação; a API da rotina também exige uma sessão válida. O perfil exibe o nome, o e-mail e o gráfico de produtividade, mas não oferece edição dos dados da conta.

### 10. Recursos para desenvolvimento

O projeto usa Next.js 16, TypeScript, Better Auth, Prisma e PostgreSQL. As rotas da API validam a sessão, os DTOs validam entradas com Zod, os serviços aplicam regras de negócio e os repositórios acessam os dados.

A documentação interativa da API está disponível em `/api-docs`, com referências para a API principal e para os endpoints de autenticação.

### Limitações identificadas na implementação

- Os campos de frequência podem ser preenchidos em tarefas e eventos, mas o código não gera automaticamente as ocorrências recorrentes nem oferece as opções de editar/excluir uma série descritas no guia. No formulário de tarefas há as opções sem frequência, semanal e mensal; no de eventos há também anual.
- O projeto não implementa notificações internas nem integração com Telegram.
- O modo local/SQLite e a sincronização estão incompletos: o envio para a nuvem sincroniza tarefas e subtarefas, mas ainda não sincroniza eventos nem etiquetas. Portanto, o README não descreve isso como suporte offline completo.
- O bloqueio de edição após 30 dias e os ciclos Semana A/Semana B ou múltiplas rotinas descritos no guia não foram encontrados na implementação atual.
- A agenda exibe uma ação para finalizar eventos, mas o modelo e a API de eventos não têm um campo de status para persistir essa conclusão; por isso, essa ação não é documentada como funcionalidade disponível.

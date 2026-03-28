<div align="center">
  <img src="https://via.placeholder.com/800x250?text=PRIORIZE+PLATFORM" alt="Priorize Banner" width="100%">

  # Priorize

  > Por Ísis Karoline, Marcus Fonsêca e Pedro Mendes

  [![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
  [![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)](https://www.prisma.io/)
  [![Better Auth](https://img.shields.io/badge/Better_Auth-FF4500?style=for-the-badge&logo=auth0&logoColor=white)](https://www.better-auth.com/)
</div>

---

## Sobre o Projeto
O **Priorize** é uma plataforma única para organização pessoal, integrando calendário, lista de tarefas inteligente com subtarefas e progresso, e um sistema de rotinas para automação de hábitos. O sistema funciona via navegador e conta com suporte para dispositivos móveis.

---

## Requisitos Funcionais (RF)

<details>
<summary><b>RF001 - Gerenciar Tarefas</b></summary>

O sistema permite criar, alterar e deletar tarefas que representam atividades com prazos ou horários flexíveis.

* **RF001.01 - Ajuste automático:** Reorganiza horários e datas. Tarefas não finalizadas movem-se para o dia seguinte; novas inserções ajustam os horários das subsequentes.
* **RF001.02 - Modo rotina:** Repetição automática (diária, semanal, mensal, anual).
* **RF001.03 - Notificações:** Configuração de alertas internos ou via sistemas externos (Ex.: Telegram).
</details>

<details>
<summary><b>RF002 - Gerenciar Eventos</b></summary>

Gestão de compromissos específicos (reuniões, aulas, feriados) com intervalos de tempo fixos. Diferente das tarefas, eventos não possuem ajuste automático.

* **RF002.01 - Notificações:** Alertas configuráveis no sistema ou via Telegram.
</details>

<details>
<summary><b>RF003 - Visualizar itens</b></summary>

O sistema oferece três modos de visualização:
1. **Modo calendário:** Escalas de calendário para tarefas e eventos.
2. **Modo agenda:** Exibição cronológica do dia com barra de progresso para tarefas.
3. **Modo rotina:** Foco em tarefas que se repetem.
</details>

<details>
<summary><b>RF004 - Pesquisar itens</b></summary>

Busca de itens por nome, descrição, tags ou combinações de tags.
</details>

<details>
<summary><b>RF005 - Comandos de voz</b></summary>

Permite a criação de tarefas e eventos por meio de comandos de voz.
</details>

<details>
<summary><b>RF006 - Acesso ao sistema</b></summary>

Acesso restrito via login e senha.
</details>

<details>
<summary><b>RF007 - Observação de rendimento</b></summary>

Cálculo de produtividade baseado no cumprimento de tarefas em intervalos mensais, semestrais ou anuais.
</details>

---

## Requisitos Não Funcionais (RNF)

<details>
<summary><b>RNF001 - Arquitetura baseada em web</b></summary>

* O sistema deve ser disponibilizado como uma aplicação web.
* A interface deve ser responsiva, permitindo o acesso em diferentes resoluções de tela (desktop, notebook, tablet e smartphone).
</details>

<details>
<summary><b>RNF002 - Usuários do sistema</b></summary>

* O sistema é destinado a usuários individuais que desejam melhorar sua produtividade pessoal, organizar tarefas, gerenciar eventos e acompanhar compromissos diários de forma prática e centralizada.
* Esses usuários podem ser estudantes, profissionais, empreendedores ou qualquer pessoa que busque otimizar o gerenciamento de suas atividades e tempo.
</details>

---

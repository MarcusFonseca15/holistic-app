# Plano de Ação: Centralização e Padronização da Estilização do Holistic

Este documento serve como o plano de ação detalhado para unificar a estilização do aplicativo **Holistic** sob variáveis globais de CSS, avaliando também a adoção de unidades dinâmicas (`vw`) e prevendo os possíveis impactos no comportamento visual do sistema.

---

## 1. Análise da substituição de Pixel (`px`) por Viewport Width (`vw`)

Substituir todas as fontes e tamanhos fixos (`px`) por unidades relativas ao tamanho da tela (`vw`) é uma decisão com pontos fortes e fracos significativos:

### Como funciona
A unidade `1vw` equivale a 1% da largura total da janela de visualização do navegador (viewport).
*   Se a tela do usuário tem `1200px` de largura, `1vw` = `12px`.
*   Se a tela do usuário tem `375px` (mobile), `1vw` = `3.75px`.

### Vantagens
*   **Ajuste fluido automático:** O layout e os textos encolhem ou crescem proporcionalmente à largura da tela do dispositivo sem depender estritamente de breakpoints de media queries.

### Desvantagens Críticas (Por que usar `vw` puro é problemático)
1.  **Ilegibilidade em Dispositivos Móveis:** Em telas muito estreitas (ex: celulares antigos com `320px`), fontes baseadas em `vw` se tornam microscópicas e ilegíveis (ex: `3vw` = `9.6px`).
2.  **Gigantismo em Monitores Grandes/Ultrawide:** Em monitores widescreen ou 4K (ex: `2560px`), as fontes ficam imensas (ex: `3vw` = `76.8px`).
3.  **Acessibilidade Quebrada:** O recurso padrão de acessibilidade dos navegadores (Zoom de Texto) é ignorado quando fontes são dimensionadas em `vw`, violando diretrizes de acessibilidade (WCAG).

### 💡 A Solução Recomendada: Tipografia Fluida com `clamp()` e `rem`
Em vez de substituir diretamente `px` por `vw` puros, a melhor prática na Web moderna é utilizar a função `clamp()` combinando um tamanho mínimo, um tamanho fluído em `vw` e um tamanho máximo:

```css
/* Exemplo de uso para um H1 responsivo */
font-size: clamp(20px, 3vw + 8px, 36px);
```
Isso garante que:
*   A fonte **nunca** fique menor que `20px` (segurança no mobile).
*   A fonte **nunca** fique maior que `36px` (segurança no desktop/ultrawide).
*   A fonte cresça de forma fluida entre esses dois extremos.

Para textos pequenos e labels comuns, a recomendação ideal é usar **`rem`** (unidade relativa à fonte raiz do navegador, geralmente baseada em 16px), que respeita o zoom de acessibilidade perfeitamente.

---

## 2. Mapeamento de Arquivos para Refatoração

Os seguintes arquivos precisarão ser editados para remover variáveis SCSS locais redundantes e implementar as propriedades CSS globais:

### Arquivo Central (Onde os tokens serão criados)
*   [NEW/MODIFY] [globals.css](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/styles/globals.css)

### Estilos de Páginas (Views)
*   [MODIFY] [agenda.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/agenda/agenda.module.scss)
*   [MODIFY] [calendar.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/calendar/calendar.module.scss)
*   [MODIFY] [login.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/login/login.module.scss)
*   [MODIFY] [signup.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/signup/signup.module.scss)
*   [MODIFY] [profile.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/profile/profile.module.scss)
*   [MODIFY] [profile.page.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/profile/profile.page.module.scss)
*   [MODIFY] [rotina.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/(pages)/rotina/rotina.module.scss)

### Estilos de Componentes
*   [MODIFY] [VerticalMenu.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/VerticalMenu/VerticalMenu.module.scss)
*   [MODIFY] [Greetings.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/Greetings/Greetings.module.scss)
*   [MODIFY] [Header.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/Header/header.module.scss)
*   [MODIFY] [LogoutButton.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/LogoutButton/LogoutButton.module.scss)
*   [MODIFY] [ActionBarClient.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/ActionBarClient/ActionBarClient.module.scss)
*   [MODIFY] [AgendaCliente.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/AgendaCliente/AgendaCliente.module.scss)
*   [MODIFY] [AgendaCreateTaskModal.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/AgendaCreateTaskModal/AgendaCreateTaskModal.module.scss)
*   [MODIFY] [CalendarMonthView.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/CalendarMonthView/CalendarMonthView.module.scss)
*   [MODIFY] [CompromissoBloco.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/CompromissoBloco/CompromissoBloco.module.scss)
*   [MODIFY] [ConfirmationModal.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/ConfirmationModal/ConfirmationModal.module.scss)
*   [MODIFY] [DayModal.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/DayModal/DayModal.module.scss)
*   [MODIFY] [EventForm.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/EventForm/EventForm.module.scss)
*   [MODIFY] [GradeSemanal.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/GradeSemanal/GradeSemanal.module.scss)
*   [MODIFY] [GraficoRendimento.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/GraficoRendimento/GraficoRendimento.module.scss)
*   [MODIFY] [TaskForm.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/TaskForm/TaskForm.module.scss)
*   [MODIFY] [VoiceModal.module.scss](file:///c:/Users/marcu/Documentos/CODIGOS/holistic-app/holistic-app/src/app/components/VoiceModal/VoiceModal.module.scss)

---

## 3. Cronograma e Fases de Execução

Para minimizar o risco de quebrar a interface do sistema em produção, a aplicação do plano deve seguir as seguintes fases:

```mermaid
graph TD
    A[Fase 1: Configuração do globals.css] --> B[Fase 2: Refatoração dos Menus e Rodapés]
    B --> C[Fase 3: Refatoração de Cards e Listas Básicas]
    C --> D[Fase 4: Formulários e Modais de Edição]
    D --> E[Fase 5: Libs Complexas - FullCalendar & Recharts]
```

### Fase 1: Configuração de Tokens (`globals.css`)
1.  Introduzir a paleta de cores unificada em variáveis `:root`.
2.  Declarar a escala tipográfica base com a lógica de `rem` / `clamp()`.
3.  Definir as variáveis de bordas (`border-radius`) e espaçamento padronizados.

### Fase 2: Layouts Base & Navegação
1.  Editar `VerticalMenu.module.scss` e `header.module.scss` substituindo as variáveis Sass redundantes por `var()`.
2.  Garantir a importação automática do font-family padrão no corpo global.

### Fase 3: Cards de Visualização
1.  Migrar componentes leves como `Greetings` e `AgendaCliente` para a nova paleta.
2.  Simplificar as disparidades de tamanho nos chips de tarefas e subtítulos (unificando para `var(--font-size-sm)` e `var(--font-size-xs)`).

### Fase 4: Modais e Inputs
1.  Substituir os estilos em `TaskForm.module.scss` e `EventForm.module.scss`.
2.  Refatorar `DayModal.module.scss`, aplicando as variáveis de raio de borda globais.

### Fase 5: Integrações Complexas
1.  Adaptar o `CalendarMonthView` para usar variáveis do root, assegurando que o FullCalendar não tenha conflitos.
2.  Alinhar as métricas e paletas do `GraficoRendimento`.

---

## 4. O que prever de acontecer (Riscos, Impactos & Mitigações)

### Risco A: Ilegibilidade e Quebra com unidades Viewport (`vw`)
*   **O que pode acontecer:** Se aplicadas sem a trava de segurança do `clamp()`, as fontes dos botões ou títulos menores podem encolher a ponto de desaparecer em dispositivos pequenos ou esticar excessivamente em monitores grandes.
*   **Mitigação:** Utilizar **`rem`** como unidade padrão para a escala tipográfica corporativa e reservar `clamp(min, fluid, max)` exclusivamente para elementos decorativos grandes (como títulos principais ou banners).

### Risco B: Sobrescrita de Estilos Globais do FullCalendar e Recharts
*   **O que pode acontecer:** O FullCalendar usa seletores globais específicos (ex: `.fc-daygrid-day`, `.fc-button-primary`). Ao alterar o seletor do `globals.css` ou migrar variáveis, botões ou células do calendário podem perder a formatação ou reverter para o padrão azul do FullCalendar.
*   **Mitigação:** Garantir que o `CalendarMonthView.module.scss` use a diretiva `:global` de forma adequada, mantendo o consumo das variáveis globais através de `var(--color-primary)` e `var(--color-secondary)`.

### Risco C: Mistura de Funções CSS e SASS (Erros de Compilação)
*   **O que pode acontecer:** Algumas funções nativas do Sass (como `darken($primary, 14%)` ou `color-mix(in srgb, $primary 12%, transparent)`) não funcionam nativamente com variáveis CSS padrão (`var(--color-primary)`). Se substituirmos cegamente, o compilador Sass irá quebrar com erro de tipagem.
*   **Mitigação:** Substituir funções Sass por alternativas compatíveis, por exemplo:
    *   Substituir `darken(var(--color-primary))` por uma variável específica pré-calculada: `var(--color-primary-dark)`.
    *   Substituir opacidades por valores RGB expressos em Custom Properties ou utilizar `color-mix` nativo do CSS moderno, se compatível com o navegador alvo.

# Fast Tennis OS — Design System

**Versão:** 1.0  
**Data:** 19/12/2026  
**Abrangência:** toda a aplicação web Fast Tennis OS  
**Direção estética:** minimalismo funcional inspirado no Linear  
**Padrão de componentes:** shadcn/ui + Lucide Icons

---

## 1. Propósito

Fast Tennis OS é uma plataforma de inteligência de mercado para apoiar a operação e a expansão da Fast Tennis. A interface deve ajudar a encontrar, comparar, avaliar e acompanhar oportunidades de forma rápida, confiável e precisa.

O produto deve transmitir a maturidade de uma aplicação SaaS premium: organização, legibilidade, consistência e eficiência operacional.

Este documento é a referência normativa para toda criação ou alteração da interface. Os princípios do Linear são inspiração estética; não se deve reproduzir sua identidade, seu layout proprietário ou seus ativos. A identidade do Fast Tennis OS deve continuar própria.

### Princípios inegociáveis

1. **Clareza antes de decoração.** Cada elemento deve ter uma função.
2. **Densidade com legibilidade.** Exibir informação útil sem criar poluição visual.
3. **Consistência antes de novidade.** Reutilizar componentes e tokens.
4. **Uma ação principal por contexto.** Ações secundárias devem ter menor destaque.
5. **Acessibilidade por padrão.** Navegação por teclado, foco visível, contraste e semântica.
6. **Preservação funcional.** Redesign não autoriza mudanças em regras de negócio, permissões, dados ou integrações.
7. **Identidade discreta.** A marca aparece na navegação; a informação domina a área de trabalho.

## 2. Direção visual

- Dark mode como tema padrão desta versão.
- Superfícies neutras, predominantemente zinc, com azul como cor de ação.
- Hierarquia por tipografia, contraste, alinhamento e espaçamento.
- Bordas de 1px, arredondamentos consistentes e sombras discretas.
- Evitar gradientes, glassmorphism, neons, texturas, ilustrações decorativas, múltiplas sombras e excesso de cartões.
- Evitar títulos duplicados, microtextos que repetem o óbvio, indicadores sem utilidade e badges meramente decorativos.
- Não usar ícones grandes apenas para preencher espaços ou elementos de branding como substitutos de navegação.
- Usar o logotipo oficial do Fast Tennis OS quando disponível. Não inventar um novo logotipo neste redesign.

## 3. Design tokens

### 3.1. Cores semânticas

| Token | Valor | Aplicação |
|---|---|---|
| background | #09090B | Fundo principal da aplicação |
| foreground | #FAFAFA | Texto principal, títulos |
| card | #18181B | Cards, painéis, tabelas |
| card-foreground | #FAFAFA | Texto em cards |
| popover | #18181B | Dropdowns, menus, popovers |
| popover-foreground | #FAFAFA | Conteúdo de superfícies flutuantes |
| secondary | #27272A | Ações secundárias preenchidas |
| secondary-foreground | #FAFAFA | Texto das ações secundárias |
| muted | #27272A | Fundos discretos, áreas secundárias |
| muted-foreground | #A1A1AA | Descrições, metadados, placeholders |
| accent | #27272A | Hover e seleção neutra |
| accent-foreground | #FAFAFA | Texto sobre accent |
| primary | #3B82F6 | Ação primária e destaque de marca |
| primary-foreground | #09090B | Texto sobre primary |
| primary-hover | #60A5FA | Hover da ação primária |
| link | #60A5FA | Links e texto interativo |
| border | #27272A | Divisores e bordas decorativas |
| input | #71717A | Limite de controle quando necessário para identificação |
| input-background | #09090B | Superfície de campos |
| ring | #93C5FD | Indicador de foco |
| destructive | #EF4444 | Ação destrutiva |
| destructive-foreground | #09090B | Texto da ação destrutiva |
| sidebar | #111113 | Fundo da navegação |
| sidebar-foreground | #A1A1AA | Navegação inativa |
| sidebar-primary | #3B82F6 | Ação principal na sidebar |
| sidebar-primary-foreground | #09090B | Texto sobre sidebar-primary |
| sidebar-accent | #172641 | Item ativo da navegação |
| sidebar-accent-foreground | #BFDBFE | Texto do item ativo |
| sidebar-border | #27272A | Separador da sidebar |
| sidebar-ring | #93C5FD | Foco dentro da navegação |

**Regras:** não aplicar branco sobre o azul primário em textos pequenos. Usar foreground escuro sobre primary ou uma combinação alternativa validada. Usar azul-claro para links em superfícies escuras. A borda neutra sutil não substitui a borda de controle de contraste suficiente.

### 3.2. Estados semânticos

| Estado visual | Cor-base | Fundo do badge | Texto do badge | Uso |
|---|---|---|---|---|
| Sucesso | #22C55E | #142B20 | #86EFAC | Ativo, concluído, aprovado, execução bem-sucedida |
| Atenção | #F59E0B | #332812 | #FCD34D | Pendente, em análise, alerta |
| Erro | #EF4444 | #351B20 | #FCA5A5 | Falha, erro de validação, ação crítica |
| Informação | #3B82F6 | #172641 | #BFDBFE | Processando, informação, seleção |
| Neutro | #A1A1AA | #27272A | #D4D4D8 | Inativo, arquivado, desconhecido |

Os rótulos acima são exemplos visuais: devem ser mapeados aos estados já existentes no domínio de cada entidade, sem criar ou alterar status de negócio. Um mesmo status deve ter a mesma representação em toda a aplicação. Não depender apenas de cor; exibir rótulo e, se necessário, ícone.

### 3.3. Implementação CSS de referência

Centralizar os tokens no arquivo global de estilos da aplicação. O bloco abaixo é a fonte de referência para o tema escuro; ajustar o formato à versão instalada de Tailwind e shadcn/ui, sem mudar o resultado visual.

```css
:root {
  --font-sans: "Inter", ui-sans-serif, system-ui, -apple-system, sans-serif;
  --radius: 12px;
  --radius-control: 8px;
  --radius-badge: 6px;
  --radius-card: 12px;
  --shadow-surface: 0 2px 8px rgb(0 0 0 / 0.12);
  --shadow-overlay: 0 12px 32px rgb(0 0 0 / 0.35);

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --space-8: 32px;
  --space-10: 40px;
  --space-12: 48px;
  --space-16: 64px;

  --sidebar-width: 232px;
  --sidebar-width-collapsed: 64px;
  --transition-fast: 150ms;
  --transition-normal: 200ms;
}

.dark {
  color-scheme: dark;
  --background: #09090b;
  --foreground: #fafafa;
  --card: #18181b;
  --card-foreground: #fafafa;
  --popover: #18181b;
  --popover-foreground: #fafafa;
  --primary: #3b82f6;
  --primary-foreground: #09090b;
  --primary-hover: #60a5fa;
  --secondary: #27272a;
  --secondary-foreground: #fafafa;
  --muted: #27272a;
  --muted-foreground: #a1a1aa;
  --accent: #27272a;
  --accent-foreground: #fafafa;
  --link: #60a5fa;
  --destructive: #ef4444;
  --destructive-foreground: #09090b;
  --border: #27272a;
  --input: #71717a;
  --input-background: #09090b;
  --ring: #93c5fd;

  --sidebar: #111113;
  --sidebar-foreground: #a1a1aa;
  --sidebar-primary: #3b82f6;
  --sidebar-primary-foreground: #09090b;
  --sidebar-accent: #172641;
  --sidebar-accent-foreground: #bfdbfe;
  --sidebar-border: #27272a;
  --sidebar-ring: #93c5fd;

  --success: #22c55e;
  --success-bg: #142b20;
  --success-fg: #86efac;
  --warning: #f59e0b;
  --warning-bg: #332812;
  --warning-fg: #fcd34d;
  --error: #ef4444;
  --error-bg: #351b20;
  --error-fg: #fca5a5;
  --info: #3b82f6;
  --info-bg: #172641;
  --info-fg: #bfdbfe;
  --neutral-bg: #27272a;
  --neutral-fg: #d4d4d8;

  --chart-1: #60a5fa;
  --chart-2: #34d399;
  --chart-3: #fbbf24;
  --chart-4: #c084fc;
  --chart-5: #fb7185;
}
```

- Aplicar a classe `.dark` ao elemento raiz. Dark Mode permanece o padrão. Um seletor Dark Mode on/off pode alternar para o tema claro abaixo; a escolha persiste em `localStorage` e deve ser aplicada antes da primeira pintura.

### 3.4. Tema claro

Quando Dark Mode estiver desligado, usar estes tokens de alto contraste. Os tokens escuros da seção 3.3 não mudam.

| Token | Valor |
|---|---|
| background | #FAFAFA |
| foreground | #09090B |
| card | #FFFFFF |
| popover | #FFFFFF |
| secondary / muted / accent | #F4F4F5 |
| muted-foreground | #52525B |
| primary | #1D4ED8 |
| primary-foreground | #FFFFFF |
| primary-hover | #1E40AF |
| link | #1D4ED8 |
| border | #E4E4E7 |
| input | #71717A |
| input-background | #FFFFFF |
| ring | #2563EB |
| sidebar | #F4F4F5 |
| sidebar-accent | #DBEAFE |
| sidebar-accent-foreground | #1E3A8A |
- Preferir classes semânticas como `bg-background`, `text-foreground`, `border-border`, `bg-primary` e `text-muted-foreground`.
- Em uma configuração Tailwind v4, mapear as variáveis para os namespaces `--color-*` do tema quando não estiverem mapeadas. Em configurações v3 que utilizam `hsl(var(--token))`, converter os valores para canais HSL ou ajustar o mapeamento para usar cores completas. Nunca combinar um hexadecimal com um wrapper HSL incompatível.
- Independentemente do cálculo de radius da versão instalada, garantir 12px efetivos para cards e 8px para botões/inputs mediante variantes ou tokens explícitos.
- Não introduzir valores hexadecimais locais em JSX/HTML. Exceções justificadas (ex.: estilo de um provedor de mapas) devem ficar centralizadas em configuração própria.

## 4. Tipografia

**Fonte:** Inter. Preferir hospedagem local dos arquivos aprovados, quando disponível, com fallback de sistema e carregamento não bloqueante.

| Uso | Tamanho / altura de linha | Peso | Tracking |
|---|---|---|---|
| Título de página (h1) | 28 / 36px | 600 | -0.02em |
| Título de seção (h2) | 20 / 28px | 600 | -0.02em |
| Título de painel (h3) | 16 / 24px | 600 | -0.02em |
| Corpo / navegação | 14 / 20px | 400–500 | normal |
| Título de registro em tabela | 14 / 20px | 500 | normal |
| Rótulos / ações | 13 / 18px | 500 | normal |
| Metadados / notas auxiliares | 12 / 16px | 400 | normal |
| Valor quantitativo em KPI (se existente) | 28 / 36px | 600 | -0.02em |

- Usar rem na implementação para respeitar zoom e tamanho de fonte do navegador (14px = 0,875rem em uma base de 16px).
- Não transformar todos os rótulos em caixa alta. Reservar o estilo para cabeçalhos curtos de tabela, se realmente necessário.
- Alinhar números tabulares usando `font-variant-numeric: tabular-nums` ou a utility equivalente.
- Não ocultar conteúdo crítico com truncamento. Se truncar metadados, oferecer forma acessível de ler o texto completo.

## 5. Espaçamento, bordas e elevação

- Escala-base: múltiplos de 4px — 4, 8, 12, 16, 20, 24, 32, 40, 48 e 64.
- Padding padrão de página: 24px em desktop, 16px em telas menores.
- Distância entre título e descrição: 4–8px.
- Distância entre cabeçalho e ferramentas: 24px.
- Distância entre seções significativas: 24–32px.
- Padding de card: 16–24px.
- Separação entre controles relacionados: 8–12px.
- Bordas: 1px solid, sem linhas redundantes.
- Raio de card/painel/modal: 12px; botão/input/select: 8px; badge: 6px.
- Usar sombra leve apenas quando contribuir para profundidade; reservar maior elevação para menus e modais.
- Preferir alinhamento a agrupamentos artificiais com bordas. Nunca criar um card dentro de outro por padrão.

## 6. Estrutura da aplicação

### 6.1. App shell e sidebar

- Sidebar desktop de 232px, recolhível a 64px quando a arquitetura permitir.
- Posicionar marca e nome do produto no topo. Não duplicar o nome do produto no cabeçalho de cada tela.
- Manter a navegação existente: Mapa, Terrenos, Quadras, Mercados e Agentes, respeitando a ordem e as permissões do produto.
- Ícones Lucide de 16–18px, alinhados; texto de 14px.
- Item ativo: fundo sidebar-accent, texto sidebar-accent-foreground e `aria-current="page"`.
- Itens inativos: fundo transparente, texto secundário; hover neutro.
- Não exibir menus que o usuário não tem permissão de acessar.
- Em telas estreitas, converter a navegação em painel lateral acessível (Sheet ou equivalente).

### 6.2. Layout de página

Estrutura recomendada:

```text
AppShell
├── AppSidebar
└── Main
    ├── PageHeader (título + descrição necessária + ação, se pertinente)
    ├── FilterToolbar (quando necessária)
    ├── Conteúdo principal (tabela, mapa, painel ou formulário)
    └── Paginação/feedback contextual (quando aplicável)
```

- Área principal fluida, sem largura máxima artificial que prejudique tabelas ou mapas.
- Para formulários e configurações, limitar a largura da coluna de leitura quando fizer sentido.
- A ação primária pode ficar no cabeçalho ou na barra de filtros, mas não deve ser duplicada.
- Não inventar KPIs, métricas, breadcrumbs ou seções só para preencher o layout.

## 7. Biblioteca de componentes — shadcn/ui

Utilizar shadcn/ui como referência de composição e comportamento. Se o frontend atual for compatível (React/Tailwind), utilizar seus componentes locais e ajustar o tema. Se não for compatível, reproduzir os padrões semânticos com componentes nativos ou equivalentes da stack atual. Não migrar framework sem decisão técnica explícita.

| Necessidade | Componente padrão | Regra |
|---|---|---|
| Ação | Button | Variantes default, secondary, outline, ghost, destructive, link |
| Dados tabulares | Table / Data Table | Cabeçalhos semânticos, filtragem e ordenação quando existentes |
| Formulários | Field/Label, Input, Textarea | Rótulo explícito, erros associados ao campo |
| Seleções | Select, Combobox, Checkbox, Radio Group | Usar Combobox para grandes listas pesquisáveis |
| Navegação | Sidebar, Tabs, Breadcrumb | Usar apenas quando a estrutura justificar |
| Superfícies | Card, Separator | Card apenas para um agrupamento útil |
| Status | Badge | Variantes semânticas consistentes |
| Ações contextuais | Dropdown Menu, Tooltip, Popover | Não esconder ações principais em menus |
| Sobreposições | Dialog, Sheet, Alert Dialog | Dialog para edição; Alert Dialog para confirmação destrutiva |
| Feedback | Sonner/Toast, Alert, Skeleton, Spinner | Feedback persistente para erros bloqueantes |
| Listagens extensas | Pagination | Preservar consulta, estado e filtros |

Manter as APIs e semântica das primitivas de acessibilidade existentes na implementação instalada. Evitar duplicar bibliotecas de componentes.

### 7.1. Botões

| Variante | Uso |
|---|---|
| Primary/default | Criar, salvar ou confirmar a principal ação |
| Secondary/outline | Ação alternativa, edição secundária, cancelar |
| Ghost | Barra de ferramentas, ações discretas |
| Destructive | Excluir ou encerrar operação irreversível |
| Link | Navegação para detalhes ou fonte externa |

- Altura padrão: 36px; compacta: 32px; confortável: 40px; alvos de toque: idealmente 44px.
- Padding horizontal de 12–16px. Ícone de 16px com gap de 8px.
- Botões de ícone devem ter nome acessível e tooltip complementar.
- Em loading, preservar dimensões e impedir cliques duplicados.
- Mostrar sucesso somente após confirmação da operação pelo sistema; mostrar falhas sem perder dados digitados.
- Usar ações destrutivas com confirmação quando houver impacto material.

### 7.2. Inputs, selects e formulários

- Altura de 36–40px, raio de 8px; uso de textarea para texto multilinha.
- Label acima do controle; placeholder não substitui label.
- Utilizar borda de controle perceptível e foco de alto contraste.
- Exibir erro junto ao campo, com texto claro e associação semântica.
- Preservar valores e foco após validações com erro.
- Estados obrigatórios, opcionais, somente leitura e desabilitados devem ser distinguíveis.
- Em dispositivos móveis, preferir fonte de 16px para campos editáveis.

### 7.3. Tabelas operacionais

- Cabeçalho discreto com largura adequada às colunas.
- Linhas separadas por bordas horizontais de 1px, sem grade vertical.
- Altura típica de 44–56px para registros simples. Aumentar conforme conteúdo multilinha e edição; nunca cortar texto ou controles.
- Padding horizontal de 12–16px; vertical de 10–12px.
- Identificador ou nome do registro em destaque; metadados em texto secundário abaixo.
- Valores numéricos alinhados à direita; unidades e casas decimais consistentes.
- Status em badges com texto. Quando o status for editável, preservar o fluxo existente.
- Hover de linha discreto; seleção distinta de hover e foco.
- Cabeçalho fixo e paginação apenas quando adequados à quantidade de registros.
- Se houver rolagem horizontal, restrita à tabela, com acesso por teclado e sinalização de continuidade.
- Usar Table para visualização simples; Data Table (com TanStack Table quando compatível) para ordenação, filtragem e paginação já necessárias.
- Não aplicar interação de linha inteira quando houver controles editáveis dentro dela sem garantir que os eventos sejam independentes.

### 7.4. Modais e painéis de detalhes

- Dialog: formulários curtos e confirmações; largura típica de 440–560px.
- Sheet: informações detalhadas ou edições extensas; largura desktop típica de 420–560px.
- Título claro, descrição apenas quando necessária e ações no rodapé.
- Gerenciar foco inicial, contenção de foco, Escape quando apropriado e retorno ao disparador.
- Proteger alterações não salvas antes de fechar, quando houver risco de perda.

### 7.5. Ícones e movimento

- Usar Lucide Icons como família padrão. 16px em ações/inputs, 18px em navegação, 20px em títulos de painel quando necessário.
- Usar um ícone por ação, sem misturar estilos de bibliotecas.
- Ícones decorativos têm `aria-hidden="true"`; ícones funcionais precisam de nome acessível.
- Transições de 150–200ms para mudança de cor, foco e abertura de menus, sem atraso na resposta.
- Respeitar `prefers-reduced-motion`. Não animar a atualização de dados de forma que dificulte leitura.

## 8. Padrões específicos do Fast Tennis OS

### 8.1. Terrenos

A tela de Terrenos é a referência prioritária do redesign.

Preservar:
- Busca por título, cidade, fonte e outros campos já suportados.
- Filtros por Estado, Status e Tipo.
- Ação “Adicionar terreno”.
- Colunas Terreno, Local, Área, Preço, Status, Notas e Visto.
- Links para os anúncios originais.
- Alteração de status e edição/salvamento de notas com o comportamento existente.
- Todas as regras de consulta, atualização, fonte e autoria de dados já implementadas.

Tratamento visual:
- Título “Terrenos”, sem repetir a marca acima do título.
- Barra de filtros compacta, com rótulos e todos os campos alinhados; em desktop, a ação primária fica à direita.
- Nome do terreno com peso médio; fonte e tipo em texto secundário; “Abrir anúncio” como link azul discreto.
- Cidade na primeira linha; endereço completo como metadado abaixo.
- Área: valor em acres com sq ft abaixo, sem suprimir nenhuma unidade existente.
- Preço: valor e periodicidade existentes, sem estimar valores ausentes.
- Status: badge semântico e controle de edição quando autorizado.
- Notas: campo multiline discreto e botão “Salvar notas” secundário; não esconder notas nem mudar o mecanismo de salvamento sem autorização.
- Visto: data e hora em texto secundário, mantendo o significado original do campo.

### 8.2. Mapa

- Dar prioridade à área geográfica útil, evitando sobrepor painéis excessivos.
- Utilizar basemap escuro quando o provedor oferecer tema apropriado e a legibilidade for preservada.
- Manter controles nativos/acessíveis e legenda para marcadores quando houver significado por categoria ou status.
- Distinguir seleção, agrupamentos e localização sem depender apenas da cor.
- Preservar filtros, zoom, camadas, fontes, coordenadas, atribuições legais e interações já disponíveis.
- Disponibilizar alternativa de acesso aos registros fora do mapa, se já existente; se ausente, registrar como melhoria de acessibilidade, sem criar funcionalidade fictícia.

### 8.3. Quadras

- Aplicar os padrões de listagem, filtros e detalhe já presentes na tela.
- Privilegiar nome, localização e atributos comparáveis que tenham dados reais disponíveis.
- Não inserir quantidade, capacidade, preço ou cobertura sem fonte existente.

### 8.4. Mercados

- Apresentar os indicadores que já existem com unidade, período e fonte quando disponíveis.
- Usar tabelas para comparações precisas e gráficos somente quando explicarem melhor a distribuição, tendência ou comparação.
- Não criar KPIs decorativos, mercados artificiais ou estimativas não identificadas.

### 8.5. Agentes

- Dar destaque ao nome do agente, status e demais campos reais da operação.
- Onde houver histórico, distinguir execução em andamento, sucesso e falha com texto semântico.
- Não simular execução, logs, métricas de qualidade ou resultados inexistentes.
- Preservar permissões e salvaguardas de acionamento dos agentes.

## 9. Dados e microcopy

- Idioma padrão da interface: português do Brasil, conforme interface atual. Preservar nomes comerciais, endereços e termos de domínio em inglês onde fizer sentido.
- Formatar moedas como USD, mantendo o código/indicador quando houver possibilidade de ambiguidade. Usar localidade definida para a UI e preservar a moeda de origem.
- Usar acres e sq ft nas telas de terrenos; manter precisão dos dados e não recalcular valores sem regra de conversão definida.
- Manter data/hora com a localidade e fuso aplicáveis; não mudar interpretação de timestamps. Se houver múltiplos fusos, informar qual é exibido.
- Informações ausentes: usar “—” com contexto acessível de “Não informado”; nunca confundir ausência com zero.
- Usar verbos objetivos: “Adicionar terreno”, “Salvar notas”, “Limpar filtros”.
- Erro: explicar o que não foi possível e como tentar novamente. Não expor credenciais, stack traces ou dados sensíveis.

## 10. Visualização de dados

- Usar as cores chart-1 a chart-5 para séries distintas, não como cores de decoração.
- Uma única série: azul. Em comparativos de séries, preservar o mapeamento de cores entre telas.
- Verde e vermelho semânticos são exclusivos para significados de sucesso/erro quando usados nesse contexto.
- Identificar valores, unidades, períodos, origem e legenda necessária.
- Utilizar gridlines sutis; não usar efeitos 3D ou gradientes pesados.
- Oferecer leitura equivalente dos dados quando a visualização não for acessível por si só.

## 11. Responsividade

| Largura de viewport | Comportamento |
|---|---|
| Menor que 768px | Sidebar off-canvas; filtros empilhados ou em duas colunas; tabela rolável localmente |
| 768–1023px | Sidebar compacta ou recolhida; filtros quebram em linhas; conteúdo fluido |
| 1024–1439px | Sidebar completa ou recolhida conforme preferência; filtros em linha quando houver espaço |
| 1440px ou mais | Aproveitar a largura para comparação de dados; evitar expansão exagerada de formulários |

- São pontos de referência: usar breakpoints existentes quando proporcionarem comportamento equivalente.
- Testar a partir de 320 CSS px, preservando zoom e reflow.
- Não reduzir tipografia até ficar ilegível para caber em largura menor.
- Não ocultar informação ou funcionalidade essencial em mobile. Tabelas e mapas que exigem duas dimensões podem ter região rolável local.
- Controlar overflow, títulos longos, URLs, endereços extensos e textos de notas.

## 12. Acessibilidade — meta WCAG 2.2 AA

### Contraste

- Texto comum: pelo menos 4,5:1; texto grande segundo o critério WCAG: 3:1.
- Indicadores visuais necessários para identificar controles, foco e objetos gráficos: mínimo de 3:1 contra cores adjacentes, conforme o critério aplicável.
- A borda decorativa #27272A não foi projetada para identificar sozinha um campo interativo; usar o token input para isso quando necessário.

Verificações calculadas para pares opacos:

| Texto ou indicador | Superfície | Contraste aproximado |
|---|---|---:|
| #FAFAFA | #09090B | 19,06:1 |
| #A1A1AA | #18181B | 6,91:1 |
| #09090B | #3B82F6 | 5,41:1 |
| #FAFAFA | #3B82F6 | 3,52:1 — insuficiente para texto comum |
| #60A5FA | #18181B | 6,97:1 |
| #71717A | #18181B | 3,67:1 |
| #93C5FD | #18181B | 9,82:1 |

Os valores são verificações dos tokens, não uma certificação da interface. Validar também hover, seleção, transparências, controles desabilitados quando aplicável e estados de erro no navegador.

### Interação e semântica

- Utilizar HTML semântico, landmarks, títulos em ordem e links/botões nativos.
- Garantir navegação por Tab, Shift+Tab, Enter, Space e teclas apropriadas para widgets.
- Indicador de foco sempre visível, preferencialmente anel de 2px com offset de 2px, sem clipping ou ocultação.
- Aplicar `aria-current` na navegação, `aria-expanded` em controles expansíveis, `aria-sort` em cabeçalhos ordenáveis e `aria-invalid`/descrições de erro quando pertinentes.
- Associar labels e mensagens de ajuda aos respectivos campos; usar `aria-live="polite"` para atualizações relevantes e `role="alert"` para erros bloqueantes.
- Não duplicar ARIA quando a semântica nativa já resolver.
- Garantir alvos interativos de pelo menos 24 × 24 CSS px ou as condições de espaçamento/exceções previstas no critério 2.5.8; preferir 44 × 44px para toque.
- Não depender de hover, gesto complexo ou cor para revelar funções essenciais.
- Verificar contraste, zoom, reflow, navegação por teclado e leitor de tela com testes automatizados e manuais.

## 13. Arquitetura de implementação

Estrutura indicativa (adaptar ao repositório, não reorganizar por obrigação):

```text
DESIGN_SYSTEM.md
src/
  components/
    ui/                 # primitivas shadcn/ui ou equivalentes
    layout/             # AppShell, AppSidebar, PageHeader
    shared/             # FilterToolbar, StatusBadge, DataTable, EmptyState
  features/
    terrenos/
    mapa/
    quadras/
    mercados/
    agentes/
  styles/
    globals.css         # tokens e mapeamento do tema
```

- Primitivas: Componentes genéricos, sem regras de negócio.
- Componentes compartilhados: Padrões do Fast Tennis OS, reutilizáveis em diferentes módulos.
- Features: Componentes de domínio e lógica de negócio.
- Evitar criar abstrações para elementos usados uma única vez sem benefício claro.
- Em shadcn/ui, preferir variantes centralizadas nos componentes locais; não alterar estilos repetidamente em páginas.
- Verificar dependências, versão de Tailwind, configuração de tema, componentes instalados, roteamento e padrões de código antes de implementar.
- Adicionar dependências somente quando necessárias e compatíveis; não duplicar bibliotecas.

## 14. Processo de redesign

1. **Inventariar** páginas, componentes, estados, rotas, ações, fontes de dados, permissões e pontos de integração existentes.
2. **Estabelecer** capturas de referência e testes de regressão dos fluxos críticos.
3. **Configurar** tipografia, tema, tokens e componentes compartilhados.
4. **Refatorar Terrenos primeiro**, usando a tela como referência de qualidade para o produto.
5. **Validar** a tela em desktop e mobile, incluindo busca, filtros, edição de status, notas, criação e acesso aos anúncios, conforme capacidades existentes.
6. Aplicar padrões aprovados a Mapa, Quadras, Mercados, Agentes e demais telas.
7. Revisar estados de loading, empty, erro, sucesso, permissões e dados ausentes.
8. Executar lint, build, testes e regressão visual/funcional.
9. Documentar decisões e exceções relevantes. Atualizar este arquivo quando o padrão mudar.
10. Nunca promover uma simulação visual à produção como se fosse uma funcionalidade integrada.

## 15. Critérios de aceitação (Definition of Done)

Uma interface só pode ser considerada concluída quando:

- [ ] Usa os tokens semânticos e a fonte Inter, com fallback definido.
- [ ] Respeita raios, espaçamentos e hierarquia previstos.
- [ ] Reutiliza componentes compartilhados e possui identidade visual própria.
- [ ] Mantém informações e ações originais sem alterações de regras de negócio.
- [ ] Não contém métricas fictícias, dados inventados ou chamadas de integração simuladas.
- [ ] Possui estados normal, hover, focus, disabled, loading e erro quando relevantes.
- [ ] Fornece feedback real após operações assíncronas.
- [ ] Tem contraste AA verificado e navegação de teclado funcional.
- [ ] Mantém labels, nomes acessíveis e semântica correta.
- [ ] Não apresenta clipping, sobreposição ou overflow global nos tamanhos testados.
- [ ] Testada em 320, 375, 768, 1024, 1440 e 1920px, incluindo zoom.
- [ ] Mantém strings longas, datas, valores e unidades legíveis.
- [ ] Passa nos testes de regressão pertinentes, lint e build do projeto.
- [ ] Qualquer exceção ou limitação foi registrada, sem alegação de validação não executada.

## 16. Instrução permanente para agentes de IA

> Ao criar ou modificar qualquer interface do Fast Tennis OS, leia este documento integralmente antes de escrever código. Considere-o a fonte normativa de design do produto. Inspecione primeiro a stack, os componentes e as regras existentes. Reutilize tokens e componentes; não crie um design paralelo. Preserve rotas, dados, permissões, APIs e regras de negócio. Execute alterações de forma incremental, teste os fluxos impactados e informe com precisão quais verificações foram efetivamente executadas. Caso o pedido conflite com o design system ou exija mudança arquitetural, sinalize o conflito e proponha a solução antes de alterar o padrão global.

## 17. Referências

- Linear — inspiração conceitual em produtividade, densidade e minimalismo: https://linear.app/
- shadcn/ui — theming e tokens: https://ui.shadcn.com/docs/theming
- shadcn/ui — configuração: https://ui.shadcn.com/docs/components-json
- shadcn/ui — Data Table: https://ui.shadcn.com/docs/components/data-table
- shadcn/ui — Sidebar: https://ui.shadcn.com/docs/components/sidebar
- Lucide Icons: https://lucide.dev/
- W3C — WCAG 2.2: https://www.w3.org/TR/WCAG22/
- W3C — guia de referência WCAG: https://www.w3.org/WAI/WCAG22/quickref/

---

**Nota de escopo:** esta especificação foi elaborada a partir da interface de Terrenos apresentada e do direcionamento visual definido para o Fast Tennis OS. A stack e o código-fonte não foram inspecionados. Os padrões dos demais módulos, a estrutura de pastas e os breakpoints são recomendações de implementação, a confirmar no repositório. A conformidade WCAG deve ser validada após a implementação.

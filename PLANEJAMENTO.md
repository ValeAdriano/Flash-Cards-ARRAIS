# Planejamento – Arrais Flashcards

App de flashcards de múltipla escolha para a prova de Arrais-Amador, feito só com React (sem backend). Funciona no celular como um app (PWA), guarda o progresso no `localStorage` e é publicado na Vercel.

## 1. Objetivos

| # | Requisito | Como o app atende |
| --- | --- | --- |
| 1 | 100% React, sem backend | Vite + React + TypeScript. Tudo roda no navegador. |
| 2 | Perguntas e alternativas em JSON no código | Arquivos em `src/data/questoes/*.json`, carregados automaticamente. |
| 3 | Embaralhar alternativas e perguntas | Alternativas sorteadas a cada exibição; cards novos e sessões de treino em ordem aleatória. |
| 4 | Escolher quantas perguntas responder, distribuídas por assunto | Tela **Treino**: quantidade, temas e forma de distribuir (proporcional, igual ou focada nos erros). |
| 5 | Adicionar mais perguntas depois | Basta criar ou editar um `.json` na pasta; o progresso das antigas é mantido pelo `id`. |
| 6 | Mobile first | Layout de coluna única, botões grandes, barra de abas inferior, modo escuro, instalável na tela inicial. |
| 7 | Mesmas funcionalidades do Anki | Repetição espaçada (SM-2 do Anki), etapas de aprendizado, limites diários, botões Errei/Difícil/Bom/Fácil com o próximo intervalo, desfazer, suspender, marcar, navegador de cards, baralho filtrado, estatísticas, backup. |
| 8 | Salvar no `localStorage` | Progresso, configurações, histórico e sessão em andamento, com backup em arquivo. |
| 9 | Publicar na Vercel | Projeto Vite padrão: a Vercel detecta sozinha (`npm run build` → `dist`). |

## 2. Arquitetura

```
src/
  data/
    temas.ts               # lista de assuntos (nome, cor, ordem)
    questoes/*.json        # banco de questões (um arquivo por tema)
    carregar.ts            # junta todos os JSON e valida
  lib/
    srs.ts                 # agendador de repetição espaçada (estilo Anki)
    fila.ts                # monta a fila de estudo do dia
    distribuicao.ts        # divide N questões entre os temas
    embaralhar.ts          # embaralhamento (Fisher–Yates com crypto)
    datas.ts               # "dia de estudo" com virada às 4h, formatação
    armazenamento.ts       # localStorage, versão, migração, backup
  state/loja.tsx           # estado global (useReducer + Context) e persistência
  components/              # Card de questão, barra de botões, chips, abas…
  pages/                   # Início, Estudar, Treino, Prova, Questões, Estatísticas, Config
  App.tsx                  # roteamento por hash (#/estudar…), sem biblioteca
```

Escolhas:

- **Sem biblioteca de rotas:** roteamento por `#hash`, que faz o botão "voltar" do celular funcionar e não precisa de configuração na Vercel.
- **Sem biblioteca de estado:** `useReducer` + Context, com o estado inteiro salvo no `localStorage` em uma chave versionada.
- **Sem biblioteca de UI:** CSS próprio com variáveis (tema claro/escuro), menor e mais rápido no celular.
- **Sem dependências em produção além do React.**

## 3. Modelo de dados

### Questão (no JSON)

```json
{
  "id": "rip-014",
  "tema": "ripeam",
  "pergunta": "1 apito curto significa:",
  "correta": "Estou guinando para boreste",
  "erradas": ["Estou guinando para bombordo", "Estou dando máquinas atrás", "Não entendi suas intenções", "Embarcação parada em visibilidade restrita"],
  "explicacao": "Obrigatória. Aparece depois de responder, no acerto e no erro.",
  "porqueErradas": { "0": "Opcional: explicação para quem marcou a 1ª errada." },
  "fonte": "Opcional. De onde veio a questão.",
  "tags": ["sinais_sonoros"]
}
```

- `id` é único e **nunca deve mudar**: é ele que liga a questão ao progresso salvo.
- A resposta certa fica separada das erradas, então não há índice para errar. O app embaralha as alternativas na hora de mostrar.
- De 1 a 5 alternativas erradas por questão.
- **Explicação obrigatória**: ao acertar, o app mostra "Você acertou" e o porquê; ao errar, mostra o que você marcou, a resposta certa e o porquê.
- **Mais de uma forma da resposta certa** (para não decorar a ordem das palavras). Cada alternativa pode ser:
  - texto fixo: `"Madre, cana e porta"`;
  - lista de formas, sorteada a cada vez: `["Madre, cana e porta", "Cana, porta e madre"]`;
  - itens que o app embaralha e junta: `{ "itens": ["madre", "cana", "porta"] }` → "Porta, madre e cana" (ou com `"juntar": "ou"`).

### Progresso de cada card (no `localStorage`)

| Campo | Significado |
| --- | --- |
| `fase` | `novo`, `aprendendo`, `revisao` ou `reaprendendo` |
| `vence` | quando o card volta (data e hora) |
| `intervalo` | intervalo atual em dias |
| `facilidade` | multiplicador do Anki (começa em 250%) |
| `passo` | etapa de aprendizado atual |
| `lapsos` | quantas vezes esqueceu depois de aprender |
| `acertos` / `erros` | contadores de respostas |
| `suspenso`, `marcado` | ações do usuário |

Também são salvos: configurações, contadores do dia, registro de respostas (últimas 5.000), histórico de provas e a sessão em andamento (para continuar depois de fechar o app).

## 4. Funcionalidades

### 4.1 Estudar (repetição espaçada, igual ao Anki)

- Fila do dia com três contadores no topo: **novos** (azul), **aprendendo** (vermelho), **revisar** (verde).
- Fluxo: lê a pergunta → toca numa alternativa → vê certo/errado e a explicação (a tela rola até ela) → avalia.
  - Errou: o card volta em 1 minuto (**Errei**).
  - Acertou: **Difícil**, **Bom** ou **Fácil**, cada botão mostrando quando o card volta.
- Etapas de aprendizado (padrão 1 min e 10 min), intervalo de graduação (1 dia), intervalo fácil (4 dias), facilidade inicial de 250%, ajustes de facilidade e lapsos como no Anki.
- **Intervalos relativos à prova:** com a data da prova definida, nenhum card fica mais que metade dos dias restantes sem voltar (mínimo 1 dia). Prova em 3 dias → tudo volta no dia seguinte, inclusive o "Fácil"; em 10 dias → até 5 dias. Vale também para cards já agendados. Pode ser desligado.
- **Novos por dia recomendados:** `(novos que faltam + feitos hoje) ÷ dias até a véspera da prova`, arredondado para cima de 5 em 5. Vem ligado no automático; se o usuário digitar outro número, vale o dele (e a tela inicial mostra o recomendado ao lado). Sem data da prova, vale o número manual.
- Limites diários de novos e de revisões; o dia vira às 4h.
- Pode filtrar por temas.
- **Desfazer** a última resposta, **marcar** (estrela) e **suspender** o card.
- Atalhos no computador: `1–5` escolhem a alternativa; `1–4` ou `espaço` avaliam; `Ctrl+Z` desfaz.

### 4.2 Treino personalizado

- Escolhe **quantas questões** (10, 20, 40, 60, todas ou um número livre).
- Escolhe os **temas**.
- Escolhe **como distribuir**:
  - *Proporcional*: cada tema recebe uma parte do total proporcional ao seu número de questões (método do maior resto).
  - *Igual*: mesma quantidade por tema.
  - *Focar nos erros*: mais questões dos temas e cards em que você mais erra.
- Escolhe a **origem**: todas, só não vistas, só as que errei ou só as marcadas.
- Prévia de quantas questões sairão de cada tema antes de começar.
- Correção na hora; ao final, nota e acerto por tema. Opcionalmente atualiza a repetição espaçada (acerto = Bom, erro = Errei).

### 4.3 Prova real

- Igual à prova da Capitania: **40 questões, 2 horas, aprovação com nota 5,0** (configurável).
- Questões distribuídas proporcionalmente entre os temas e embaralhadas.
- Sem correção durante a prova; pode navegar entre questões e marcar dúvidas.
- No fim: nota de 0 a 10, aprovado/reprovado, acerto por tema e revisão de cada questão. Os erros vão para a fila de "Revisar erros".

### 4.4 Questões (navegador)

- Busca por texto, filtro por tema e por estado (novo, aprendendo, revisão, suspenso, marcado, com erros).
- Abre a questão com resposta, estatísticas e ações: marcar, suspender, reiniciar progresso, colocar para estudar agora.

### 4.5 Estatísticas

- Hoje: respondidas, acerto e tempo.
- Sequência de dias estudando.
- Cards por estado e acerto por tema (onde focar).
- Atividade dos últimos 14 dias e previsão de revisões dos próximos 7.
- Histórico das provas.

### 4.6 Configurações

- Limites diários, etapas, intervalos, intervalo máximo, ordem dos novos e mistura com revisões.
- Data da prova (contagem regressiva na tela inicial).
- Tema claro, escuro ou automático.
- Backup: exportar e importar o progresso em `.json`; reembaralhar novos; apagar progresso.

## 4.7 Algoritmo de aleatoriedade e distribuição

Só embaralhar não basta para estudar: forma blocos do mesmo tema e a resposta certa pode cair várias vezes na mesma letra (o cérebro passa a "chutar a letra"). O app usa três regras simples (`src/lib/aleatoriedade.ts`):

**1. Intercalar por tema (ordem das perguntas)**

```
separe as questões por tema e embaralhe cada grupo
enquanto houver questões:
    se um tema tem mais questões restantes que todos os outros juntos
        e não foi o anterior → escolha esse tema (regra de segurança)
    senão → sorteie um tema diferente do anterior,
            com chance proporcional às questões que ele ainda tem
    tire uma questão desse tema
```

Resultado: a proporção de cada tema é mantida e nunca saem duas do mesmo tema seguidas (quando isso é possível).

**2. Sacola de posições (ordem das alternativas)**

```
sacola = [A, B, C, D, E] embaralhada
para cada questão:
    se a sacola esvaziou → encha e embaralhe de novo
                          (sem começar pela mesma letra que acabou de sair)
    posição da certa = tire uma letra da sacola
    embaralhe as erradas e coloque-as nas outras posições
```

Resultado: a cada 5 questões a certa passa uma vez por cada letra, e nunca repete a letra em sequência.

**3. Fila de novos intercalada (estudo diário)**

A ordem dos cards novos é gerada com a regra 1, e na hora de escolher o próximo novo o estudo prefere um tema diferente do card anterior.

**Distribuição entre temas** (`src/lib/distribuicao.ts`): divide N questões pelos temas pelo método do maior resto (proporcional, igual ou com peso maior para a taxa de erro), sem passar do que cada tema tem; a sobra vai para os temas que ainda têm questões.

Verificado com o banco real: num treino de 40, zero temas repetidos em sequência e a certa exatamente 8 vezes em cada letra.

## 4.8 Modo reta final

Na véspera e no dia da prova (automático, ou forçado em Ajustes), o estudo deixa de seguir só o agendamento:
35% nunca vistas (cobertura), 40% erros recentes já vencidos (inclui "Chutei", que conta como erro); no restante, meio a meio
revisões vencidas e maior prioridade: `0,6 × (erros+1)/(vistas+2) + 0,4 × 1/(1+vistas) + 0,15 se errou nas últimas 24 h
+ 0,12 (20 s) / 0,20 (40 s) se o último acerto foi lento + sorteio(0–0,05)`.
Respondidas há menos de 10 min ficam de fora; evita repetir o tema; sem limite de novos (`src/lib/retaFinal.ts`).

## 5. Como adicionar perguntas

1. Abra (ou crie) um arquivo em `src/data/questoes/`, por exemplo `extras.json`, com uma lista de questões no formato da seção 3.
2. Use um `id` novo e único (ex.: `ext-001`).
3. O `tema` precisa existir em `src/data/temas.ts`. Para criar um tema novo, adicione-o lá.
4. Rode `npm run validar`: ele aponta id repetido, tema inexistente, resposta certa repetida nas erradas, texto vazio etc.
5. Faça commit: a Vercel publica sozinha. As questões novas entram como "novas" e o progresso das outras continua.

## 6. Qualidade

- Testes automáticos (Vitest) do agendador, da distribuição por tema, do embaralhamento e do banco de questões.
- TypeScript estrito.
- `localStorage` protegido: dados corrompidos não quebram o app, há versão do esquema para migrações e aviso se o armazenamento encher.
- Acessível: botões grandes, contraste, foco visível, leitura por leitor de tela.

## 7. Publicação na Vercel

1. Suba a pasta para um repositório no GitHub.
2. Na Vercel: *Add New → Project → Import* do repositório. O preset **Vite** é detectado (build `npm run build`, saída `dist`).
3. Deploy. A cada `git push` a Vercel publica de novo.
4. No celular, abra o site e use *Adicionar à tela inicial* para usar como app, inclusive sem internet.

## 8. Cronograma

| Etapa | Entrega | Status |
| --- | --- | --- |
| 1. Planejamento | Este documento | Feito |
| 2. Base | Vite + React + TS, tema visual, abas, roteamento | Feito |
| 3. Dados | 248 questões em JSON por tema, todas com explicação, + validação | Feito |
| 3b. Apostila | Banco completo da apostila: 231 questões (questionário + assuntos gerais), gabarito conferido | Feito |
| 3c. Bancos | Chave `BANCOS_ATIVOS` em `src/data/bancos.ts`: hoje só a apostila aparece; o banco do site fica oculto | Feito |
| 4. Motor | Agendador SRS, fila do dia, distribuição, embaralhamento + testes | Feito |
| 5. Telas | Início, Estudar, Treino, Prova, Questões, Estatísticas, Config | Feito |
| 6. PWA e deploy | Manifesto, ícones, offline, configuração da Vercel | Feito |
| 7. Próximos passos (opcional) | Mais questões, imagens nas questões (sinalização), áudio dos apitos, sincronizar entre aparelhos | Ideias |

## 9. Plano de estudo até a prova (quinta de manhã)

| Dia | No app |
| --- | --- |
| Segunda | **Estudar** com 90 novos/dia (Config). |
| Terça | **Estudar** (revisões + 90 novos). À noite, um **Treino** de 20 focado nos erros. |
| Quarta | **Estudar** (revisões + o restante). Depois uma **Prova real** completa. Revise os erros. |
| Quinta (manhã) | **Treino** só com "as que errei" e a revisão rápida. Nada de matéria nova. |

## Diagramas nas explicações (v1.6)

- Campo opcional `diagrama` (id ou lista) na questão; validado contra `src/data/diagramasIds.ts`.
- 19 diagramas SVG próprios em `src/components/diagramas/` (sinalização, manobra, RIPEAM, incêndio, primeiros socorros),
  sempre sobre fundo claro para ler bem nos dois temas.
- Aparecem abertos no feedback do Estudar/Treino; recolhidos ("Ver diagrama") na correção da prova e na lista de Questões.
- Tela `#/resumos` com a galeria e quantas questões usam cada diagrama. 96 questões da apostila mapeadas.

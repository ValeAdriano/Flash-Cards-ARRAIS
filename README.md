# ⚓ Arrais Flashcards

Flashcards de múltipla escolha com repetição espaçada (estilo Anki) para a prova de **Arrais-Amador**.
Feito só com React, sem backend: o progresso fica salvo no próprio aparelho (`localStorage`).

- Dois bancos de questões, todas com explicação: **Apostila Arrais Amador e Motonauta** (231, em uso) e **site suportelan.com.br** (248, oculto por enquanto)
- **Estudar**: repetição espaçada como no Anki (Errei · Difícil · Bom · Fácil, etapas, limites diários, desfazer)
- **Treino**: você escolhe quantas questões, quais temas e como distribuir entre eles
- **Prova real**: 40 questões, 2 horas, nota mínima 5,0 — igual à da Capitania
- Questões e alternativas embaralhadas, explicação ao acertar e ao errar
- Estatísticas, navegador de questões, backup, modo escuro, funciona offline e instala no celular

O planejamento completo está em [`PLANEJAMENTO.md`](PLANEJAMENTO.md).

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes automáticos
npm run validar    # confere só o banco de questões
npm run build      # gera a versão de produção em dist/
```

Precisa do Node.js 20 ou mais novo.

## Publicar na Vercel

1. Crie um repositório no GitHub e envie esta pasta (`git init`, `git add .`, `git commit`, `git push`).
2. Em [vercel.com](https://vercel.com): **Add New → Project → Import** o repositório.
3. A Vercel detecta **Vite** sozinha (build `npm run build`, saída `dist`). Clique em **Deploy**.
4. A cada `git push`, o site é atualizado.

### Vercel Analytics

O app já usa o `@vercel/analytics` (componente `<Analytics />` em `src/App.tsx`, versão para React/Vite). Ative **Analytics** no painel do projeto na Vercel e publique: as visitas aparecem por tela (`/`, `/estudar`, `/treino`, `/prova`…). Bloqueadores de anúncio podem impedir a contagem.

No celular, abra o site e use **Adicionar à tela inicial** para usar como app (funciona sem internet).

## Bancos de questões (mostrar / ocultar)

Em `src/data/bancos.ts`, a lista `BANCOS_ATIVOS` diz quais bancos aparecem no app:

```ts
export const BANCOS_ATIVOS: Banco[] = ['apostila']          // só a apostila (atual)
export const BANCOS_ATIVOS: Banco[] = ['apostila', 'site']  // tudo
```

Arquivos cujo nome começa com `apostila` são do banco da apostila; os demais, do site.
Bancos ocultos continuam no projeto e o progresso deles fica salvo: ao reativar, tudo volta como estava.

## Adicionar perguntas

As questões ficam em `src/data/questoes/`, um arquivo `.json` por tema. **Todos os `.json` dessa pasta são carregados automaticamente.** Para adicionar, edite um arquivo ou crie um novo (ex.: `extras.json`):

```json
[
  {
    "id": "ext-001",
    "tema": "ripeam",
    "pergunta": "Qual o significado de 3 apitos curtos?",
    "correta": "Estou dando máquinas atrás",
    "erradas": [
      "Estou guinando para boreste",
      "Estou guinando para bombordo",
      "Não entendi suas intenções",
      "Embarcação fundeada"
    ],
    "explicacao": "3 apitos curtos = máquinas atrás (dando ré).",
    "fonte": "Minha apostila, p. 12"
  }
]
```

| Campo | Obrigatório | O que é |
| --- | --- | --- |
| `id` | sim | Único e **nunca muda** (é ele que guarda o seu progresso). Ex.: `ext-001`. |
| `tema` | sim | Um dos ids de `src/data/temas.ts`: `legislacao`, `ripeam`, `sinalizacao`, `manobra`, `embarcacao`, `navegacao`, `incendio`, `primeiros_socorros`, `salvatagem`, `sobrevivencia`. |
| `pergunta` | sim | Enunciado. |
| `correta` | sim | A resposta certa (veja os formatos abaixo). |
| `erradas` | sim | De 1 a 5 alternativas erradas. |
| `explicacao` | sim | Aparece depois de responder, tanto no acerto quanto no erro. |
| `porqueErradas` | não | Explicação extra para quem marcou uma errada específica: `{ "0": "texto para a 1ª errada", "2": "texto para a 3ª" }`. |
| `fonte` | não | De onde veio a questão. |
| `tags` | não | Etiquetas livres, ex.: `["sinais_sonoros"]`. |

### Formatos de alternativa (vale para `correta` e para cada item de `erradas`)

```jsonc
// 1) Texto fixo
"correta": "Madre, cana e porta"

// 2) Várias formas da mesma resposta: o app sorteia uma a cada vez
"correta": ["Pela marca de tope, forma e cor", "Pela cor, forma e marca de tope"]

// 3) Lista de itens: o app embaralha a ordem e monta a frase ("Cana, porta e madre")
"correta": { "itens": ["madre", "cana", "porta"] }

// Com "ou" no lugar de "e": "Pilar, cônico, charuto ou cilíndrico"
"correta": { "itens": ["cilíndrico", "cônico", "pilar", "charuto"], "juntar": "ou" }
```

Dica: quando a certa for uma lista de itens, use o formato 3 também nas erradas
(ex.: `{ "itens": ["madre", "anete", "porta"] }`), para a ordem não denunciar a resposta.
Escreva os itens como aparecem no meio da frase (minúsculas, exceto nomes próprios): o app põe a primeira letra maiúscula.

### Depois de editar

1. Rode `npm run validar`. Ele aponta id repetido, tema inexistente, explicação faltando, alternativa errada igual à certa etc.
2. Faça commit e push. Questões novas aparecem como **novas** no estudo; o progresso das antigas é mantido.
3. Se uma questão tiver erro no JSON, o app a ignora e mostra o problema em **Ajustes → Banco de questões**.

Para criar um **tema novo**, adicione uma linha em `src/data/temas.ts` (id, nome e cor).

## Diagramas nas explicações

Algumas questões mostram um desenho logo abaixo do "Por quê?" (bóias, cardinais, espias, fundeio, luzes, apitos,
regras de manobra, pontes, classes de incêndio, RCP…). Todos ficam também na tela **Resumos visuais** (atalho na Início).

Para pôr um diagrama numa questão, acrescente o campo opcional `diagrama` no JSON (um id ou uma lista de ids):

```json
{ "id": "ap-q004", "...": "...", "diagrama": "amarracao" }
{ "id": "ap-q079", "...": "...", "diagrama": ["cardinais", "sinais-isolados"] }
```

Ids disponíveis: `src/data/diagramasIds.ts`. Os desenhos (SVG, funcionam offline) ficam em
`src/components/diagramas/`. Um id que não existe aparece como erro na validação do banco.

## Como funciona o estudo (igual ao Anki)

- Card **novo** → etapas de aprendizado (1 min, 10 min) → **revisão** em 1 dia → intervalos crescentes (× facilidade de 250%).
- **Errei** numa revisão = lapso: facilidade cai 20% e o card volta a ser reaprendido.
- Cada botão mostra quando o card volta. O dia vira às 4h.
- **Ajustado à data da prova:** nenhum card fica mais que metade dos dias até a prova sem voltar (mínimo 1 dia). Com a prova em 3 dias, "Fácil" e "Bom" trazem o card de volta amanhã; com 10 dias, no máximo 5. Cards já agendados para longe também são puxados para dentro do limite. Liga/desliga em Ajustes → Prova.
- **Novos por dia recomendados automaticamente:** com a data da prova definida, o app calcula quantos novos por dia são precisos para ver todo o banco até a véspera (ex.: 372 questões, prova em 3 dias → 125/dia) e usa esse valor. É só uma recomendação: digite outro número em Ajustes e passa a valer o seu; o botão "Usar a recomendação" volta ao automático.
- Limite de revisões por dia.
- Errou a alternativa? Só aparece "Continuar" (conta como Errei). Acertou no chute? Toque em "Errei" para rever logo.

## Modo reta final (véspera e dia da prova)

Liga sozinho na véspera e no dia da prova (ou force em Ajustes → Prova). O estudo passa a misturar:

1. **35%**: uma questão **nunca vista** (enquanto houver), para cobrir o banco todo antes da prova;
2. **40%**: um **erro recente** que já venceu (volta em minutos) — inclui o que você marcou como **"Chutei"**;
3. o resto: **metade revisões vencidas** e **metade a questão de maior prioridade**:

```
vistas     = acertos + erros
taxaErro   = (erros + 1) / (vistas + 2)
poucoVista = 1 / (1 + vistas)
prioridade = 0,6 × taxaErro + 0,4 × poucoVista
             (+0,15 se errou nas últimas 24 h, +0,12/+0,20 se acertou mas levou mais de 20 s/40 s, + pequeno sorteio)
```

Quem você mais erra, menos viu ou acertou com dúvida vem antes. Ao acertar, o botão **"Chutei"** conta a resposta como erro e traz a questão de volta em 1 min; o que acabou de responder (10 min) fica de fora e o tema não se repete em seguida. Não há limite de novos neste modo. Código em `src/lib/retaFinal.ts`.

## Aleatoriedade

- **Perguntas:** intercaladas por tema (nunca duas do mesmo tema seguidas, mantendo a proporção).
- **Alternativas:** "sacola de posições": a cada 5 questões, a resposta certa passa uma vez por A, B, C, D e E, sem repetir a mesma letra seguida.
- **Novos no estudo:** fila intercalada por tema.

Detalhes e pseudocódigo em [`PLANEJAMENTO.md`](PLANEJAMENTO.md#47-algoritmo-de-aleatoriedade-e-distribuição).

## Onde fica cada coisa

```
src/data/questoes/*.json   banco de questões
src/data/temas.ts          lista de temas
src/lib/srs.ts             agendador de repetição espaçada
src/lib/fila.ts            fila de estudo do dia
src/lib/distribuicao.ts    divisão das questões por tema (treino e prova)
src/lib/embaralhar.ts      embaralhamento de questões e alternativas
src/lib/aleatoriedade.ts   intercalar por tema e sacola de posições
src/lib/armazenamento.ts   localStorage e backup
src/state/loja.tsx         estado global
src/pages/                 telas
```

## Seus dados

Tudo fica no navegador do aparelho. Limpar os dados do navegador apaga o progresso: use **Ajustes → Exportar backup** de vez em quando e **Importar backup** para levar a outro aparelho.

Conteúdo das questões baseado no material gratuito de [suportelan.com.br](https://suportelan.com.br/) e na Apostila Arrais Amador e Motonauta (arquivo `src/data/questoes/apostila.json`, ids `ap-…`). Na dúvida, confira na NORMAM-211/212 e na Capitania dos Portos.

<!--
Sync Impact Report
- Version change: 1.0.0 -> 2.0.0
- Modified principles:
	- V. (proibicao de testes) -> V. Testes Automatizados na Logica
		(proibicao de testes substituida por obrigatoriedade de testes Vitest na logica de lib/)
- Added sections:
	- Nenhuma
- Modified sections:
	- Fluxo de Entrega e Revisao (especificacao inclui casos de teste de logica; implementacao inclui testes; `npm test` na etapa 3)
	- Governance (revisao de conformidade verifica cobertura de testes da logica)
- Removed sections:
	- Nenhuma
- Templates requiring updates:
	- ✅ .specify/templates/plan-template.md
	- ✅ .specify/templates/tasks-template.md
	- ✅ .specify/templates/spec-template.md (sem mencao a validacao exclusivamente manual; nenhuma mudanca necessaria)
	- ✅ docs/ambience/current-stack-inventory.md
	- ⚠ pending: .specify/templates/commands/*.md (diretorio nao encontrado no repositorio)
- Deferred follow-ups:
	- Revisar .github/agents/copilot-instructions.md (secao de comandos/estrutura) quando necessario
	- Reavaliar E2E se a UI crescer em criticidade
-->

# Wise Cash App Constitution

## Core Principles

### I. Clareza Sobre Esperteza
Todo codigo MUST priorizar legibilidade e manutencao sobre truques tecnicos. Nomes
de classes, funcoes e variaveis MUST descrever intencao de negocio; funcoes MUST
ter responsabilidade unica; duplicacao acidental MUST ser removida quando detectada.
Racional: projeto pessoal tem poucos mantenedores e alta rotatividade de contexto,
entao clareza reduz custo de retorno ao codigo.

### II. Simplicidade Intencional
Cada incremento MUST comecar pela menor solucao que entregue valor real. Abstracoes
genericas, camadas extras e padroes arquiteturais sofisticados MUST NOT ser
introduzidos sem necessidade concreta documentada no plano. Racional: evitar
overengineering preserva velocidade e reduz divida cognitiva.

### III. Projeto Pessoal Orientado a Valor
Decisoes tecnicas MUST refletir uso pessoal: produtividade, confiabilidade percebida
no uso diario e baixo atrito operacional. Requisitos que nao tragam beneficio direto
ao uso pessoal SHOULD ser descartados ou adiados. Racional: o projeto existe para
resolver necessidades reais do mantenedor, nao para atender burocracia externa.

### IV. Modernidade Pratica
Tecnologias e interfaces MUST seguir praticas modernas estaveis (ferramentas ativas,
APIs suportadas e UX atual), mantendo compatibilidade com o escopo do projeto.
Dependencias sem manutencao recente ou com risco claro de abandono MUST NOT ser
adotadas. Racional: modernidade sem estabilidade gera retrabalho e fragilidade.

### V. Testes Automatizados na Logica
Toda logica em `lib/` (servicos, formatacao, validacao e repositorios) MUST ter
testes unitarios Vitest para qualquer comportamento novo ou alterado, em especial
datas civis, dinheiro, recorrencia, CSV e validacao. Repositorios Dexie MUST ser
testados com `fake-indexeddb`. UI e fluxos visuais MUST manter validacao manual
orientada a cenarios, registrada em `manual-validation/`. Testes E2E estao fora de
escopo por ora e SHOULD NOT ser adicionados sem justificativa no plano. `npm test`
MUST passar antes de concluir uma entrega. Testes SHOULD ser pequenos, legiveis e
documentar o comportamento esperado (alinhado aos principios I e II).
Racional: regressoes em datas, recorrencia e CSV foram caras; testes de logica sao
baratos de manter, enquanto automacao de UI nao e.

## Limites Tecnicos e de Escopo

- O escopo MUST permanecer enxuto: cada feature deve resolver um problema objetivo.
- Refatoracoes amplas MUST ser divididas em etapas pequenas e reversiveis.
- Documentacao de uso e operacao MUST ser mantida junto de cada feature entregue.
- Toda mudanca MUST preservar funcionamento local simples, com setup minimo.

## Fluxo de Entrega e Revisao

1. Especificar objetivo, cenarios de validacao manual da UI e casos de teste da
	logica antes da implementacao.
2. Implementar em incrementos pequenos, com foco em leitura e simplicidade,
	incluindo os testes Vitest da logica `lib/` alterada.
3. Executar `npm test` e a validacao manual dos cenarios criticos de UI, registrando
	evidencias curtas.
4. Revisar aderencia aos principios desta constituicao antes de concluir a entrega.

## Governance

- Esta constituicao prevalece sobre praticas locais conflitantes.
- Emendas MUST incluir: motivacao, impacto esperado e atualizacao dos templates
	afetados.
- Politica de versao da constituicao segue SemVer:
	- MAJOR: remocao ou redefinicao incompativel de principios/governanca.
	- MINOR: adicao de principio ou expansao material de regras.
	- PATCH: clarificacoes editoriais sem mudanca de comportamento.
- Revisao de conformidade MUST ocorrer em cada plano e tarefas gerados, verificando
	explicitamente: clean code, simplicidade, alinhamento a uso pessoal, modernidade
	pratica e cobertura de testes automatizados da logica.

**Version**: 2.0.0 | **Ratified**: 2026-03-21 | **Last Amended**: 2026-12-17

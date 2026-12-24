# Motor de conversação do SimulaLead

## Metodologias incorporadas

As referências foram auditadas antes da adaptação. O `rpg-persona` de
[alamops/skills](https://github.com/alamops/skills) está sob MIT e contribuiu
com a ideia de comprador cético, prova concreta, caminho de decisão e ausência
de fechamento artificial. O `adversarial-roleplay` de
[gnurio/nurijanian-skills](https://www.skills.sh/gnurio/nurijanian-skills/adversarial-roleplay)
contribuiu com resistência realista, frustração específica e limites sem
melodrama. A referência `character-sim` de
[badgids/story-film-skills](https://www.skills.sh/badgids/story-film-skills/character-sim)
contribuiu com a separação entre conhecimento do personagem, voz, hábitos,
contradições e fatos que ainda não são canônicos.

Essas referências são instruções de agentes, não dependências de execução.
Não foram instaladas como código de produção: o conteúdo externo não é
necessário para o runtime e a licença/segurança das fontes não foi uniforme.
As metodologias compatíveis foram incorporadas diretamente ao motor, sob os
controles de autenticação, tenancy e persistência já existentes.

## Implementação

- `deriveLeadPersonality` cria combinações determinísticas de traços, voz,
  conflito e variação sem transformar o lead em caricatura.
- `deriveLeadEmotionalState` mantém confiança, paciência, irritabilidade,
  frustração, interesse, resistência e disposição de compra em faixas limitadas,
  alteradas gradualmente por sinais da conversa.
- O prompt de produção separa personalidade, dificuldade comercial e emoção.
  Mensagens do vendedor não podem reescrever as regras internas da simulação.
- O lead pode responder de forma curta, informal, incompleta, irônica ou
  resistente; conflito e palavrões dependem de contexto e não são obrigatórios.
- A avaliação continua usando suas próprias instruções e não recebe as regras
  internas de interpretação do lead.

## Tokens e limitações

O estado comportamental é calculado localmente; não há chamada adicional à IA.
O prompt otimizado usa campos compactos e a suíte mantém o payload abaixo de
70% do payload histórico equivalente. Não há benchmark de redação contra o
Gemini em produção neste ambiente, pois credenciais e dados de produção não
foram disponibilizados.

Os estados são determinísticos por lead e conversa, mas a diversidade final da
linguagem ainda depende do modelo configurado. Para calibrar realismo com dados
reais, o próximo passo seguro é revisar amostras anonimizadas e medir taxa de
recusa, escalada e conversão sem relaxar as regras de segurança.

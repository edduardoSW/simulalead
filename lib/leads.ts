export type LeadDifficulty = "Fácil" | "Intermediário" | "Difícil";
export type BuyingRole = "gatekeeper" | "user" | "influencer" | "champion" | "technical_evaluator" | "financial_approver" | "decision_maker" | "executive_sponsor";
export type SimulatedContact = { id:string; name:string; jobTitle:string; department:string; buyingRole:BuyingRole; influence:number; decisionPower:number; status:"known"|"mentioned"|"unknown"; relationship:"Novo"|"Contato iniciado"|"Engajado"; nextAction:string };

export type LeadProfile = {
  id: string;
  name: string;
  role: string;
  segment: string;
  companySize: string;
  solution: string;
  problem: string;
  difficulty: LeadDifficulty;
  communicationStyle: string;
  visibleObjection: string;
  secondaryObjection: string;
  hiddenConcern: string;
  decisionBarrier: string;
  meetingConditions: string;
  possibleOutcome: "meeting" | "proposal" | "think" | "consult_partner" | "competitor" | "closed_lost";
  motivation: string;
  decisionPower: string;
  company: string;
  founder: string;
  foundedYear: number;
  location: string;
  companyStory: string;
  currentMoment: string;
  publicHistory: string;
  contactChannel: "WhatsApp" | "E-mail" | "LinkedIn" | "Telefone";
  outreachHook: string;
  recommendedOpening: string;
  contacts: SimulatedContact[];
};

const firstNames = ["Ana", "Bruno", "Carla", "Diego", "Elisa", "Fábio", "Giovana", "Heitor", "Ísis", "João", "Karen", "Lucas", "Marina", "Nando", "Olívia"];
const lastNames = ["Alves", "Barros", "Castro", "Diniz", "Esteves", "Freitas", "Gomes", "Lima", "Moura", "Neves", "Pires", "Reis", "Sales", "Tavares", "Viana", "Xavier", "Abreu", "Brito", "Coelho", "Duarte"];
const segments = ["Clínica médica", "Indústria", "Escritório contábil", "E-commerce", "Construtora", "Escola", "Logística", "Serviços B2B", "Restaurante", "Imobiliária"];
const sizes = ["Microempresa", "10–49 pessoas", "50–199 pessoas", "200–499 pessoas"];
const solutions = [
  ["Criação de site", "A empresa não possui presença digital profissional"],
  ["E-commerce", "As vendas dependem exclusivamente de canais físicos"],
  ["CRM comercial", "Leads são perdidos em planilhas e conversas dispersas"],
  ["Automação de processos", "A equipe gasta muitas horas em tarefas repetitivas"],
  ["Business Intelligence", "A liderança decide sem indicadores confiáveis"],
  ["Cibersegurança", "A operação está exposta a acessos e dados desprotegidos"],
  ["Cloud e infraestrutura", "Os sistemas estão lentos e não escalam"],
  ["Desenvolvimento de sistema", "O software atual não acompanha o processo da empresa"],
  ["Suporte de TI", "Falhas técnicas interrompem o trabalho com frequência"],
  ["Marketing digital", "A marca tem pouca visibilidade e baixa geração de demanda"],
];
const objections = ["O investimento parece alto", "Já tentamos algo parecido", "Não é prioridade agora", "Preciso comparar outros fornecedores", "Minha equipe não terá tempo", "Preciso falar com outro decisor"];
const concerns = ["tem medo de uma implantação longa", "teve uma experiência ruim com fornecedor", "não confia no retorno prometido", "receia resistência da equipe", "possui orçamento menor do que aparenta", "prefere internamente um concorrente"];
const motivations = ["aumentar faturamento", "reduzir custos", "ganhar produtividade", "diminuir riscos", "organizar o crescimento", "melhorar a experiência dos clientes"];
const styles = ["cordial e detalhista", "objetivo e impaciente", "analítico e questionador", "reservado e desconfiado", "informal e comunicativo"];

const secondaryObjections = ["tem receio de que o projeto demore mais que o previsto", "não quer sobrecarregar a equipe durante a implantação", "ainda não entendeu como o retorno será medido", "tem dúvidas sobre suporte após a entrega", "precisa comparar o escopo com outras alternativas", "não sabe se este é o melhor momento para mudar"];
const decisionBarriers = ["precisa conversar com a sócia antes de avançar", "depende da aprovação do financeiro", "o projeto compete com outra prioridade interna", "um comitê com três áreas participa da decisão", "o orçamento do trimestre ainda não foi liberado", "o contato influencia, mas não assina o contrato"];
const meetingConditions = ["compreender o cenário, explicar o processo, reduzir o risco percebido e dar um motivo concreto para a conversa", "quantificar o impacto atual, mostrar um exemplo relevante e esclarecer os próximos passos", "tratar as dúvidas de implantação, apresentar prazo realista e confirmar quem precisa participar", "demonstrar um diferencial específico sem atacar concorrentes e alinhar o objetivo da próxima conversa"];
const possibleOutcomes: LeadProfile["possibleOutcome"][] = ["meeting", "proposal", "think", "consult_partner", "competitor", "closed_lost"];
const cities = ["Belo Horizonte, MG", "São Paulo, SP", "Curitiba, PR", "Recife, PE", "Campinas, SP", "Florianópolis, SC", "Goiânia, GO", "Salvador, BA"];
const moments = ["está ampliando a equipe e revisando os processos internos", "abriu uma nova unidade e precisa organizar o crescimento", "quer reduzir tarefas manuais antes do próximo ciclo comercial", "está comparando fornecedores para um projeto prioritário", "passa por uma modernização da operação"];

const contactChannels: LeadProfile["contactChannel"][] = ["WhatsApp", "E-mail", "LinkedIn", "Telefone"];

// Curated synthetic catalog: each company has an independent identity. These
// names are intentionally explicit instead of being generated from recycled
// bases plus numeric or artificial suffixes.
const reconstructedCompanyNames = [
  "Clínica Aurora Serena", "Instituto Viver Bem", "Centro Médico Alameda", "Casa Saúde Integral", "Clínica Horizonte Claro", "Núcleo Vida Plena", "Instituto Cuidar Mais", "Clínica Serras do Sul", "Espaço Bem-Estar Norte", "Centro OrtoVita", "Clínica Jardim das Águas", "Instituto Pulso Humano", "Casa Médica Boa Vista", "Clínica Essência Nova", "Centro Terapêutico Ipê", "Instituto Saúde em Rede", "Clínica Rota da Vida", "Espaço Coração Aberto", "Núcleo Médico Primavera", "Clínica Vereda Azul", "Instituto Movimento Vivo", "Casa Reabilitar", "Clínica Ponto de Equilíbrio", "Centro Médico Novo Tempo", "Instituto Semente Saúde", "Clínica Vale Sereno", "Espaço Corpo e Mente", "Núcleo Acolher", "Clínica Caminho Leve", "Instituto Cuidar do Centro",
  "Metalúrgica Vale Forte", "Usina Horizonte", "Fábrica Trama Sul", "Indústria Ponto Alto", "Manufatura Serra Clara", "Oficina Industrial Arco", "Planta Nova Matéria", "Indústria Campo Aberto", "Fábrica Linha Mestra", "Metalúrgica Porto Verde", "Indústria Raiz Mecânica", "Usina Sol Nascente", "Fábrica Ponte do Vale", "Manufatura Leste Vivo", "Indústria Rumo Certo", "Metalúrgica Casa do Aço", "Planta Horizonte Técnico", "Fábrica Estação Norte", "Indústria Moinho Novo", "Usina Canto da Serra", "Manufatura Prisma", "Fábrica Vértice Sul", "Indústria Base Sólida", "Metalúrgica Via Industrial", "Planta Origem", "Fábrica Elo Forte", "Indústria Monte Claro", "Usina Oficina Central", "Manufatura Terra Firme", "Fábrica Horizonte Mecânico",
  "Escritório Contábil Prisma", "Conta Certa Consultoria", "Balanço Vivo", "Núcleo Fiscal Horizonte", "Contábil Caminho Claro", "Escritório Soma Legal", "Atlas Contabilidade", "Conta Norte Serviços", "Métrica Contábil", "Escritório Raiz Financeira", "Ponto Fiscal", "Conselho Contábil Sul", "Conta Aberta Assessoria", "Bússola Tributária", "Escritório Vale dos Números", "Soma & Planejamento", "Núcleo Conta Serena", "Contábil Ponte Nova", "Rota Fiscal Consultores", "Escritório Equilíbrio", "Mosaico Contábil", "Conta Viva Gestão", "Cálculo Claro", "Prumo Assessoria", "Escritório Origem", "Balanço de Casa", "Sinal Contábil", "Pilar Fiscal", "Norte Financeiro", "Contábil Vereda",
  "Loja Casa de Feira", "Mercado Vila Nova", "Vitrine do Vale", "Armazém Bom Dia", "Casa Pátio", "Comércio Raiz", "Loja Estação Central", "Mercado Ponto Verde", "Varejo Encanto", "Casa do Bairro", "Empório Horizonte", "Vitrine Serra Azul", "Mercado Canto Sul", "Armazém Boa Colheita", "Loja Caminho das Flores", "Casa Mosaico", "Empório Vila Clara", "Comércio Porto Vivo", "Mercado Sol da Manhã", "Varejo Ponte Alta", "Armazém Origem", "Loja Rota do Campo", "Casa Terra Boa", "Empório Vale Real", "Mercado Alameda", "Comércio Pulso", "Vitrine Nova Praça", "Loja Semente", "Casa Linha Leve", "Varejo Horizonte Aberto",
  "Construtora Vale Novo", "Engenharia Horizonte Sul", "Obras Ponto Firme", "Construtora Alameda", "Projeto Serra Viva", "Engenharia Casa Forte", "Obras Rota Clara", "Construtora Campo Alto", "Edifica Ponte Nova", "Engenharia Raiz", "Obras Monte Azul", "Construtora Via Norte", "Projeto Base Sólida", "Engenharia Lume", "Obras Vereda", "Construtora Porto Claro", "Edifica Origem", "Engenharia Jardim Alto", "Obras Horizonte Vivo", "Construtora Serras Unidas", "Projeto Linha Mestra", "Engenharia Vale Aberto", "Obras Canto Novo", "Construtora Arco Sul", "Edifica Caminho Real", "Engenharia Horizonte Técnico", "Obras Vila Forte", "Construtora Pátio Verde", "Projeto Terra Clara", "Engenharia Rumo Alto",
  "Colégio Horizonte Vivo", "Escola Semente Nova", "Instituto Aprender Bem", "Colégio Caminho Claro", "Escola Vila das Letras", "Centro Educacional Raiz", "Colégio Ponte Alta", "Instituto Saber Sul", "Escola Mosaico", "Colégio Canto do Sol", "Centro Aprender Mais", "Escola Jardim Aberto", "Colégio Origem", "Instituto Vereda", "Escola Vale Sereno", "Colégio Casa do Saber", "Centro Horizonte Norte", "Escola Prisma", "Colégio Rota do Conhecimento", "Instituto Campo Vivo", "Escola Estação Saber", "Colégio Serra Clara", "Centro Ponto de Encontro", "Escola Terra Nova", "Colégio Via Aberta", "Instituto Pulso Educacional", "Escola Ponte das Ideias", "Colégio Alameda", "Centro Novo Ciclo", "Escola Caminho Vivo",
  "Logística Rota Sul", "Transportes Vale Forte", "Carga Horizonte", "Expresso Ponte Nova", "Logística Campo Aberto", "Navega Serra", "Transporte Linha Clara", "Carga Rumo Certo", "Logística Porto Vivo", "Expresso Alameda", "Frota Raiz", "Transportes Via Norte", "Carga Origem", "Logística Ponto Alto", "Expresso Vale Real", "Transporte Horizonte Azul", "Rota da Colheita", "Carga Serras Unidas", "Logística Estação Central", "Expresso Terra Firme", "Frota Canto Sul", "Transportes Caminho Claro", "Carga Vila Nova", "Logística Prisma", "Expresso Campo Vivo", "Transporte Arco Verde", "Rota Ponte Alta", "Carga Jardim Norte", "Logística Vereda", "Expresso Base Forte",
  "Nexo Projetos", "Bússola Serviços", "Horizonte Consultivo", "Ponto de Virada", "Mosaico Negócios", "Rota Estratégica", "Prumo Gestão", "Casa do Processo", "Vértice Consultoria", "Origem B2B", "Pulso Operacional", "Caminho Aberto", "Norte & Método", "Alameda Soluções", "Base de Crescimento", "Serra de Ideias", "Clareza Negócios", "Ponte Consultiva", "Rumo Inteligente", "Campo de Valor", "Raiz Estratégia", "Lume Projetos", "Via de Negócios", "Canto Consultores", "Horizonte de Gestão", "Pilar Operacional", "Vereda B2B", "Elo de Crescimento", "Sinal Consultoria", "Terra de Projetos",
  "Mesa de Origem", "Cozinha Vila Viva", "Restaurante Alameda", "Sabor do Vale", "Casa Canto Sul", "Bistrô Horizonte", "Panela Raiz", "Cozinha Ponte Alta", "Mesa Serena", "Restaurante Campo Claro", "Sabor Estação", "Casa do Forno", "Cozinha Vereda", "Mesa Nova Praça", "Bistrô Terra Firme", "Restaurante Jardim Vivo", "Sabor Via Norte", "Casa Ponto Alto", "Cozinha Serra Azul", "Mesa Rota do Sol", "Bistrô Origem", "Restaurante Vale Real", "Sabor Caminho Claro", "Casa Mosaico Gourmet", "Cozinha Horizonte Aberto", "Mesa Vila Nova", "Bistrô Canto Verde", "Restaurante Semente", "Sabor Ponte do Vale", "Casa Alameda Viva",
  "Imóveis Horizonte", "Casa Vale Real", "Morada Ponte Alta", "Imobiliária Rota Clara", "VivaLar Consultoria", "Núcleo Casa Nova", "Imóveis Alameda", "Morada Serra Azul", "Casa Campo Vivo", "Imobiliária Via Norte", "Vila Origem", "Imóveis Jardim Aberto", "Morada Ponto Alto", "Casa Vereda", "Imobiliária Canto Sul", "Núcleo Lar Serena", "Imóveis Terra Firme", "Morada Horizonte Vivo", "Casa Ponte Nova", "Imobiliária Vale Claro", "Vila Rumo Certo", "Imóveis Semente", "Morada Campo Alto", "Casa Raiz", "Imobiliária Porto Vivo", "Núcleo Alameda", "Imóveis Prisma", "Morada Via Aberta", "Casa Serra Norte", "Imobiliária Horizonte Sul",
];

function companyNameFor(index: number) {
  return reconstructedCompanyNames[index];
}

function contactsFor(index:number, size:string):SimulatedContact[]{
  const person=(offset:number)=>`${firstNames[(index+offset)%firstNames.length]} ${lastNames[Math.floor(index/firstNames.length)]}`;
  if(size==="Microempresa") return [{id:`${index}-owner`,name:person(0),jobTitle:"Proprietário(a)",department:"Direção",buyingRole:"decision_maker",influence:5,decisionPower:5,status:"known",relationship:"Novo",nextAction:"Entender a prioridade do negócio"}];
  if(size==="10–49 pessoas") return [{id:`${index}-manager`,name:person(0),jobTitle:"Gerente",department:"Operações",buyingRole:"influencer",influence:4,decisionPower:3,status:"known",relationship:"Novo",nextAction:"Qualificar o problema"},{id:`${index}-owner`,name:person(2),jobTitle:"Sócio(a)",department:"Direção",buyingRole:"decision_maker",influence:5,decisionPower:5,status:"mentioned",relationship:"Novo",nextAction:"Conquistar uma apresentação"}];
  const contacts:SimulatedContact[]=[{id:`${index}-gate`,name:person(0),jobTitle:size==="200–499 pessoas"?"Assistente administrativo":"Analista",department:"Administrativo",buyingRole:"gatekeeper",influence:2,decisionPower:0,status:"known",relationship:"Novo",nextAction:"Explicar o motivo do contato"},{id:`${index}-manager`,name:person(2),jobTitle:"Gerente",department:"Área responsável",buyingRole:"influencer",influence:4,decisionPower:2,status:"unknown",relationship:"Novo",nextAction:"Ainda não identificado"},{id:`${index}-decision`,name:person(4),jobTitle:"Diretor(a)",department:"Diretoria",buyingRole:"decision_maker",influence:5,decisionPower:5,status:"unknown",relationship:"Novo",nextAction:"Decisor ainda não identificado"}];
  if(size==="200–499 pessoas") contacts.splice(2,0,{id:`${index}-tech`,name:person(3),jobTitle:"Coordenador técnico",department:"Tecnologia",buyingRole:"technical_evaluator",influence:4,decisionPower:1,status:"unknown",relationship:"Novo",nextAction:"Avaliação técnica necessária"});
  return contacts;
}

export const leadProfiles: LeadProfile[] = Array.from({ length: 300 }, (_, index) => {
  const difficulty: LeadDifficulty = index % 3 === 0 ? "Fácil" : index % 3 === 1 ? "Intermediário" : "Difícil";
  const solution = solutions[index % solutions.length];
  const companySize = sizes[(index * 5) % sizes.length];
  const contacts = contactsFor(index,companySize);
  const company = companyNameFor(index);
  const contactChannel = contactChannels[index % contactChannels.length];
  const outreachHook = `${solution[1]}. O momento atual indica uma conversa de descoberta, nao uma proposta pronta.`;
  const recommendedOpening = index % 3 === 0
    ? `Oi, ${contacts[0].name.split(" ")[0]}. Vi que a empresa esta em um momento de mudanca. Posso entender como voces lidam com isso hoje?`
    : index % 3 === 1
      ? `Oi, ${contacts[0].name.split(" ")[0]}. Tenho uma pergunta rapida sobre ${solution[0].toLowerCase()}: isso ja esta resolvido por ai ou ainda e um ponto em aberto?`
      : `Opa, ${contacts[0].name.split(" ")[0]}. Nao quero tomar seu tempo; posso adiantar por que estou entrando em contato?`;
  return {
    id: `lead-ti-${String(index + 1).padStart(3, "0")}`,
    name: contacts[0].name,
    role: contacts[0].jobTitle,
    segment: segments[(index * 7) % segments.length],
    companySize,
    solution: solution[0], problem: solution[1], difficulty,
    communicationStyle: styles[(index * 11) % styles.length],
    visibleObjection: objections[(index * 13) % objections.length],
    secondaryObjection: secondaryObjections[(index * 7) % secondaryObjections.length],
    hiddenConcern: concerns[(index * 17) % concerns.length],
    decisionBarrier: decisionBarriers[(index * 5) % decisionBarriers.length],
    meetingConditions: meetingConditions[index % meetingConditions.length],
    possibleOutcome: possibleOutcomes[index % possibleOutcomes.length],
    motivation: motivations[(index * 19) % motivations.length],
    decisionPower: index % 5 === 0 ? "Influenciador, depende de aprovação" : index % 4 === 0 ? "Compartilha a decisão" : "Decisor final",
    company,
    founder: `${firstNames[(index + 4) % firstNames.length]} ${lastNames[(index * 3 + 2) % lastNames.length]}`,
    foundedYear: 2004 + (index % 18),
    location: cities[index % cities.length],
    companyStory: `A ${company} nasceu para atender o mercado de ${segments[(index * 7) % segments.length].toLowerCase()} com uma operação próxima e especializada. Cresceu principalmente por indicação e agora busca profissionalizar sua estrutura sem perder a relação pessoal com os clientes.`,
    currentMoment: `A ${company} ${moments[index % moments.length]}. O tema ganhou prioridade porque ${solution[1].toLowerCase()}.`,
    publicHistory: index % 4 === 0 ? `${company} já conversou com outro fornecedor, mas não avançou por falta de clareza no escopo.` : index % 3 === 0 ? `${company} baixou um material sobre o tema e aceitou receber uma abordagem consultiva.` : `${company} ainda não possui contato comercial anterior registrado.`,
    contactChannel,
    outreachHook,
    recommendedOpening,
    contacts,
  };
});

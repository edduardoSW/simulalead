"use client";

import { useMemo, useState } from "react";
import type { LocalAccount, LocalData } from "../lib/local-domain";

const sizeLabel = (size: LocalAccount["size"]) => ({ micro: "Microempresa", small: "Pequena", medium: "Média", large: "Grande empresa" })[size];
const roleLabel = (role: string) => ({ gatekeeper: "Gatekeeper", user: "Usuário", influencer: "Influenciador", champion: "Apoiador interno", technical_evaluator: "Avaliador técnico", financial_approver: "Aprovador financeiro", decision_maker: "Decisor", executive_sponsor: "Patrocinador executivo" }[role] || role);

export function LocalLeads({ data, onStart }: { data: LocalData; onStart: (id: string) => Promise<void> }) {
  const [query, setQuery] = useState("");
  const [difficulty, setDifficulty] = useState("Todas");
  const [service, setService] = useState("Todos");
  const [segment, setSegment] = useState("Todos");
  const [personality, setPersonality] = useState("Todas");
  const [selected, setSelected] = useState<LocalAccount | null>(null);
  const segments = useMemo(() => [...new Set(data.accounts.map((account) => account.segment))].sort(), [data.accounts]);
  const personalities = useMemo(() => [...new Set(data.accounts.map((account) => account.communicationStyle).filter(Boolean))].sort() as string[], [data.accounts]);
  const rows = useMemo(() => data.accounts.map((account) => {
    const opportunity = data.opportunities.find((item) => item.accountId === account.id);
    const product = data.products.find((item) => item.id === opportunity?.primaryProductId);
    return { account, opportunity, product };
  }).filter(({ account, opportunity, product }) => (difficulty === "Todas" || account.difficulty === difficulty) && (service === "Todos" || product?.name === service) && (segment === "Todos" || account.segment === segment) && (personality === "Todas" || account.communicationStyle === personality) && `${account.name} ${account.segment} ${account.communicationStyle || ""} ${product?.name} ${account.knownProblem} ${opportunity?.outreachHook || ""}`.toLowerCase().includes(query.toLowerCase())), [data, query, difficulty, service, segment, personality]);

  return <>
    <div className="local-title"><div><p className="eyebrow">OPORTUNIDADES DE TI</p><h1>Leads</h1><p>300 empresas fictícias, cada uma vinculada a um serviço e a um processo de decisão.</p></div></div>
    <div className="lead-browser-filters"><input aria-label="Buscar leads" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar empresa, necessidade ou serviço…" /><select aria-label="Filtrar por dificuldade" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>Todas</option><option>Fácil</option><option>Intermediário</option><option>Difícil</option></select><select aria-label="Filtrar por serviço" value={service} onChange={(event) => setService(event.target.value)}><option>Todos</option>{data.products.map((product) => <option key={product.id}>{product.name}</option>)}</select></div>
    <div className="lead-extra-filters"><select aria-label="Filtrar por segmento" value={segment} onChange={(event) => setSegment(event.target.value)}><option value="Todos">Todos os segmentos</option>{segments.map((item) => <option key={item}>{item}</option>)}</select><select aria-label="Filtrar por personalidade" value={personality} onChange={(event) => setPersonality(event.target.value)}><option value="Todas">Todas as personalidades</option>{personalities.map((item) => <option key={item}>{item}</option>)}</select></div>
    <p className="lead-result-count">{rows.length} leads encontrados</p>
    <div className="local-lead-grid">{rows.map(({ account, opportunity, product }) => <button key={account.id} onClick={() => setSelected(account)} title={`${opportunity?.contactChannel || "Canal a descobrir"}: ${opportunity?.outreachHook || "Investigar o momento atual"}`}><div><span>{account.name.slice(0, 2).toUpperCase()}</span><i>{account.difficulty}</i></div><h2>{account.name}</h2><p>{account.segment} · {account.location}</p><b>Serviço relacionado: {product?.name || "Não informado"}</b><small>{opportunity?.need || account.knownProblem}</small><small className="lead-contact-hint">{opportunity?.contactChannel || "Canal a descobrir"} · {opportunity?.outreachHook || "Investigar o momento atual"}</small><em>Ver ficha completa →</em></button>)}</div>
    {selected && <LeadSheet data={data} account={selected} onClose={() => setSelected(null)} onStart={async () => { await onStart(selected.id); setSelected(null); }} />}
  </>;
}

function LeadSheet({ data, account, onClose, onStart }: { data: LocalData; account: LocalAccount; onClose: () => void; onStart: () => Promise<void> }) {
  const opportunity = data.opportunities.find((item) => item.accountId === account.id);
  const product = data.products.find((item) => item.id === opportunity?.primaryProductId);
  return <div className="organization-backdrop" onMouseDown={onClose}><section className="local-lead-sheet" role="dialog" aria-modal="true" aria-label={`Ficha da oportunidade ${account.name}`} onMouseDown={(event) => event.stopPropagation()}><header><div><p className="eyebrow">FICHA DA OPORTUNIDADE</p><h2>{account.name}</h2><span>{account.segment} · {account.location}</span></div><button aria-label="Fechar ficha da oportunidade" onClick={onClose}>×</button></header><div className="lead-sheet-body"><main><h3>Empresa</h3><p>{account.story}</p><div className="lead-public-facts"><span><b>Porte</b>{sizeLabel(account.size)}</span><span><b>Funcionários</b>{account.employeeCount}</span><span><b>Fundação</b>{account.foundedYear || "Não informado"}</span><span><b>Sócio fundador</b>{account.founder || "Não informado"}</span></div><h3>Serviço relacionado</h3><p><strong>{product?.name || "Não informado"}</strong><br />{product?.description || "Não informado"}</p><h3>Necessidade identificada</h3><p>{opportunity?.need || "Não informado"}</p><h3>Próximo contato</h3><p><strong>{opportunity?.contactChannel || "Canal a descobrir"}</strong><br />{opportunity?.outreachHook || "Investigue o momento atual antes de apresentar a solução."}</p><h3>Abertura sugerida</h3><p className="lead-opening">{opportunity?.recommendedOpening || "Comece com uma pergunta curta sobre o cenário atual."}</p><p className="compatibility">{opportunity?.compatibility === "high" ? "Compatibilidade inicial alta" : "Compatibilidade ainda não confirmada · é necessário investigar melhor"}</p></main><aside><h3>Mapa de decisão</h3>{account.contacts.map((contact) => contact.visibility === "known" ? <article key={contact.id}><span>{contact.name.slice(0, 2).toUpperCase()}</span><div><b>{contact.name}</b><small>{contact.jobTitle} · {contact.department}</small><em>{roleLabel(contact.buyingRole)} · {contact.nextAction}</em></div></article> : <article className="undiscovered" key={contact.id}><span>?</span><div><b>{contact.buyingRole === "decision_maker" ? "Decisor não identificado" : contact.buyingRole === "financial_approver" ? "Aprovação financeira necessária" : contact.buyingRole === "technical_evaluator" ? "Responsável técnico ainda desconhecido" : "Contato ainda não descoberto"}</b><small>Investigue o processo decisório</small></div></article>)}</aside></div><footer><button onClick={onClose}>Voltar</button><button className="primary" onClick={onStart}>Iniciar conversa →</button></footer></section></div>;
}

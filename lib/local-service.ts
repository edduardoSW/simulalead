import { migrateLocalData,newId,type LocalData,type LocalEvaluation } from "./local-domain";
import type { LocalRepository } from "./local-repository";
import { createItTemplateCatalog } from "./it-template-catalog";
import { leadProfiles } from "./leads";

export function needsSyntheticCatalogRebuild(data: LocalData) {
 return data.accounts.length === leadProfiles.length && data.opportunities.length === leadProfiles.length && (
  new Set(data.accounts.map(account=>account.name)).size !== leadProfiles.length ||
  data.accounts.some(account=>!account.communicationStyle)
 );
}

export function rebuildSyntheticCatalog(data: LocalData): LocalData {
 const templates=createItTemplateCatalog(data.products[0]);
 const accounts=data.accounts.map((existing,index)=>{
  const template=templates.accounts[index];
  const contacts=template.contacts.map((contact,contactIndex)=>({...contact,id:existing.contacts[contactIndex]?.id||contact.id}));
  return {...template,id:existing.id,contacts};
 });
 const products=data.products.length?data.products:templates.products;
 const opportunities=data.opportunities.map((existing,index)=>{
  const template=templates.opportunities[index];
  const productName=leadProfiles[index].solution;
  const product=products.find(item=>item.name===productName);
  const currentContact=accounts[index].contacts.find(contact=>contact.visibility==="known")||accounts[index].contacts[0];
  return {...template,id:existing.id,accountId:accounts[index].id,primaryProductId:product?.id||template.primaryProductId,currentContactId:currentContact.id};
 });
 return {...data,products,accounts,opportunities};
}

export class LocalApplicationService {
 constructor(private repository:LocalRepository){}
 async load(){return migrateLocalData(await this.repository.load())}
 async loadAndUpgradeTemplates(){
  const data=await this.load(),needs=data.products.length>0&&(data.accounts.length===30||data.accounts.length===300)&&data.opportunities.length===0;
  if(needsSyntheticCatalogRebuild(data)){
   const rebuilt=rebuildSyntheticCatalog(data);await this.repository.save(rebuilt);return rebuilt;
  }
  if(needs){const t=createItTemplateCatalog(data.products[0]),upgraded={...data,products:t.products,accounts:t.accounts,opportunities:t.opportunities,scenarios:t.scenarios,conversations:[]};await this.repository.save(upgraded);return upgraded}
  if(data.scenarios.length===5&&data.scenarios.some(s=>!s.trainingLead)){const templates=createItTemplateCatalog(data.products[0]);const upgraded={...data,scenarios:templates.scenarios};await this.repository.save(upgraded);return upgraded}
  const needsLeadContactMetadata = data.accounts.length === leadProfiles.length && data.opportunities.length === leadProfiles.length && data.opportunities.some((opportunity) => !opportunity.outreachHook);
  if (needsLeadContactMetadata) {
   const upgraded = { ...data, opportunities: data.opportunities.map((opportunity, index) => ({ ...opportunity, contactChannel: opportunity.contactChannel || leadProfiles[index]?.contactChannel, outreachHook: opportunity.outreachHook || leadProfiles[index]?.outreachHook, recommendedOpening: opportunity.recommendedOpening || leadProfiles[index]?.recommendedOpening })) };
   await this.repository.save(upgraded);
   return upgraded;
  }
  const conversations=data.conversations.flatMap(c=>{const opportunity=data.opportunities.find(o=>o.id===c.opportunityId)||data.opportunities.find(o=>o.accountId===c.accountId);if(!opportunity)return[];const account=data.accounts.find(a=>a.id===opportunity.accountId);if(!account)return[];const contact=account.contacts.find(x=>x.id===c.currentContactId)||account.contacts.find(x=>x.id===opportunity.currentContactId)||account.contacts.find(x=>x.visibility==="known")||account.contacts[0];return contact?[{...c,accountId:account.id,opportunityId:opportunity.id,currentContactId:contact.id}]:[]});
  if(JSON.stringify(conversations)!==JSON.stringify(data.conversations)){const repaired={...data,conversations};await this.repository.save(repaired);return repaired}return data;
 }
 private async change(mutator:(data:LocalData)=>LocalData){const next=mutator(await this.load());await this.repository.save(next);return next}
 startConversation(accountId:string,sellerId:string){return this.change(d=>{const o=d.opportunities.find(x=>x.accountId===accountId),a=d.accounts.find(x=>x.id===accountId);if(!o||!a||!o.currentContactId||!o.primaryProductId||!o.trainingObjective)throw new Error("Preencha empresa, contato inicial, serviço, contexto e objetivo antes de iniciar.");if(d.conversations.some(c=>c.opportunityId===o.id&&c.status==="active"&&c.sellerId===sellerId))return d;const now=new Date().toISOString();return{...d,conversations:[{id:newId(),sellerId,opportunityId:o.id,accountId,currentContactId:o.currentContactId,messages:[],handoffs:[],status:"active",unread:0,updatedAt:now},...d.conversations]}})}
 addMessage(conversationId:string,message:{sender:"seller"|"contact"|"system";contactId?:string;text:string;batchId?:string;requestId?:string}){return this.change(d=>{const now=new Date().toISOString(),target=d.conversations.find(c=>c.id===conversationId),account=d.accounts.find(a=>a.id===target?.accountId),isLead=message.contactId?.startsWith("lead:")||false,normalized={...message,sender:isLead?"contact" as const:message.sender,contactId:isLead?message.contactId?.slice(5):message.contactId},fromLead=normalized.sender==="contact";return{...d,conversations:d.conversations.map(c=>c.id===conversationId?{...c,updatedAt:now,unread:c.unread+(fromLead?1:0),messages:[...c.messages,{...normalized,id:newId(),status:normalized.sender==="seller"?"sent":"answered",createdAt:now}]}:c),notifications:fromLead?[{id:newId(),title:`Nova resposta de ${account?.name||"um lead"}`,conversationId,read:false,createdAt:now},...d.notifications]:d.notifications,opportunities:d.opportunities.map(o=>target?.opportunityId===o.id?{...o,lastActivity:now,stage:o.stage==="prospecting"?"first_contact":o.stage,status:normalized.sender==="seller"?"waiting":"open"}:o)}})}
 updateBatchStatus(conversationId:string,batchId:string,status:"waiting"|"sent"|"answered"|"failed",requestId?:string){return this.change(d=>{const now=new Date().toISOString();return{...d,conversations:d.conversations.map(c=>c.id===conversationId?{...c,updatedAt:now,messages:c.messages.map(m=>m.batchId===batchId&&m.sender==="seller"?{...m,status,requestId:requestId||m.requestId}:m)}:c)}})}
 markConversationRead(conversationId:string){return this.change(d=>({...d,conversations:d.conversations.map(c=>c.id===conversationId?{...c,unread:0}:c),notifications:d.notifications.map(n=>n.conversationId===conversationId?{...n,read:true}:n)}))}
 finishConversation(conversationId:string){return this.change(d=>({...d,conversations:d.conversations.map(c=>c.id===conversationId?{...c,status:"completed" as const,updatedAt:new Date().toISOString()}:c)}))}
 saveEvaluation(evaluation:LocalEvaluation){return this.change(d=>d.evaluations.some(e=>e.conversationId===evaluation.conversationId)?d:{...d,evaluations:[evaluation,...d.evaluations]})}
}

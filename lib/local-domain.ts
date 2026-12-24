export type Id = string;
export type Difficulty = "Fácil" | "Intermediário" | "Difícil";
export type CompanySize = "micro" | "small" | "medium" | "large";
export type SalesStage = "prospecting" | "first_contact" | "initial_qualification" | "responsible_identification" | "handoff" | "discovery" | "decision_mapping" | "objection_handling" | "diagnostic_meeting" | "proposal" | "negotiation" | "closed_won" | "closed_lost" | "no_response";
export type BuyingRole = "gatekeeper" | "user" | "influencer" | "champion" | "technical_evaluator" | "financial_approver" | "decision_maker" | "executive_sponsor";
export type ContactVisibility = "known" | "mentioned" | "unknown";
export type LocalOrganization = { id:Id; ownerName:string; name:string; segment:string; trainingGoal:string; createdAt:string };
export type LocalProduct = { id:Id; name:string; category:string; description:string; problemSolved:string; audience:string; benefits:string[]; features:string[]; differentiators:string[]; estimatedTime?:string; investmentRange?:string; limitations:string[]; exclusions:string[]; commonObjections:string[]; qualificationQuestions:string[]; materials:string[]; complementaryServiceIds:string[]; createdAt:string };
export type LocalSeller = { id:Id; name:string; email:string; role:"seller"|"manager"; createdAt:string };
export type LocalContact = { id:Id; name:string; jobTitle:string; department:string; buyingRole:BuyingRole; visibility:ContactVisibility; relationship:"new"|"contacted"|"engaged"; influence?:number; decisionPower?:number; photoUrl?:string; lastContact?:string; nextAction:string };
export type LocalAccount = { id:Id; name:string; segment:string; size:CompanySize; employeeCount:string; story:string; context:string; knownProblem:string; location:string; logoUrl?:string; foundedYear?:number; founder?:string; communicationStyle?:string; contacts:LocalContact[]; difficulty:Difficulty; createdAt:string };
export type OpportunityStatus = "open"|"waiting"|"won"|"lost";
export type Compatibility = "low"|"medium"|"high"|"unconfirmed";
export type LocalOpportunity = { id:Id; accountId:Id; primaryProductId:Id; complementaryProductIds:Id[]; currentContactId:Id; stage:SalesStage; status:OpportunityStatus; priority:"low"|"medium"|"high"; source:string; trainingObjective:string; need:string; possibleApplication:string; compatibility:Compatibility; nextAction:string; contactChannel?:string; outreachHook?:string; recommendedOpening?:string; lastActivity?:string; discoveredFacts:string[]; decisionAccess:"blocked"|"in_progress"|"granted"; createdAt:string };
export type TrainingLead = { name:string; company:string; jobTitle:string; segment:string; companySize:string; service:string; knownNeed:string; style:string; visibleObjection:string; hiddenConcern:string; decisionBarrier:string };
export type LocalScenario = { id:Id; title:string; objective:string; trainingLead?:TrainingLead; productId?:Id; accountId?:Id; difficulty:Difficulty; createdAt:string };
export type LocalMessage = { id:Id; sender:"seller"|"contact"|"system"; contactId?:Id; text:string; createdAt:string; status?:"sending"|"sent"|"waiting"|"answered"|"failed"; batchId?:Id; requestId?:Id; endsSimulation?:boolean };
export type LocalHandoff = { id:Id; fromContactId:Id; toContactId:Id; reason:string; stage:SalesStage; createdAt:string };
export type LocalConversation = { id:Id; opportunityId:Id; accountId:Id; currentContactId:Id; scenarioId?:Id; sellerId:Id; messages:LocalMessage[]; handoffs:LocalHandoff[]; status:"active"|"completed"; unread:number; updatedAt:string };
export type EvaluationCriterionKey = "communicationClarity"|"needsIdentification"|"questionQuality"|"objectionHandling"|"commercialArgumentation"|"negotiationConduct"|"closingAttempt";
export type LocalEvaluation = { id:Id; conversationId:Id; score:number; summary:string; criteria?:Record<EvaluationCriterionKey,number>; strengths?:string[]; improvements?:string[]; objectionAnalysis?:string; evidenceExamples?:string[]; recommendations?:string[]; nextStep?:string; model?:string; createdAt:string };
export type LocalNotification = { id:Id; title:string; conversationId?:Id; read:boolean; createdAt:string };
export type LocalData = { organization:LocalOrganization|null; products:LocalProduct[]; sellers:LocalSeller[]; accounts:LocalAccount[]; opportunities:LocalOpportunity[]; scenarios:LocalScenario[]; conversations:LocalConversation[]; evaluations:LocalEvaluation[]; notifications:LocalNotification[] };
export const emptyLocalData=():LocalData=>({organization:null,products:[],sellers:[],accounts:[],opportunities:[],scenarios:[],conversations:[],evaluations:[],notifications:[]});
export const newId=()=>crypto.randomUUID();

export function normalizeQuestionKey(value:string){
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[!?.,;:]+/g," ").replace(/\s+/g," ").trim();
}

export function dedupeQuestions(values:unknown[]){
  const seen=new Set<string>();
  return values.filter((value):value is string=>typeof value==="string"&&Boolean(value.trim())).map(value=>value.replace(/\s+/g," ").trim()).filter(value=>{
    const key=normalizeQuestionKey(value);
    if(seen.has(key))return false;
    seen.add(key);return true;
  });
}

export function createProduct(input:{name:string;description:string}):LocalProduct{const createdAt=new Date().toISOString();return{id:newId(),name:input.name.trim(),category:"Serviços de TI",description:input.description.trim(),problemSolved:"Não informado",audience:"Não informado",benefits:[],features:[],differentiators:[],limitations:[],exclusions:[],commonObjections:[],qualificationQuestions:[],materials:[],complementaryServiceIds:[],createdAt}}

export function migrateLocalData(value:unknown):LocalData{
  const base=emptyLocalData(); if(!value||typeof value!=="object")return base; const raw=value as Record<string,unknown>;
  const accounts=((raw.accounts as Array<Record<string,unknown>>)||[]).map(account=>({...account,employeeCount:String(account.employeeCount||"Não informado"),context:String(account.context||account.story||"Não informado"),knownProblem:String(account.knownProblem||account.need||"Não informado"),difficulty:(account.difficulty||"Intermediário") as Difficulty,contacts:((account.contacts as Array<Record<string,unknown>>)||[]).map(contact=>({...contact,visibility:(contact.visibility||((contact.known as boolean)?"known":"unknown")) as ContactVisibility,relationship:(contact.relationship||"new") as LocalContact["relationship"],nextAction:String(contact.nextAction||"Investigar o papel no processo")}))})) as LocalAccount[];
  const products=((raw.products as Array<Record<string,unknown>>)||[]).map(product=>({...createProduct({name:String(product.name||"Serviço não informado"),description:String(product.description||"Não informado")}),...product,category:String(product.category||"Serviços de TI"),problemSolved:String(product.problemSolved||"Não informado"),audience:String(product.audience||"Não informado"),benefits:(product.benefits as string[])||[],features:(product.features as string[])||[],differentiators:(product.differentiators as string[])||[],limitations:(product.limitations as string[])||[],exclusions:(product.exclusions as string[])||[],commonObjections:(product.commonObjections as string[])||[],qualificationQuestions:dedupeQuestions((product.qualificationQuestions as unknown[])||[]),materials:(product.materials as string[])||[],complementaryServiceIds:(product.complementaryServiceIds as string[])||[]})) as LocalProduct[];
  return{...base,...raw,accounts,products,opportunities:(raw.opportunities as LocalOpportunity[])||[],conversations:((raw.conversations as Array<Record<string,unknown>>)||[]).map(c=>({...c,sellerId:String(c.sellerId||""),opportunityId:String(c.opportunityId||""),currentContactId:String(c.currentContactId||accounts.find(a=>a.id===c.accountId)?.contacts.find(x=>x.visibility==="known")?.id||""),messages:((c.messages as LocalMessage[])||[]).slice().sort((a,b)=>{const byTime=new Date(a.createdAt).getTime()-new Date(b.createdAt).getTime();return byTime||a.id.localeCompare(b.id)}),handoffs:(c.handoffs as LocalHandoff[])||[],unread:Number(c.unread||0)})) as LocalConversation[]} as LocalData;
}

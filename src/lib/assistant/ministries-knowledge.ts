import referenceJson from "@/data/governance/ministries-reference-2026-12-04.json";
import type { AssistantSource } from "./contracts";

type Language = "rw" | "en" | "fr";
type Text = Record<Language, string>;
interface Ministry { id:string; abbr:string; name:Text; minister:string; states:string[]; url:string; aliases:string[]; mandate:Text }
interface Reference {
  counts:{ministry_sections_on_official_cabinet_page:number;minister_in_office_of_prime_minister:number;ministerial_portfolio_entries_including_opm:number;minister_of_state_records:number};
  prime_minister:{name:string}; minister_in_office_of_prime_minister:{name:string};
  ministries:Ministry[];
  other_cabinet_institutions:Array<{name:string;leader:string;role:string;mandate:Text;ministerial_rank_status:string;ministerial_rank_note:Text}>;
  constitutional_framework:{constitution_title:string;current_version:string;source_url:string;articles:Array<{article:number;subject:string;subject_rw:string;subject_fr:string;rw:string;en:string;fr:string;gazette_print_pages:string}>};
  chronology:Array<{date:string;event_rw:string;event_en:string;event_fr:string;sources:string[];status:string}>;
  government_roles:Array<{id:string;name:Text;description:Text;legal_basis:string}>;
}
const ref=referenceJson as unknown as Reference;
export type MinistriesSubtopic = string;
export interface MinistriesKnowledgeReply {topic:"rwanda_ministries";answer:string;confidenceLabel:string;sources:AssistantSource[];suggestions:string[]}

const cabinetSource:AssistantSource={label:"Government of Rwanda — Cabinet",data_date:"2026-12-05",url:"https://www.gov.rw/cabinet",trust_tier:"official_government"};
const pdfSource:AssistantSource={label:"The Ministries of the Government of Rwanda — Comprehensive Reference Guide (roster table, p. 5; snapshot 4 December 2026)",data_date:"2026-12-04",trust_tier:"other"};
const mifotraSource:AssistantSource={label:"MIFOTRA — Ministry welcomes new Minister in official handover",data_date:null,url:"https://www.mifotra.gov.rw/news-detail/ministry-of-public-service-and-labour-welcomes-new-minister-in-official-handover",trust_tier:"official_government"};
const constitutionSource:AssistantSource={label:"Constitution of the Republic of Rwanda, amended 2023 — Official Gazette n° Special of 04/08/2023, Articles 112 and 115–122, pp. 102–109",data_date:"2023-08-04",url:"https://www.parliament.gov.rw/fileadmin/user_upload/Parliament/STATUTORY_DOCUMENTS/The_Constitution_of_the_Republic_of_Rwanda.pdf",trust_tier:"official_government"};
const reshuffleSource:AssistantSource={label:"The New Times — Kagame appoints new ministers, ambassadors, 11 June 2026",data_date:"2026-06-11",url:"https://www.newtimes.co.rw/article/36421/news/politics/kagame-appoints-new-ministers-ambassadors",trust_tier:"reputable_publisher"};
const uwacuAppointmentSource:AssistantSource={label:"The New Times — Julienne Uwacu returns to Cabinet as Irembo gets new boss, 27 October 2026",data_date:"2026-10-27",url:"https://www.newtimes.co.rw/article/40013/news/rwanda/julienne-uwacu-returns-to-cabinet-as-irembo-gets-new-boss/amp",trust_tier:"reputable_publisher"};

function fold(v:string):string{return v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[’‘´]/g,"'").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}
function languageOf(q:string):Language{
 const v=fold(q);
 if(/\b(what|who|which|how many|how are|how is|when|where|why|tell me|explain|minister of|ministry of|cabinet|prime minister|secretary of state)\b/.test(v))return "en";
 if(/\b(qui|quel|quelle|combien|comment|explique|ministere|ministre|ministres|premier ministre|gouvernement)\b/.test(v))return "fr";
 return "rw";
}
function findMinistry(v:string):Ministry|undefined{
 return [...ref.ministries].sort((a,b)=>b.abbr.length-a.abbr.length).find(m=>[m.abbr,m.name.rw,m.name.en,m.name.fr,...m.aliases].some(t=>(" "+v+" ").includes(" "+fold(t)+" ")));
}
function hasAbbreviation(v:string):boolean{
 return ref.ministries.some(m=>new RegExp("\\b"+m.abbr.toLowerCase()+"\\b").test(v));
}
function hasMinistryCue(v:string):boolean{
 return /\b(minisitiri|minisiteri|abaminisitiri|minister|ministers|ministry|ministries|ministere|ministre|ministres|cabinet|prime minister|premier ministre|umunyamabanga wa leta|abanyamabanga ba leta|ministers of state|secretary of state|permanent secretary|permanent secretaries|secretaire permanent|secretaires permanents|umunyamabanga uhoraho|abanyamabanga bahoraho|difference between|difference entre|itandukaniro)\b/.test(v);
}
export function isMinistriesKnowledgeQuery(query:string):boolean{
 const v=fold(query);
 if(/\b(parliament|inteko ishinga amategeko|senate|senat|chamber of deputies|abadepite)\b/.test(v))return false;
 if(hasMinistryCue(v)||hasAbbreviation(v))return true;
 if(/\b(constitution|itegeko nshinga|appointment of cabinet|how are ministers appointed|how is cabinet formed|collective responsibility|inshingano za guverinoma|abagize guverinoma|inshingano za minisitiri w intebe|ububasha bwa minisitiri w intebe|comment sont nommes les ministres|nomination des ministres|nomination du gouvernement|responsabilite collective|chronology|timeline|amateka ya minisiteri|uko minisiteri zahindutse|minisiteri zahindutse|impinduka za minisiteri|ministries changed|changes to ministries|cabinet reshuffle|remaniement)\b/.test(v))return true;
 return Boolean(findMinistry(v)&&/\b(what does|what is the role|who is|responsible|responsibilities|mandate|inshinzwe|shinzwe iki|ni nde|role of|que fait|qui est|attributions)\b/.test(v));
}
export function resolveMinistriesSubtopic(query:string,previousTopic?:string|null):MinistriesSubtopic|null{
 const v=fold(query);
 if(/\b(parliament|inteko ishinga amategeko|senate|senat|chamber of deputies|abadepite)\b/.test(v))return null;
 if(/\b(constitution|itegeko nshinga|appointment of cabinet|how are ministers appointed|how is cabinet formed|collective responsibility|inshingano za guverinoma|abagize guverinoma|inshingano za minisitiri w intebe|ububasha bwa minisitiri w intebe|comment les ministres sont nommes|comment sont nommes les ministres|nomination des ministres|nomination du gouvernement|responsabilite collective)\b/.test(v))return "government_framework";
 if(/\b(chronology|timeline|amateka ya minisiteri|uko minisiteri zahindutse|minisiteri zahindutse|impinduka za minisiteri|ryari minisiteri|when was.*ministry|ministries changed|changes to ministries|changes in ministries|cabinet reshuffle|reorganisation|reorganization|remaniement)\b/.test(v))return "chronology";
 if(/\b(minister in the office of the prime minister|ministre aupres du premier ministre|minisitiri mu biro bya minisitiri w intebe|opm|minicaaf)\b/.test(v))return "minister_in_opm";
 const roleQuestion=/\b(difference between|what is the role of|role of a|meaning of|difference entre|quelle est la difference|itandukaniro|uruhare rwa|inshingano za minisitiri muri rusange|umunyamabanga uhoraho|abanyamabanga bahoraho|permanent secretary|permanent secretaries|secretaire permanent|secretaires permanents|what is a minister of state|what does a minister of state do|what does a minister do|que fait un ministre|minisitiri akora iki|minister of state role|role of a minister|minister role)\b/.test(v);
 if(roleQuestion&&(!findMinistry(v)||/\b(difference between|difference entre|itandukaniro|permanent secretary|permanent secretaries|secretaire permanent|secretaires permanents|umunyamabanga uhoraho|abanyamabanga bahoraho)\b/.test(v)))return "government_roles";
 if(/\b(prime minister|minisitiri w intebe|premier ministre)\b/.test(v))return "prime_minister";
 if(/\b(rdb|rgb|rwanda development board|rwanda governance board)\b/.test(v))return "other_institutions";
 const state=/\b(ministers of state|state minister|secretary of state|ministre d etat|ministres d etat|ministre detat|ministres detat|umunyamabanga wa leta|abanyamabanga ba leta|minisitiri wa leta)\b/.test(v);
 if(state&&/\b(how many|count|number of|angahe|bangahe|zingahe|zinganahe|tungahe|combien|nombre de)\b/.test(v))return "state_count";
 if(/\b(how many|count|number of|angahe|zingahe|zinganahe|tungahe|combien|nombre de)\b/.test(v)&&/\b(ministry|ministries|minisiteri|minister|minisitiri|ministere|ministres|cabinet)\b/.test(v))return "count";
 const m=findMinistry(v);
 if(state)return m?"state:"+m.id:"state_ministers";
 if(m&&(hasMinistryCue(v)||hasAbbreviation(v)))return "ministry:"+m.id;
 if(/\b(abaminisitiri bose|urutonde rw abaminisitiri|amazina y abaminisitiri|all ministries|list of ministries|ministries of rwanda|liste des ministres|liste des ministeres)\b/.test(v)
   || (/\b(list|names|who are)\b/.test(v)&&(hasMinistryCue(v)||hasAbbreviation(v))))return "list";
 if(isMinistriesKnowledgeQuery(query))return "overview";
 if(previousTopic==="rwanda_ministries"&&/\b(more|details|bisobanuro|sobanura|explain|plus de details)\b/.test(v))return "overview";
 return null;
}
function sourcesFor(s:MinistriesSubtopic):AssistantSource[]{
 const out=[cabinetSource];
 if(s==="government_framework"||s==="government_roles")out.push(constitutionSource);
 if(s==="state_count")out.push(pdfSource);
 if(s==="other_institutions")out.push(pdfSource);
 if(s==="chronology")out.push(pdfSource,reshuffleSource,uwacuAppointmentSource,mifotraSource);
 if(["overview","count","list","state_ministers","minister_in_opm"].includes(s)||s.startsWith("ministry:")||s.startsWith("state:"))out.push(pdfSource);
 if(s==="ministry:mifotra")out.push(mifotraSource);
 return out;
}
function suggestions(l:Language):string[]{
 if(l==="en")return["How many ministries are in Rwanda?","Who is the Minister of Health?","What does MINALOC do?"];
 if(l==="fr")return["Combien de ministères le Rwanda compte-t-il ?","Qui est le ministre de la Santé ?","Quel est le rôle de MINALOC ?"];
 return["U Rwanda rufite minisiteri zingahe?","Minisitiri w’Ubuzima ni nde?","MINALOC ishinzwe iki?"];
}
function listMinistries(l:Language):string{
 const title=l==="en"?"Current ministers listed on the official Cabinet page:":l==="fr"?"Ministres indiqués sur la page officielle du Conseil des ministres :":"Abaminisitiri bagaragara ku rutonde rwa Cabinet:";
 const lines=ref.ministries.map(m=>m.abbr+" — "+m.name[l]+": "+m.minister);
 const opm=l==="en"?"Separate ministerial office in the Office of the Prime Minister: Ines Mpambara.":l==="fr"?"Fonction distincte auprès du Premier ministre : Ines Mpambara.":"Umwanya wihariye mu Biro bya Minisitiri w’Intebe: Ines Mpambara.";
 return title+"\n\n"+lines.join("\n")+"\n\n"+opm;
}
function listStates(l:Language,m?:Ministry):string{
 if(m){
  const names=m.states.map(x=>x.split(" — ")[0]);
  if(!names.length)return l==="en"?"No Minister of State is listed for this ministry.":l==="fr"?"Aucun ministre d’État n’est indiqué pour ce ministère.":"Nta Munyamabanga wa Leta ugaragazwa muri iyi minisiteri.";
  return (l==="en"?"Minister(s) of State: ":l==="fr"?"Ministre(s) d’État : ":"Abanyamabanga ba Leta: ")+names.join(", ")+".";
 }
 const rows=ref.ministries.filter(x=>x.states.length).map(x=>x.abbr+" — "+x.name[l]+": "+x.states.map(n=>n.split(" — ")[0]).join(", "));
 const head=l==="en"?"Ministers of State listed by the Government of Rwanda:":l==="fr"?"Ministres d’État indiqués par le Gouvernement du Rwanda :":"Abanyamabanga ba Leta bagaragazwa na Guverinoma y’u Rwanda:";
 const total=ref.counts.minister_of_state_records;
 return head+"\n\n"+rows.join("\n")+"\n\n"+(l==="en"?total+" positions are listed.":l==="fr"?total+" fonctions sont répertoriées.": "Habarurwa imyanya "+total+".");
}
export function getMinistriesKnowledgeReply(s:MinistriesSubtopic,q:string):MinistriesKnowledgeReply{
 const l=languageOf(q);
 const base={topic:"rwanda_ministries" as const,confidenceLabel:l==="en"?"Current office holders and mandates are based on the Government of Rwanda Cabinet page checked on 5 December 2026. The supplied Reference Guide is a 4 December 2026 snapshot; differences are disclosed.":l==="fr"?"Les titulaires actuels et les attributions proviennent de la page officielle consultée le 5 décembre 2026. Le guide fourni est un instantané du 4 décembre 2026 ; les divergences sont signalées.":"Abayobozi bariho n’inshingano bishingiye ku rupapuro rwa Cabinet rwagenzuwe ku wa 5 Ukuboza 2026. Igitabo watanze ni ifoto y’amakuru yo ku wa 4 Ukuboza 2026; aho bitandukanye biragaragazwa.",sources:sourcesFor(s),suggestions:suggestions(l)};
 if(s==="government_framework"){
  const intro=l==="en"?"The Constitution of the Republic of Rwanda, in the version amended in 2023, explains the Government in Articles 115–122.":l==="fr"?"La Constitution de la République du Rwanda, dans sa version modifiée en 2023, présente le Gouvernement aux articles 115 à 122.":"Itegeko Nshinga rya Repubulika y’u Rwanda ryavuguruwe mu 2023 risobanura Guverinoma mu ngingo ya 115 kugeza ku ya 122.";
  const articleLabel=l==="rw"?"Ingingo ya ":"Article ";
  const rows=ref.constitutional_framework.articles.map(a=>articleLabel+a.article+" — "+(l==="rw"?a.subject_rw:l==="fr"?a.subject_fr:a.subject)+" (Official Gazette pp. "+a.gazette_print_pages+"): "+a[l]);
  return{...base,answer:intro+"\n\n"+rows.join("\n")};
 }
 if(s==="chronology"){
  const title=l==="en"?"Selected dated changes in the ministries:":l==="fr"?"Quelques changements datés concernant les ministères :":"Dore zimwe mu mpinduka z’amateka ya minisiteri zifite amatariki:";
  const rows=ref.chronology.map(item=>item.date+" — "+item[l==="rw"?"event_rw":l==="en"?"event_en":"event_fr"]);
  return{...base,answer:title+"\n\n"+rows.join("\n")};
 }
 if(s==="government_roles"){
  const qv=fold(q);
  const hasPermanent=/\b(permanent secretary|permanent secretaries|secretaire permanent|secretaires permanents|umunyamabanga uhoraho|abanyamabanga bahoraho)\b/.test(qv);
  const hasState=/\b(ministers of state|state minister|secretary of state|ministre d etat|ministres d etat|secretaire d etat|secretaires d etat|umunyamabanga wa leta|abanyamabanga ba leta)\b/.test(qv);
  const hasPrime=/\b(prime minister|premier ministre|minisitiri w intebe)\b/.test(qv);
  const comparison=/\b(difference between|difference entre|itandukaniro|versus|compare|gereranya|comparaison)\b/.test(qv);
  const selected=ref.government_roles.filter(role=>{
    if(comparison){
      if(hasPermanent&&hasState)return role.id==="permanent_secretary"||role.id==="minister_of_state";
      if(hasPermanent)return role.id==="permanent_secretary"||role.id==="minister";
      if(hasState)return role.id==="minister_of_state"||role.id==="minister";
      if(hasPrime)return role.id==="prime_minister"||role.id==="minister";
    }
    return hasPermanent?role.id==="permanent_secretary":
      hasState?role.id==="minister_of_state":
      hasPrime?role.id==="prime_minister":
      role.id==="minister";
  });
  const opening=l==="en"?"Government roles are distinct.":l==="fr"?"Les fonctions gouvernementales sont distinctes.":"Imyanya yo muri Guverinoma iratandukanye.";
  const rows=selected.map(role=>role.name[l]+": "+role.description[l]+"\nLegal basis: "+role.legal_basis);
  return{...base,answer:opening+"\n\n"+rows.join("\n\n")};
 }
 if(s==="prime_minister")return{...base,answer:l==="en"?"The Prime Minister listed by the Government of Rwanda is "+ref.prime_minister.name+".":l==="fr"?"Le Premier ministre indiqué par le Gouvernement du Rwanda est "+ref.prime_minister.name+".":"Minisitiri w’Intebe ugaragazwa na Guverinoma y’u Rwanda ni "+ref.prime_minister.name+"."};
 if(s==="minister_in_opm")return{...base,answer:l==="en"?"Ines Mpambara is the Minister in the Office of the Prime Minister. The Cabinet page lists this office separately from the 19 titled ministries. The role supports effective Cabinet processes and consultation before policy decisions.":l==="fr"?"Ines Mpambara est ministre auprès du Premier ministre. La page du Conseil des ministres présente cette fonction séparément des 19 ministères. Elle contribue au bon déroulement des travaux du Conseil et aux consultations avant les décisions politiques.":"Ines Mpambara ni Minisitiri mu Biro bya Minisitiri w’Intebe. Cabinet igaragaza uwo mwanya ukwawo, utandukanye na minisiteri 19. Ashinzwe gufasha imirimo y’Inama y’Abaminisitiri no kureba ko habaho ibiganiro mbere y’ibyemezo bya politiki."};
 if(s==="count")return{...base,answer:l==="en"?"The official Cabinet page checked on 5 December 2026 shows 19 separately titled ministries, plus one separate Minister in the Office of the Prime Minister. If that office is counted with them, there are 20 ministerial portfolio entries. The supplied Reference Guide uses this 20-entry count.":l==="fr"?"La page officielle consultée le 5 décembre 2026 présente 19 ministères distincts, plus un ministre auprès du Premier ministre. En comptant cette fonction, cela fait 20 fonctions ministérielles. Le guide fourni utilise ce total de 20 entrées.":"Cabinet rwagenzuwe ku wa 5 Ukuboza 2026 igaragaza minisiteri 19 zitandukanye, ikongeraho Minisitiri mu Biro bya Minisitiri w’Intebe. Iyo uwo mwanya wongewemo, imyanya y’abaminisitiri iba 20. Igitabo watanze na cyo gikoresha urutonde rw’imyanya 20."};
 if(s==="list")return{...base,answer:listMinistries(l)};
 if(s==="state_count")return{...base,answer:l==="en"?"The Government of Rwanda Cabinet page lists 12 Minister of State positions. This is separate from the 19 ministry sections and the Minister in the Office of the Prime Minister.":l==="fr"?"La page officielle du Conseil des ministres répertorie 12 postes de ministre d’État. Ce nombre est distinct des 19 ministères et du ministre auprès du Premier ministre.":"Urupapuro rwa Cabinet rwa Guverinoma y’u Rwanda rugaragaza imyanya 12 y’Abanyamabanga ba Leta. Abo batandukanye na ba Minisitiri bayobora minisiteri 19 ndetse na Minisitiri mu Biro bya Minisitiri w’Intebe."};
 if(s==="state_ministers")return{...base,answer:listStates(l)};
 if(s==="other_institutions"){
  const title=l==="en"?"Other institutions shown on the Cabinet page, not ministries:":l==="fr"?"Autres institutions figurant sur la page, et non des ministères :":"Izindi nzego zigaragara kuri Cabinet ariko zitari minisiteri:";
  return{...base,answer:title+"\n\n"+ref.other_cabinet_institutions.map(x=>x.name+" — "+x.role+": "+x.leader+". "+x.mandate[l]+"\n"+x.ministerial_rank_note[l]).join("\n")};
 }
 if(s.startsWith("state:")){
  const m=ref.ministries.find(x=>x.id===s.slice(6));
  return{...base,answer:m?m.name[l]+"\n"+listStates(l,m):listStates(l)};
 }
 if(s.startsWith("ministry:")){
  const m=ref.ministries.find(x=>x.id===s.slice(9));
  if(m){
   const names=m.states.map(x=>x.split(" — ")[0]);
   const minister=l==="en"?"Current Minister":l==="fr"?"Ministre actuel":"Minisitiri uriho";
   const state=l==="en"?"Minister(s) of State":l==="fr"?"Ministre(s) d’État":"Abanyamabanga ba Leta";
   const mandate=l==="en"?"Main responsibilities":l==="fr"?"Attributions principales":"Inshingano z’ingenzi";
   let answer=m.name[l]+" ("+m.abbr+").\n"+minister+": "+m.minister+".\n"+state+": "+(names.length?names.join(", "):(l==="en"?"None listed":l==="fr"?"Aucun indiqué":"Nta n’umwe ugaragajwe"))+".\n"+mandate+": "+m.mandate[l];
   if(m.id==="mifotra")answer+=l==="en"?"\nCorrection: the PDF extraction report listed Judith Uwizeye. The current Cabinet page lists Julienne Uwacu, and MIFOTRA's handover notice identifies Uwizeye as outgoing and Uwacu as incoming. Judith Uwizeye is historical, not the current minister.":l==="fr"?"\nCorrection : l’extraction du PDF indiquait Judith Uwizeye. La page actuelle indique Julienne Uwacu et l’avis de passation de MIFOTRA identifie Uwizeye comme sortante et Uwacu comme entrante. Judith Uwizeye est une ancienne titulaire.":"\nUbugororangingo: raporo yakuye muri PDF yagaragaje Judith Uwizeye. Cabinet iriho ubu igaragaza Julienne Uwacu, kandi itangazo rya MIFOTRA rivuga ko Uwizeye yasimbuwe na Uwacu. Judith Uwizeye ni uwahoze kuri uwo mwanya.";
   return{...base,answer,sources:m.id==="mifotra"?[...base.sources,mifotraSource]:base.sources};
  }
 }
 const answer=l==="en"
  ?"Rwanda’s Cabinet has 19 separately titled ministries on the official Cabinet page, plus a separately listed Minister in the Office of the Prime Minister. The Constitution sets out how Cabinet members are appointed, the Cabinet’s responsibilities, the Prime Minister’s powers and collective responsibility. Each ministry has its own sector mandate. Ask about a ministry by name or abbreviation for its current minister, State Minister(s) and responsibilities. Parliament is reserved for Phase 2."
  :l==="fr"
   ?"La page officielle du Conseil des ministres présente 19 ministères distincts, ainsi qu’un ministre auprès du Premier ministre indiqué séparément. La Constitution précise la nomination des membres du Gouvernement, les responsabilités du Conseil, les pouvoirs du Premier ministre et le principe de responsabilité collective. Chaque ministère a son propre mandat sectoriel. Citez un ministère pour connaître son ministre actuel, ses ministres d’État et ses attributions. Le Parlement sera traité dans la phase 2."
   :"Urupapuro rwa Cabinet rugaragaza minisiteri 19 zitandukanye, rukanagaragaza ukwawo Minisitiri mu Biro bya Minisitiri w’Intebe. Itegeko Nshinga risobanura uko abagize Guverinoma bashyirwaho, inshingano za Guverinoma, ububasha bwa Minisitiri w’Intebe n’ihame ryo gukorera hamwe. Buri minisiteri igira urwego rw’ibikorwa ishinzwe. Baza izina cyangwa impine ya minisiteri kugira ngo umenye Minisitiri uyiyobora, Abanyamabanga ba Leta n’inshingano zayo. Inteko Ishinga Amategeko izongerwamo muri Phase 2.";
 return{...base,answer};
}

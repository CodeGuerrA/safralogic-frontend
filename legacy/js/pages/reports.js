var ReportsController=(function(){'use strict';
var state={producers:[],properties:[],fields:[],cycles:[],visits:[],operations:[],reports:[],sends:[]};
var d={},sendModal=null;
function init(){cacheDom();bind();sendModal=new bootstrap.Modal(d.sendReportModal);loadAll();}
function cacheDom(){
d.farm=document.getElementById('reportFarmSelect');d.field=document.getElementById('reportFieldSelect');d.cycle=document.getElementById('reportCycleSelect');
d.type=document.getElementById('reportTypeSelect');
d.useAi=document.getElementById('reportUseAi');d.summary=document.getElementById('selectedContextSummary');
d.genBtn=document.getElementById('generateReportBtn');d.genTxt=document.getElementById('generateReportBtnText');d.spin=document.getElementById('generateReportSpinner');
d.reportsBody=document.getElementById('reportsTableBody');d.reportsEmpty=document.getElementById('reportsEmptyState');d.reportsCount=document.getElementById('reportsCountLabel');
d.hFarm=document.getElementById('historyFarmFilter');d.hField=document.getElementById('historyFieldFilter');d.hCycle=document.getElementById('historyCycleFilter');
d.hType=document.getElementById('historyTypeFilter');d.hObs=document.getElementById('historyObservationFilter');
d.sendReportModal=document.getElementById('sendReportModal');d.sendId=document.getElementById('sendReportId');d.sendChannel=document.getElementById('sendChannel');
d.sendRecipient=document.getElementById('sendRecipient');d.sendSubject=document.getElementById('sendSubject');d.sendMessage=document.getElementById('sendMessage');
d.sendNow=document.getElementById('sendReportNowBtn');
}
function bind(){
d.farm.addEventListener('change',function(){refreshFields();onFieldContextChanged();});
d.field.addEventListener('change',function(){syncFarmByField();onFieldContextChanged();});
[d.cycle,d.type].forEach(function(el){el.addEventListener('change',updateSummary);});
d.genBtn.addEventListener('click',generateReport);
d.reportsBody.addEventListener('click',onReportAction);
if(d.hFarm){d.hFarm.addEventListener('change',function(){refreshHistoryFields();refreshHistoryCycles();renderReports();});}
if(d.hField){d.hField.addEventListener('change',function(){refreshHistoryCycles();renderReports();});}
[d.hCycle,d.hType].forEach(function(el){if(el)el.addEventListener('change',renderReports);});
if(d.hObs){d.hObs.addEventListener('input',renderReports);}
d.sendChannel.addEventListener('change',onChannelChange);
d.sendNow.addEventListener('click',sendReport);
}
async function loadAll(){
try{
// CycleService.getAll() e VisitService.getAll() NAO entram aqui: esses metodos
// nao existem (o backend so tem /fields/{id}/cycles e /fields/{id}/visits) e
// lancavam TypeError SINCRONO ao montar este array, antes de qualquer rede — o
// catch abaixo virava "Falha no Carregamento" e a tela nao carregava nada.
// Safras e visitas passam a vir por talhao, sob demanda.
var r=await Promise.all([ProducerService.getAll(),PropertyService.getAll(),FieldService.getAll(),OperationService.getAll(),ReportService.getAll()]);
state.producers=arr(r[0]);state.properties=arr(r[1]);state.fields=arr(r[2]);state.operations=arr(r[3]);state.reports=arr(r[4]);state.cycles=[];state.visits=[];state.sends=[];
await loadCyclesForReports();
fillFarmSelects();refreshFields();refreshCycles();refreshHistoryFilters();updateSummary();renderReports();
}catch(e){console.error('Erro ao carregar relatórios',e);NotificationSystem.error('Não foi possível carregar a central de relatórios.','Falha no Carregamento');}
}
function arr(v){return Array.isArray(v)?v:[];}
function fillFarmSelects(){
var props=state.properties.slice().sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.farm,props,'id',function(p){var pr=getProducer(p.producerId);return p.name+' - '+txt(pr?pr.name:'Produtor');},'Selecione a fazenda');
if(d.hFarm)fillSelect(d.hFarm,props,'id',function(p){return p.name;},'Todas');
}
function refreshFields(){
var pid=d.farm.value,cur=d.field.value;
var f=state.fields.filter(function(x){return pid&&sameId(x.propertyId,pid);});
fillSelect(d.field,f,'id',function(x){return x.name;},'Selecione o talhão');
d.field.disabled=!pid;
if(cur&&hasId(f,cur))d.field.value=cur;
}
// Safras e visitas so existem por talhao no backend, entao sao carregadas quando
// o talhao e escolhido — e uma vez so por talhao, para nao repetir a ida a rede a
// cada troca de campo do formulario.
var loadedFields={};
async function onFieldContextChanged(){
var fid=d.field.value;
if(fid)await loadFieldContext(fid);
refreshCycles();updateSummary();
}
async function loadFieldContext(fieldId){
if(loadedFields[fieldId])return;
try{
var r=await Promise.all([CycleService.getByField(fieldId),VisitService.getByField(fieldId)]);
state.cycles=mergeById(state.cycles,arr(r[0]));
state.visits=mergeById(state.visits,arr(r[1]));
loadedFields[fieldId]=true;
}catch(e){
// Falha aqui nao pode zerar a tela: o resto do formulario continua utilizavel
// e o PDF e montado no backend, que busca os dados por conta propria.
console.error('Erro ao carregar safras e visitas do talhão',e);
NotificationSystem.warning('Não foi possível carregar safras e visitas deste talhão.','Dados Incompletos');
}
}
// A coluna "Safra" do historico resolve o nome com getCycle(r.cycleId) contra
// state.cycles — que passou a ser carregado sob demanda, por talhao. Sem isto a
// coluna cai em "Nao aplicavel" mesmo com cycle_id gravado no banco, porque na
// hora de renderizar a lista nenhuma safra esta em memoria ainda.
// Busca pelos talhoes DISTINTOS que aparecem no historico: o custo escala com o
// numero de talhoes, nao com o numero de relatorios.
async function loadCyclesForReports(){
var seen={},fieldIds=[];
state.reports.forEach(function(r){
if(r.fieldId===null||r.fieldId===undefined||seen[r.fieldId])return;
seen[r.fieldId]=true;fieldIds.push(r.fieldId);
});
if(!fieldIds.length)return;
// .catch por talhao: um talhao que falha nao pode zerar a coluna dos outros.
var results=await Promise.all(fieldIds.map(function(id){
return CycleService.getByField(id).catch(function(e){
console.error('Erro ao carregar safras do talhão '+id,e);return [];
});
}));
results.forEach(function(cs){state.cycles=mergeById(state.cycles,arr(cs));});
}
function mergeById(current,incoming){
var seen={};
current.forEach(function(x){seen[x.id]=true;});
return current.concat(incoming.filter(function(x){return !seen[x.id];}));
}
function refreshCycles(){
var fid=d.field.value,cur=d.cycle.value;
var c=state.cycles.filter(function(x){return sameId(x.fieldId,fid);}).sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.cycle,c,'id',function(x){return x.name;},c.length?'Selecione a safra':'Não aplicável');
d.cycle.disabled=!fid||!c.length;
if(cur&&hasId(c,cur))d.cycle.value=cur;else if(c.length===1)d.cycle.value=c[0].id;
}
function refreshHistoryFilters(){refreshHistoryFields();refreshHistoryCycles();}
function refreshHistoryFields(){
if(!d.hField)return;
var pid=d.hFarm.value,cur=d.hField.value;
var f=state.fields.filter(function(x){return !pid||sameId(x.propertyId,pid);}).sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.hField,f,'id',function(x){return x.name;},'Todos');
if(cur&&hasId(f,cur))d.hField.value=cur;
}
function refreshHistoryCycles(){
if(!d.hCycle)return;
var selectedField=d.hField?d.hField.value:'';
var selectedFarm=d.hFarm?d.hFarm.value:'';
var current=d.hCycle.value;
var cycles=state.cycles.filter(function(c){
if(selectedField)return sameId(c.fieldId,selectedField);
if(selectedFarm){
var field=getField(c.fieldId);
return field&&sameId(field.propertyId,selectedFarm);
}
return true;
}).sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.hCycle,cycles,'id',function(x){return x.name;},'Todas');
if(current&&hasId(cycles,current))d.hCycle.value=current;
}
function fillSelect(el,items,key,labelFn,placeholder){
var h='<option value="">'+esc(placeholder)+'</option>';
for(var i=0;i<items.length;i++)h+='<option value="'+esc(String(items[i][key]))+'">'+esc(labelFn(items[i]))+'</option>';
el.innerHTML=h;
}
function updateSummary(){
var p=getProperty(d.farm.value),f=getField(d.field.value),c=getCycle(d.cycle.value),pr=p?getProducer(p.producerId):null;
if(!p||!f||!pr){d.summary.textContent='Selecione fazenda, talhão e tipo de relatório para carregar automaticamente os dados de produtor, visitas e manejos.';return;}
var visits=filterVisits(f.id,c?c.id:''),ops=filterOps(f.id,c?c.id:'');
d.summary.innerHTML='<div><strong>Produtor:</strong> '+esc(txt(pr.name))+'</div><div><strong>Fazenda:</strong> '+esc(txt(p.name))+'</div><div><strong>Talhão:</strong> '+esc(txt(f.name))+'</div><div><strong>Safra:</strong> '+esc(txt(c?c.name:'Não aplicável'))+'</div><div><strong>Tipo:</strong> '+esc(reportTypeLabel(d.type.value)||'Não selecionado')+'</div><div><strong>Base carregada:</strong> '+visits.length+' visitas e '+ops.length+' manejos.</div>';
}
function syncFarmByField(){var f=getField(d.field.value);if(!f)return;var p=getProperty(f.propertyId);if(p)d.farm.value=p.id;}
function validate(){
var fid=d.field.value,cid=d.cycle.value,cycles=state.cycles.filter(function(x){return sameId(x.fieldId,fid);});
if(!d.farm.value)return{ok:false,t:'Campos Obrigatórios',m:'Selecione a fazenda antes de gerar o relatório.'};
if(!fid)return{ok:false,t:'Talhão Obrigatório',m:'Selecione o talhão antes de gerar o relatório.'};
if(!d.type.value)return{ok:false,t:'Tipo Obrigatório',m:'Selecione o tipo de relatório para continuar.'};
if(cycles.length&&!cid)return{ok:false,t:'Safra Obrigatória',m:'Selecione a safra aplicável para este talhão.'};
return{ok:true};
}
function snapshot(){
var p=getProperty(d.farm.value),f=getField(d.field.value),c=getCycle(d.cycle.value),pr=p?getProducer(p.producerId):null;
if(!p||!f||!pr||!d.type.value)return null;
return{type:d.type.value,typeLabel:reportTypeLabel(d.type.value),property:p,field:f,cycle:c,producer:pr,visits:filterVisits(f.id,c?c.id:''),operations:filterOps(f.id,c?c.id:''),createdAt:new Date().toISOString()};
}
// O PDF passa a nascer no backend, com um layout so e os dados vindos direto do
// banco. Antes ele era montado aqui com jsPDF, e existiam dois geradores
// independentes — browser e servidor — divergindo em silencio.
async function generateReport(){
var v=validate();if(!v.ok){NotificationSystem.warning(v.m,v.t);return;}
var s=snapshot();if(!s){NotificationSystem.error('Não foi possível consolidar os dados do relatório.','Falha na Geração');return;}
setGen(true);
try{
await ReportService.generate({
farmId:Number(s.property.id),
fieldIds:[Number(s.field.id)],
cycleId:s.cycle?Number(s.cycle.id):null,
type:s.type,
useAi:!!(d.useAi&&d.useAi.checked)
});
// Sem download automatico: o PDF ja foi arquivado no servidor e a linha nova
// aparece na lista abaixo, de onde da para visualizar ou baixar.
state.reports=arr(await ReportService.getAll());await loadCyclesForReports();refreshHistoryFilters();renderReports();
NotificationSystem.success('Relatório gerado e salvo. Use "Visualizar" na lista abaixo.','Relatório Pronto');
}catch(e){console.error('Erro ao gerar relatório',e);NotificationSystem.error(e.message||'Não foi possível gerar o relatório.','Falha na Geração');}
finally{setGen(false);}
}
function downloadBlob(blob,name){
var url=URL.createObjectURL(blob),a=document.createElement('a');
a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
URL.revokeObjectURL(url);
}
function setGen(on){d.genBtn.disabled=on;d.spin.classList.toggle('d-none',!on);d.genTxt.textContent=on?'Gerando...':'Gerar PDF';}
function onReportAction(e){
var b=e.target.closest('[data-action]');if(!b)return;var id=b.getAttribute('data-id'),a=b.getAttribute('data-action'),r=getReport(id);if(!r)return;
if(a==='preview')previewReport(r);if(a==='download')download(r);if(a==='resend')openSend(r);
}
// O PDF vem do endpoint autenticado, nao de um data URI no payload da listagem:
// mandar o arquivo inteiro em base64 dentro do JSON faria a lista de 50
// relatorios pesar dezenas de MB.
async function download(r){
try{
var blob=await ReportService.getPdf(r.id);
downloadBlob(blob,r.fileName||'relatorio.pdf');
NotificationSystem.success('Download iniciado com sucesso.','Arquivo Pronto');
}catch(e){console.error('Erro ao baixar relatório',e);NotificationSystem.error(e.message||'Não foi possível baixar o relatório.','Falha no Download');}
}

// ===== PREVIEW DO RELATORIO =====
// Mesmo desenho do preview do laudo de solo: o PDF e buscado como Blob e exibido
// por um blob: URL. Aqui isso e obrigatorio por dois motivos somados — o
// endpoint exige Bearer (URL crua nao carrega o header) e o Spring responde
// X-Frame-Options: DENY, que impediria o iframe de renderizar a resposta.
var pdfPreviewModal=null;
var pdfPreviewState={objectUrl:'',requestId:0,report:null};

function previewReport(r){
var modalEl=document.getElementById('reportPdfModal'),frame=document.getElementById('reportPdfFrame');
if(!modalEl||!frame)return;
pdfPreviewState.report=r;
var title=document.getElementById('reportPdfTitle');
if(title)title.textContent=r.fileName||'Relatório';
if(!pdfPreviewModal){pdfPreviewModal=new bootstrap.Modal(modalEl);bindPdfPreviewControls(modalEl,frame);}
pdfPreviewModal.show();
loadPdfPreview(r,frame);
}
async function loadPdfPreview(r,frame){
// Invalida requisicao em voo: abrir um relatorio e depois outro poderia fazer a
// resposta antiga chegar por ultimo e exibir o PDF errado sob o titulo certo.
var requestId=++pdfPreviewState.requestId;
setPdfPreviewState('loading',frame);
releasePdfObjectUrl(frame);
try{
var blob=await ReportService.getPdf(r.id);
if(requestId!==pdfPreviewState.requestId)return;
pdfPreviewState.objectUrl=URL.createObjectURL(blob);
frame.src=pdfPreviewState.objectUrl;
setPdfPreviewState('ready',frame);
}catch(e){
if(requestId!==pdfPreviewState.requestId)return;
console.error('Erro ao abrir preview do relatório',e);
setPdfPreviewState('error',frame);
}
}
function setPdfPreviewState(st,frame){
var loading=document.getElementById('reportPdfLoading'),error=document.getElementById('reportPdfError');
if(loading)loading.classList.toggle('d-none',st!=='loading');
if(error)error.classList.toggle('d-none',st!=='error');
if(frame)frame.classList.toggle('d-none',st!=='ready');
}
function releasePdfObjectUrl(frame){
if(!pdfPreviewState.objectUrl)return;
if(frame)frame.src='about:blank';
URL.revokeObjectURL(pdfPreviewState.objectUrl);
pdfPreviewState.objectUrl='';
}
function bindPdfPreviewControls(modalEl,frame){
modalEl.addEventListener('hidden.bs.modal',function(){
pdfPreviewState.requestId++;releasePdfObjectUrl(frame);frame.src='about:blank';
});
var dl=document.getElementById('reportPdfDownloadBtn');
if(dl)dl.addEventListener('click',function(){if(pdfPreviewState.report)download(pdfPreviewState.report);});
}
function openSend(r){
var p=getProducer(r.producerId),f=getField(r.fieldId),prop=getProperty(r.propertyId);
d.sendId.value=r.id;d.sendChannel.value='whatsapp';d.sendRecipient.value=p&&p.phone?p.phone:'';d.sendSubject.value=reportTypeLabel(r.type)+' - '+txt(f?f.name:'Talhão');
d.sendMessage.value='Olá '+txt(p?p.name:'Produtor')+', segue o relatório referente ao Talhão '+txt(f?f.name:'Talhão')+' da Fazenda '+txt(prop?prop.name:'Fazenda')+'.';
sendModal.show();
}
function onChannelChange(){var r=getReport(d.sendId.value);if(!r)return;var p=getProducer(r.producerId);d.sendRecipient.value=(d.sendChannel.value==='email')?txt(p&&p.email?p.email:''):txt(p&&p.phone?p.phone:'');}
async function sendReport(){
var r=getReport(d.sendId.value);if(!r){NotificationSystem.error('Relatório não encontrado para envio.','Erro no Envio');return;}
var ch=d.sendChannel.value,to=d.sendRecipient.value.trim(),sub=d.sendSubject.value.trim(),msg=d.sendMessage.value.trim();
if(!to){NotificationSystem.warning('Informe o destinatário antes de enviar.','Destinatário Obrigatório');return;}
if(!msg){NotificationSystem.warning('Informe uma mensagem para o envio.','Mensagem Obrigatória');return;}
try{
if(ch==='whatsapp'){var phone=to.replace(/\D/g,'');if(!phone)throw new Error('Telefone inválido');window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(msg),'_blank');}
else{window.location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(sub||'Relatório SafraLogic')+'&body='+encodeURIComponent(msg);}
await logSend(r,ch,to,sub,msg,'enviado');
sendModal.hide();NotificationSystem.success('Relatório enviado com sucesso.','Envio Confirmado');
}catch(err){console.error('Erro ao enviar',err);await logSend(r,ch,to,sub,msg,'falha');NotificationSystem.error('Não foi possível concluir o envio deste relatório.','Falha no Envio');}
}
function logSend(r,ch,to,sub,msg,status){return ReportService.createSend(r.id,{reportType:r.type,fieldId:r.fieldId,propertyId:r.propertyId,cycleId:r.cycleId||null,recipient:to,channel:ch,status:status,message:msg,subject:sub,sentAt:new Date().toISOString(),sentBy:'Ricardo Silva'});}
function renderReports(){
var rs=filterReports(state.reports).sort(function(a,b){return txt(b.createdAt).localeCompare(txt(a.createdAt));});
var hasFilters=(d.hFarm&&d.hFarm.value)||(d.hField&&d.hField.value)||(d.hCycle&&d.hCycle.value)||(d.hType&&d.hType.value)||(d.hObs&&txt(d.hObs.value).trim());
var emptyText=d.reportsEmpty?d.reportsEmpty.querySelector('p'):null;
if(emptyText)emptyText.textContent=hasFilters?'Nenhum relatório encontrado para os filtros atuais.':'Nenhum relatório gerado até o momento.';
d.reportsCount.textContent=rs.length+' relatórios';d.reportsEmpty.classList.toggle('d-none',rs.length>0);if(!rs.length){d.reportsBody.innerHTML='';return;}
var h=[];for(var i=0;i<rs.length;i++){var r=rs[i],f=getField(r.fieldId),c=getCycle(r.cycleId);
h.push('<tr><td class="ps-4 small">'+esc(fmtDT(r.createdAt))+'</td><td class="small">'+esc(reportTypeLabel(r.type))+'</td><td class="small">'+esc(txt(f?f.name:'-'))+'</td><td class="small">'+esc(txt(c?c.name:'Não aplicável'))+'</td><td class="small">'+esc(txt(r.generatedBy||'-'))+'</td><td class="text-end pe-4"><button type="button" class="btn btn-sm btn-outline-secondary me-2" data-action="preview" data-id="'+esc(String(r.id))+'"><i class="fas fa-eye me-1"></i>Visualizar</button><button type="button" class="btn btn-sm btn-outline-primary me-2" data-action="download" data-id="'+esc(String(r.id))+'"><i class="fas fa-download me-1"></i>Download</button><button type="button" class="btn btn-sm btn-outline-success" data-action="resend" data-id="'+esc(String(r.id))+'"><i class="fas fa-paper-plane me-1"></i>Reenviar</button></td></tr>');
}
d.reportsBody.innerHTML=h.join('');
}
function filterReports(list){
var farm=d.hFarm?d.hFarm.value:'';var field=d.hField?d.hField.value:'';var cycle=d.hCycle?d.hCycle.value:'';var type=d.hType?d.hType.value:'';var obs=txt(d.hObs?d.hObs.value:'').trim().toLowerCase();
return list.filter(function(r){
if(farm&&!sameId(r.propertyId,farm))return false;
if(field&&!sameId(r.fieldId,field))return false;
if(cycle&&txt(r.cycleId)!==cycle)return false;
if(type&&r.type!==type)return false;
if(obs){
var note=txt((r.summary&&r.summary.note)||r.observation||'').toLowerCase();
if(note.indexOf(obs)===-1)return false;
}
return true;
});
}
function filterVisits(fid,cid){return state.visits.filter(function(v){if(!sameId(v.fieldId,fid))return false;return !cid||sameId(v.cycleId,cid);});}
function filterOps(fid,cid){return state.operations.filter(function(o){if(!sameId(o.fieldId,fid))return false;return !cid||sameId(o.cycleId,cid);});}
function reportTypeLabel(t){if(t==='visit')return 'Relatório de Visita Técnica';if(t==='management')return 'Relatório de Manejo';if(t==='full-season')return 'Relatório de Safra Completa';return 'Tipo não informado';}
// IDs chegam como NUMBER no JSON (Long do Java) e como STRING no .value de um
// <select>. Comparar com === nunca casa, e o filtro devolve lista vazia sem erro
// nenhum — o talhao existe, some do select, e nada no console avisa.
function sameId(a,b){return a!==null&&a!==undefined&&b!==null&&b!==undefined&&String(a)===String(b);}
function getProducer(id){for(var i=0;i<state.producers.length;i++)if(sameId(state.producers[i].id,id))return state.producers[i];return null;}
function getProperty(id){for(var i=0;i<state.properties.length;i++)if(sameId(state.properties[i].id,id))return state.properties[i];return null;}
function getField(id){for(var i=0;i<state.fields.length;i++)if(sameId(state.fields[i].id,id))return state.fields[i];return null;}
function getCycle(id){if(!id)return null;for(var i=0;i<state.cycles.length;i++)if(sameId(state.cycles[i].id,id))return state.cycles[i];return null;}
function getReport(id){for(var i=0;i<state.reports.length;i++)if(sameId(state.reports[i].id,id))return state.reports[i];return null;}
function hasId(items,id){for(var i=0;i<items.length;i++)if(sameId(items[i].id,id))return true;return false;}
function fmt(v){if(!v)return '-';var d0=new Date(v);if(isNaN(d0.getTime()))return txt(v).substring(0,10);return String(d0.getDate()).padStart(2,'0')+'/'+String(d0.getMonth()+1).padStart(2,'0')+'/'+d0.getFullYear();}
function fmtDT(v){if(!v)return '-';var d0=new Date(v);if(isNaN(d0.getTime()))return txt(v);return String(d0.getDate()).padStart(2,'0')+'/'+String(d0.getMonth()+1).padStart(2,'0')+'/'+d0.getFullYear()+' '+String(d0.getHours()).padStart(2,'0')+':'+String(d0.getMinutes()).padStart(2,'0');}
function period(s,e){if(!s||!e)return 'Não definido';return fmt(s)+' até '+fmt(e);}
function txt(v){return v===null||v===undefined?'':String(v);}
function cap(v){var t=txt(v);return t?t.charAt(0).toUpperCase()+t.slice(1):'';}
function esc(t){return txt(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');}
return{init:init};
})();
document.addEventListener('DOMContentLoaded',ReportsController.init);

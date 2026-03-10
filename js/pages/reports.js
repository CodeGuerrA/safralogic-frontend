var ReportsController=(function(){'use strict';
var state={producers:[],properties:[],fields:[],cycles:[],visits:[],operations:[],reports:[],sends:[]};
var d={},sendModal=null;
function init(){cacheDom();bind();sendModal=new bootstrap.Modal(d.sendReportModal);loadAll();}
function cacheDom(){
d.farm=document.getElementById('reportFarmSelect');d.field=document.getElementById('reportFieldSelect');d.cycle=document.getElementById('reportCycleSelect');
d.type=document.getElementById('reportTypeSelect');d.start=document.getElementById('reportPeriodStart');d.end=document.getElementById('reportPeriodEnd');
d.obs=document.getElementById('reportObservation');d.summary=document.getElementById('selectedContextSummary');
d.genBtn=document.getElementById('generateReportBtn');d.genTxt=document.getElementById('generateReportBtnText');d.spin=document.getElementById('generateReportSpinner');
d.reportsBody=document.getElementById('reportsTableBody');d.reportsEmpty=document.getElementById('reportsEmptyState');d.reportsCount=document.getElementById('reportsCountLabel');
d.hFarm=document.getElementById('historyFarmFilter');d.hField=document.getElementById('historyFieldFilter');d.hCycle=document.getElementById('historyCycleFilter');
d.hType=document.getElementById('historyTypeFilter');d.hStart=document.getElementById('historyPeriodStart');d.hEnd=document.getElementById('historyPeriodEnd');
d.sendBody=document.getElementById('sendHistoryTableBody');d.sendEmpty=document.getElementById('sendHistoryEmptyState');d.sendCount=document.getElementById('sendHistoryCountLabel');
d.sendReportModal=document.getElementById('sendReportModal');d.sendId=document.getElementById('sendReportId');d.sendChannel=document.getElementById('sendChannel');
d.sendRecipient=document.getElementById('sendRecipient');d.sendSubject=document.getElementById('sendSubject');d.sendMessage=document.getElementById('sendMessage');
d.sendNow=document.getElementById('sendReportNowBtn');
}
function bind(){
d.farm.addEventListener('change',function(){refreshFields();refreshCycles();updateSummary();});
d.field.addEventListener('change',function(){syncFarmByField();refreshCycles();updateSummary();});
[d.cycle,d.type,d.start,d.end].forEach(function(el){el.addEventListener('change',updateSummary);});
d.genBtn.addEventListener('click',generateReport);
d.reportsBody.addEventListener('click',onReportAction);
d.hFarm.addEventListener('change',function(){refreshHistoryFields();renderSends();});
[d.hField,d.hCycle,d.hType,d.hStart,d.hEnd].forEach(function(el){el.addEventListener('change',renderSends);});
d.sendChannel.addEventListener('change',onChannelChange);
d.sendNow.addEventListener('click',sendReport);
}
async function loadAll(){
try{
var r=await Promise.all([ProducerService.getAll(),PropertyService.getAll(),FieldService.getAll(),CycleService.getAll(),VisitService.getAll(),OperationService.getAll(),ReportService.getAll(),ReportService.getAllSends()]);
state.producers=arr(r[0]);state.properties=arr(r[1]);state.fields=arr(r[2]);state.cycles=arr(r[3]);state.visits=arr(r[4]);state.operations=arr(r[5]);state.reports=arr(r[6]);state.sends=arr(r[7]);
fillFarmSelects();refreshFields();refreshCycles();refreshHistoryFilters();updateSummary();renderReports();renderSends();
}catch(e){console.error('Erro ao carregar relatorios',e);NotificationSystem.error('Nao foi possivel carregar a central de relatorios.','Falha no Carregamento');}
}
function arr(v){return Array.isArray(v)?v:[];}
function fillFarmSelects(){
var props=state.properties.slice().sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.farm,props,'id',function(p){var pr=getProducer(p.producerId);return p.name+' - '+txt(pr?pr.name:'Produtor');},'Selecione a fazenda');
fillSelect(d.hFarm,props,'id',function(p){return p.name;},'Todas');
}
function refreshFields(){
var pid=d.farm.value,cur=d.field.value;
var f=state.fields.filter(function(x){return pid&&x.propertyId===pid;});
fillSelect(d.field,f,'id',function(x){return x.name;},'Selecione o talhao');
d.field.disabled=!pid;
if(cur&&hasId(f,cur))d.field.value=cur;
}
function refreshCycles(){
var fid=d.field.value,cur=d.cycle.value;
var c=state.cycles.filter(function(x){return x.fieldId===fid;}).sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.cycle,c,'id',function(x){return x.name;},c.length?'Selecione a safra':'Nao aplicavel');
d.cycle.disabled=!fid||!c.length;
if(cur&&hasId(c,cur))d.cycle.value=cur;else if(c.length===1)d.cycle.value=c[0].id;
}
function refreshHistoryFilters(){refreshHistoryFields();var c=state.cycles.slice().sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});fillSelect(d.hCycle,c,'id',function(x){return x.name;},'Todas');}
function refreshHistoryFields(){
var pid=d.hFarm.value,cur=d.hField.value;
var f=state.fields.filter(function(x){return !pid||x.propertyId===pid;}).sort(function(a,b){return txt(a.name).localeCompare(txt(b.name));});
fillSelect(d.hField,f,'id',function(x){return x.name;},'Todos');
if(cur&&hasId(f,cur))d.hField.value=cur;
}
function fillSelect(el,items,key,labelFn,placeholder){
var h='<option value="">'+esc(placeholder)+'</option>';
for(var i=0;i<items.length;i++)h+='<option value="'+esc(String(items[i][key]))+'">'+esc(labelFn(items[i]))+'</option>';
el.innerHTML=h;
}
function updateSummary(){
var p=getProperty(d.farm.value),f=getField(d.field.value),c=getCycle(d.cycle.value),pr=p?getProducer(p.producerId):null;
if(!p||!f||!pr){d.summary.textContent='Selecione fazenda, talhao e tipo de relatorio para carregar automaticamente os dados de produtor, visitas e manejos.';return;}
var visits=filterVisits(f.id,c?c.id:'',d.start.value,d.end.value),ops=filterOps(f.id,c?c.id:'',d.start.value,d.end.value);
d.summary.innerHTML='<div><strong>Produtor:</strong> '+esc(txt(pr.name))+'</div><div><strong>Fazenda:</strong> '+esc(txt(p.name))+'</div><div><strong>Talhao:</strong> '+esc(txt(f.name))+'</div><div><strong>Safra:</strong> '+esc(txt(c?c.name:'Nao aplicavel'))+'</div><div><strong>Tipo:</strong> '+esc(reportTypeLabel(d.type.value)||'Nao selecionado')+'</div><div><strong>Base carregada:</strong> '+visits.length+' visitas e '+ops.length+' manejos.</div>';
}
function syncFarmByField(){var f=getField(d.field.value);if(!f)return;var p=getProperty(f.propertyId);if(p)d.farm.value=p.id;}
function validate(){
var fid=d.field.value,cid=d.cycle.value,s=d.start.value,e=d.end.value,cycles=state.cycles.filter(function(x){return x.fieldId===fid;});
if(!d.farm.value)return{ok:false,t:'Campos Obrigatorios',m:'Selecione a fazenda antes de gerar o relatorio.'};
if(!fid)return{ok:false,t:'Talhao Obrigatorio',m:'Selecione o talhao antes de gerar o relatorio.'};
if(!d.type.value)return{ok:false,t:'Tipo Obrigatorio',m:'Selecione o tipo de relatorio para continuar.'};
if(cycles.length&&!cid)return{ok:false,t:'Safra Obrigatoria',m:'Selecione a safra aplicavel para este talhao.'};
if((s&&!e)||(!s&&e))return{ok:false,t:'Periodo Incompleto',m:'Informe periodo inicial e final para aplicar o filtro.'};
if(s&&e&&s>e)return{ok:false,t:'Periodo Invalido',m:'A data inicial nao pode ser maior que a data final.'};
return{ok:true};
}
function snapshot(){
var p=getProperty(d.farm.value),f=getField(d.field.value),c=getCycle(d.cycle.value),pr=p?getProducer(p.producerId):null;
if(!p||!f||!pr||!d.type.value)return null;
return{type:d.type.value,typeLabel:reportTypeLabel(d.type.value),property:p,field:f,cycle:c,producer:pr,periodStart:d.start.value,periodEnd:d.end.value,visits:filterVisits(f.id,c?c.id:'',d.start.value,d.end.value),operations:filterOps(f.id,c?c.id:'',d.start.value,d.end.value),observation:d.obs.value.trim(),createdAt:new Date().toISOString(),generatedBy:'Ricardo Silva'};
}
async function generateReport(){
var v=validate();if(!v.ok){NotificationSystem.warning(v.m,v.t);return;}
if(!window.jspdf||!window.jspdf.jsPDF){NotificationSystem.error('Biblioteca de PDF indisponivel.','Falha na Geracao');return;}
var s=snapshot();if(!s){NotificationSystem.error('Nao foi possivel consolidar os dados do relatorio.','Falha na Geracao');return;}
setGen(true);
try{
var doc=buildPdf(s),payload={type:s.type,fieldId:s.field.id,propertyId:s.property.id,producerId:s.producer.id,cycleId:s.cycle?s.cycle.id:null,periodStart:s.periodStart||null,periodEnd:s.periodEnd||null,generatedBy:s.generatedBy,createdAt:s.createdAt,fileName:fileName(s),fileData:doc.output('datauristring'),summary:{visits:s.visits.length,operations:s.operations.length,note:s.observation||''}};
await ReportService.create(payload);state.reports=arr(await ReportService.getAll());renderReports();NotificationSystem.success('Relatorio gerado e armazenado com sucesso.','PDF Gerado');
}catch(e){console.error('Erro ao gerar PDF',e);NotificationSystem.error('Nao foi possivel gerar o PDF deste relatorio.','Erro na Geracao');}
finally{setGen(false);}
}
function setGen(on){d.genBtn.disabled=on;d.spin.classList.toggle('d-none',!on);d.genTxt.textContent=on?'Gerando...':'Gerar PDF';}
function buildPdf(s){
var jsPDF=window.jspdf.jsPDF,doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4'}),y=header(doc,s,false);
y=sectionIdentity(doc,s,y);y=sectionSummary(doc,s,y);
if(s.type==='visit')y=sectionVisits(doc,s,y);else if(s.type==='management')y=sectionOps(doc,s,y);else y=sectionFull(doc,s,y);
if(s.observation){y=newPage(doc,y,20,s);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.text('Observacao adicional',14,y);y+=6;doc.setFont('helvetica','normal');doc.setFontSize(9);y=wrapped(doc,'Observacao: '+s.observation,16,y,178,4.6,s);}
footerAll(doc,s);return doc;
}
function header(doc,s,cont){
doc.setFillColor(25,135,84);doc.rect(0,0,210,30,'F');doc.setFillColor(255,255,255);doc.circle(18,15,6,'F');
doc.setTextColor(25,135,84);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text('SL',14.8,17);
doc.setTextColor(255,255,255);doc.setFontSize(14);doc.text('SafraLogic - Relatorio Tecnico',30,13);
doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text('Consultoria Agronomica | Documento Institucional',30,19);doc.text('Gerado em: '+fmtDT(s.createdAt),30,24);
if(cont){doc.setFont('helvetica','italic');doc.text('Continuacao do relatorio',155,24);}
return 38;
}
function sectionIdentity(doc,s,y){
y=newPage(doc,y,36,s);doc.setDrawColor(222,226,230);doc.setFillColor(248,249,250);doc.roundedRect(12,y-5,186,30,2,2,'FD');
doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(33,37,41);doc.text('Identificacao',16,y+1);
doc.setFont('helvetica','normal');doc.setFontSize(9);
doc.text('Produtor: '+txt(s.producer.name),16,y+8);doc.text('Fazenda: '+txt(s.property.name),16,y+14);doc.text('Talhao: '+txt(s.field.name),16,y+20);
doc.text('Tipo: '+s.typeLabel,108,y+8);doc.text('Safra: '+txt(s.cycle?s.cycle.name:'Nao aplicavel'),108,y+14);doc.text('Periodo: '+period(s.periodStart,s.periodEnd),108,y+20);
return y+33;
}
function sectionSummary(doc,s,y){
y=newPage(doc,y,26,s);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(33,37,41);doc.text('Resumo Executivo',14,y);y+=6;
doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(73,80,87);
var lines=['- Visitas tecnicas consideradas: '+s.visits.length,'- Manejos considerados: '+s.operations.length,'- Responsavel: '+txt(s.generatedBy),'- Documento apto para envio via WhatsApp e E-mail.'];
for(var i=0;i<lines.length;i++){y=newPage(doc,y,8,s);doc.text(lines[i],16,y);y+=4.8;}
return y+2;
}
function sectionVisits(doc,s,y){
y=newPage(doc,y,12,s);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(33,37,41);doc.text('Relatorio de Visitas Tecnicas',14,y);y+=6;
var visits=s.visits.slice().sort(function(a,b){return txt(b.date).localeCompare(txt(a.date));});
if(!visits.length){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(108,117,125);doc.text('Nenhuma visita encontrada para os filtros selecionados.',16,y);return y+6;}
for(var i=0;i<visits.length;i++){var v=visits[i];y=newPage(doc,y,28,s);y=block(doc,'Visita: '+txt(v.title||('Registro '+(i+1))),y);
doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(73,80,87);doc.text('Data: '+fmt(v.date),16,y);doc.text('Diagnostico: '+txt(v.diagnostico||'Nao informado'),108,y);y+=5;
var ds=arr(v.diagnosticos).map(function(x){return txt(x.nome)+' ('+txt(x.nivel||'-')+')';}).join('; ');doc.text('Diagnosticos tecnicos: '+(ds||'Sem diagnosticos registrados'),16,y);y+=5;
y=wrapped(doc,'Observacoes: '+txt(v.atividades||'Sem observacoes.'),16,y,178,4.5,s);y=wrapped(doc,'Proximas etapas: '+txt(v.proximasEtapas||'Nao informado.'),16,y,178,4.5,s);
var photos=arr(v.photos||v.fotos);if(!photos.length){y=newPage(doc,y,8,s);doc.text('Fotos com legenda: sem fotos registradas.',16,y);y+=5;}else{y=newPage(doc,y,8,s);doc.text('Fotos com carimbo de data/hora:',16,y);y+=5;
for(var p=0;p<photos.length;p++){var ph=photos[p],legend=(typeof ph==='string')?ph:txt(ph.legenda||ph.caption||'Foto sem legenda'),stamp=fmtDT((typeof ph==='object'?(ph.dataHora||ph.createdAt):'')||v.date||s.createdAt);y=newPage(doc,y,8,s);doc.text('- '+legend+' | Carimbo: '+stamp,18,y);y+=4.3;}}y+=2;}
return y;
}
function sectionOps(doc,s,y){
y=newPage(doc,y,12,s);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(33,37,41);doc.text('Relatorio de Manejos',14,y);y+=6;
var ops=s.operations.slice().sort(function(a,b){return txt(b.date).localeCompare(txt(a.date));});
if(!ops.length){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(108,117,125);doc.text('Nenhum manejo encontrado para os filtros selecionados.',16,y);return y+6;}
for(var i=0;i<ops.length;i++){var o=ops[i];y=newPage(doc,y,22,s);y=block(doc,'Manejo: '+txt(o.tipo||('Registro '+(i+1))),y);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(73,80,87);
doc.text('Data: '+fmt(o.date),16,y);doc.text('Produto: '+txt(o.produto||'-'),108,y);y+=5;doc.text('Dosagem: '+txt(o.dosagem||'-'),16,y);doc.text('Carencia: '+txt(o.carenciaDias||'-')+' dias',108,y);y+=5;doc.text('Operador: '+txt(o.operador||'-'),16,y);doc.text('Equipamento: '+txt(o.equipamento||'-'),108,y);y+=7;}
return y;
}
function sectionFull(doc,s,y){
y=newPage(doc,y,12,s);doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(33,37,41);doc.text('Relatorio de Safra Completa',14,y);y+=6;
var tl=[];for(var i=0;i<s.visits.length;i++)tl.push({date:s.visits[i].date,label:'Visita Tecnica',detail:txt(s.visits[i].title||'Visita sem titulo')});for(var j=0;j<s.operations.length;j++)tl.push({date:s.operations[j].date,label:'Manejo',detail:txt(s.operations[j].tipo||'Manejo sem tipo')});
tl.sort(function(a,b){return txt(a.date).localeCompare(txt(b.date));});
if(!tl.length){doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(108,117,125);doc.text('Nenhum evento de safra encontrado para os filtros selecionados.',16,y);y+=6;}
else{for(var t=0;t<tl.length;t++){y=newPage(doc,y,8,s);doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(73,80,87);doc.text(fmt(tl[t].date)+' - '+tl[t].label+': '+tl[t].detail,16,y);y+=4.7;}}
y=newPage(doc,y,18,s);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.setTextColor(33,37,41);doc.text('Resultados finais',14,y);y+=5;
var harvest=s.operations.filter(function(o){return txt(o.tipo).toLowerCase().indexOf('colheita')!==-1;});var yieldF=(s.cycle&&s.cycle.yield)?s.cycle.yield:((harvest[0]&&harvest[0].estimativa)?harvest[0].estimativa:'Nao informado');
doc.setFont('helvetica','normal');doc.setFontSize(9);doc.setTextColor(73,80,87);doc.text('- Visitas tecnicas na safra: '+s.visits.length,16,y);y+=4.5;doc.text('- Manejos na safra: '+s.operations.length,16,y);y+=4.5;doc.text('- Resultado final estimado: '+txt(yieldF),16,y);y+=4.5;
return y;
}
function block(doc,title,y){doc.setFillColor(248,249,250);doc.setDrawColor(222,226,230);doc.roundedRect(14,y-4,182,6,1,1,'FD');doc.setFont('helvetica','bold');doc.setFontSize(9.5);doc.setTextColor(33,37,41);doc.text(txt(title),16,y);return y+5;}
function wrapped(doc,text,x,y,maxW,h,s){var lines=doc.splitTextToSize(txt(text),maxW);for(var i=0;i<lines.length;i++){y=newPage(doc,y,h+2,s);doc.text(lines[i],x,y);y+=h;}return y;}
function newPage(doc,y,need,s){if(y+need<=270)return y;doc.addPage();return header(doc,s,true);}
function footerAll(doc,s){var n=doc.getNumberOfPages();for(var i=1;i<=n;i++){doc.setPage(i);doc.setDrawColor(206,212,218);doc.line(12,281,198,281);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.setTextColor(108,117,125);doc.text('Assinado digitalmente por Eng. Agr. Ricardo Silva',14,286);doc.text('SafraLogic | '+fmtDT(s.createdAt),14,290);doc.text('Pagina '+i+' de '+n,170,290);}}
function fileName(s){var stamp=s.createdAt.substring(0,10).replace(/-/g,''),slug=txt(s.field.name||'talhao').toLowerCase().replace(/[^\w\s-]/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'');return 'relatorio-'+s.type+'-'+slug+'-'+stamp+'.pdf';}
function onReportAction(e){
var b=e.target.closest('[data-action]');if(!b)return;var id=b.getAttribute('data-id'),a=b.getAttribute('data-action'),r=getReport(id);if(!r)return;
if(a==='download')download(r);if(a==='resend')openSend(r);
}
function download(r){
if(!r.fileData){NotificationSystem.error('Este relatorio nao possui arquivo PDF armazenado.','Download Indisponivel');return;}
var a=document.createElement('a');a.href=r.fileData;a.download=r.fileName||'relatorio.pdf';document.body.appendChild(a);a.click();document.body.removeChild(a);NotificationSystem.success('Download iniciado com sucesso.','Arquivo Pronto');
}
function openSend(r){
var p=getProducer(r.producerId),f=getField(r.fieldId),prop=getProperty(r.propertyId);
d.sendId.value=r.id;d.sendChannel.value='whatsapp';d.sendRecipient.value=p&&p.phone?p.phone:'';d.sendSubject.value=reportTypeLabel(r.type)+' - '+txt(f?f.name:'Talhao');
d.sendMessage.value='Ola '+txt(p?p.name:'Produtor')+', segue o relatorio referente ao Talhao '+txt(f?f.name:'Talhao')+' da Fazenda '+txt(prop?prop.name:'Fazenda')+'.';
sendModal.show();
}
function onChannelChange(){var r=getReport(d.sendId.value);if(!r)return;var p=getProducer(r.producerId);d.sendRecipient.value=(d.sendChannel.value==='email')?txt(p&&p.email?p.email:''):txt(p&&p.phone?p.phone:'');}
async function sendReport(){
var r=getReport(d.sendId.value);if(!r){NotificationSystem.error('Relatorio nao encontrado para envio.','Erro no Envio');return;}
var ch=d.sendChannel.value,to=d.sendRecipient.value.trim(),sub=d.sendSubject.value.trim(),msg=d.sendMessage.value.trim();
if(!to){NotificationSystem.warning('Informe o destinatario antes de enviar.','Destinatario Obrigatorio');return;}
if(!msg){NotificationSystem.warning('Informe uma mensagem para o envio.','Mensagem Obrigatoria');return;}
try{
if(ch==='whatsapp'){var phone=to.replace(/\D/g,'');if(!phone)throw new Error('Telefone invalido');window.open('https://wa.me/'+phone+'?text='+encodeURIComponent(msg),'_blank');}
else{window.location.href='mailto:'+encodeURIComponent(to)+'?subject='+encodeURIComponent(sub||'Relatorio SafraLogic')+'&body='+encodeURIComponent(msg);}
await logSend(r,ch,to,sub,msg,'enviado');
state.sends=arr(await ReportService.getAllSends());renderSends();sendModal.hide();NotificationSystem.success('Envio registrado com sucesso no historico.','Envio Confirmado');
}catch(err){console.error('Erro ao enviar',err);await logSend(r,ch,to,sub,msg,'falha');state.sends=arr(await ReportService.getAllSends());renderSends();NotificationSystem.error('Nao foi possivel concluir o envio deste relatorio.','Falha no Envio');}
}
function logSend(r,ch,to,sub,msg,status){return ReportService.createSend(r.id,{reportType:r.type,fieldId:r.fieldId,propertyId:r.propertyId,cycleId:r.cycleId||null,recipient:to,channel:ch,status:status,message:msg,subject:sub,sentAt:new Date().toISOString(),sentBy:'Ricardo Silva'});}
function renderReports(){
var rs=state.reports.slice().sort(function(a,b){return txt(b.createdAt).localeCompare(txt(a.createdAt));});
d.reportsCount.textContent=rs.length+' relatorios';d.reportsEmpty.classList.toggle('d-none',rs.length>0);if(!rs.length){d.reportsBody.innerHTML='';return;}
var h=[];for(var i=0;i<rs.length;i++){var r=rs[i],f=getField(r.fieldId),c=getCycle(r.cycleId);
h.push('<tr><td class="ps-4 small">'+esc(fmtDT(r.createdAt))+'</td><td class="small">'+esc(reportTypeLabel(r.type))+'</td><td class="small">'+esc(txt(f?f.name:'-'))+'</td><td class="small">'+esc(txt(c?c.name:'Nao aplicavel'))+'</td><td class="small">'+esc(txt(r.generatedBy||'-'))+'</td><td class="text-end pe-4"><button type="button" class="btn btn-sm btn-outline-primary me-2" data-action="download" data-id="'+esc(String(r.id))+'"><i class="fas fa-download me-1"></i>Download</button><button type="button" class="btn btn-sm btn-outline-success" data-action="resend" data-id="'+esc(String(r.id))+'"><i class="fas fa-paper-plane me-1"></i>Reenviar</button></td></tr>');
}
d.reportsBody.innerHTML=h.join('');
}
function renderSends(){
var ss=filterSends(state.sends).sort(function(a,b){return txt(b.sentAt).localeCompare(txt(a.sentAt));});
d.sendCount.textContent=ss.length+' envios';d.sendEmpty.classList.toggle('d-none',ss.length>0);if(!ss.length){d.sendBody.innerHTML='';return;}
var h=[];for(var i=0;i<ss.length;i++){var s=ss[i],r=getReport(s.reportId),f=getField(s.fieldId||(r?r.fieldId:'')),badge=s.status==='enviado'?'text-bg-success':'text-bg-danger';
h.push('<tr><td class="ps-4 small">'+esc(fmtDT(s.sentAt))+'</td><td class="small">'+esc(s.channel==='email'?txt(s.recipient||'-'):Formatter.formatPhone(s.recipient))+'</td><td class="small">'+esc(reportTypeLabel(s.reportType||(r?r.type:'')))+'</td><td class="small">'+esc(txt(f?f.name:'-'))+'</td><td class="small">'+esc(s.channel==='email'?'E-mail':'WhatsApp')+'</td><td><span class="badge '+badge+'">'+esc(cap(s.status||'pendente'))+'</span></td></tr>');
}
d.sendBody.innerHTML=h.join('');
}
function filterSends(list){
var farm=d.hFarm.value,field=d.hField.value,cycle=d.hCycle.value,type=d.hType.value,st=d.hStart.value,en=d.hEnd.value;
return list.filter(function(s){var r=getReport(s.reportId),sp=s.propertyId||(r?r.propertyId:''),sf=s.fieldId||(r?r.fieldId:''),sc=s.cycleId||(r?r.cycleId:''),ty=s.reportType||(r?r.type:'');
if(farm&&sp!==farm)return false;if(field&&sf!==field)return false;if(cycle&&sc!==cycle)return false;if(type&&ty!==type)return false;if(!inPeriod(s.sentAt,st,en))return false;return true;});
}
function filterVisits(fid,cid,st,en){return state.visits.filter(function(v){if(v.fieldId!==fid)return false;if(cid&&v.cycleId!==cid)return false;return inPeriod(v.date,st,en);});}
function filterOps(fid,cid,st,en){return state.operations.filter(function(o){if(o.fieldId!==fid)return false;if(cid&&o.cycleId!==cid)return false;return inPeriod(o.date,st,en);});}
function inPeriod(dt,st,en){if(!dt)return true;var d0=txt(dt).substring(0,10);if(st&&d0<st)return false;if(en&&d0>en)return false;return true;}
function reportTypeLabel(t){if(t==='visit')return 'Relatorio de Visita Tecnica';if(t==='management')return 'Relatorio de Manejo';if(t==='full-season')return 'Relatorio de Safra Completa';return 'Tipo nao informado';}
function getProducer(id){for(var i=0;i<state.producers.length;i++)if(state.producers[i].id===id)return state.producers[i];return null;}
function getProperty(id){for(var i=0;i<state.properties.length;i++)if(state.properties[i].id===id)return state.properties[i];return null;}
function getField(id){for(var i=0;i<state.fields.length;i++)if(state.fields[i].id===id)return state.fields[i];return null;}
function getCycle(id){if(!id)return null;for(var i=0;i<state.cycles.length;i++)if(state.cycles[i].id===id)return state.cycles[i];return null;}
function getReport(id){for(var i=0;i<state.reports.length;i++)if(state.reports[i].id===id)return state.reports[i];return null;}
function hasId(items,id){for(var i=0;i<items.length;i++)if(items[i].id===id)return true;return false;}
function fmt(v){if(!v)return '-';var d0=new Date(v);if(isNaN(d0.getTime()))return txt(v).substring(0,10);return String(d0.getDate()).padStart(2,'0')+'/'+String(d0.getMonth()+1).padStart(2,'0')+'/'+d0.getFullYear();}
function fmtDT(v){if(!v)return '-';var d0=new Date(v);if(isNaN(d0.getTime()))return txt(v);return String(d0.getDate()).padStart(2,'0')+'/'+String(d0.getMonth()+1).padStart(2,'0')+'/'+d0.getFullYear()+' '+String(d0.getHours()).padStart(2,'0')+':'+String(d0.getMinutes()).padStart(2,'0');}
function period(s,e){if(!s||!e)return 'Nao definido';return fmt(s)+' ate '+fmt(e);}
function txt(v){return v===null||v===undefined?'':String(v);}
function cap(v){var t=txt(v);return t?t.charAt(0).toUpperCase()+t.slice(1):'';}
function esc(t){return txt(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');}
return{init:init};
})();
document.addEventListener('DOMContentLoaded',ReportsController.init);

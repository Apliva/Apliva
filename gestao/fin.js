{
const A=window.APL,$=s=>document.querySelector(s),esc=A.esc,brl=A.brl;
const brl2=n=>(+n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const CATS={entrada:['Desenvolvimento','Manutenção mensal','Entrada / sinal','Ajuste ou extra','Outro'],saida:['Hospedagem e servidores','Domínio','Banco de dados','Loja de apps (Apple/Google)','Ferramentas e assinaturas','Impostos','Marketing','Outro']};
const PLAT=['Supabase','Vercel','Netlify','GitHub','Expo','Firebase','Google Cloud','AWS','Hostinger','Registro.br','Apple Developer','Google Play Console','Outra'];
const KIT=[
 ['E-mail do projeto (Gmail)','https://accounts.google.com/signup',1,'Crie primeiro o e-mail exclusivo deste projeto.'],
 ['GitHub','https://github.com/signup?user_email={e}',1,'Código e site do app.'],
 ['Supabase','https://supabase.com/dashboard/sign-up',1,'Banco de dados e login.'],
 ['Vercel','https://vercel.com/signup',1,'Hospedagem do site ou painel.'],
 ['Registro.br','https://registro.br/',0,'Domínio .com.br.'],
 ['Expo','https://expo.dev/signup',0,'Publicar app de celular.'],
 ['Google Play Console','https://play.google.com/console/signup',0,'Loja Android.'],
 ['Apple Developer','https://developer.apple.com/programs/enroll/',0,'Loja iPhone (anual).'],
 ['Firebase','https://console.firebase.google.com/',0,'Notificações push.']];
const NFSE='https://www.nfse.gov.br/EmissorNacional/';
let L=[],R=[],C=[],Q=[],genDone=false,scope='geral',loaded=false,fTipo='',fMes='';
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const ym=s=>String(s||'').slice(0,7);
const fmtD=s=>{if(!s)return'';const [y,m,d]=s.slice(0,10).split('-');return `${d}/${m}/${y}`};
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const opts=(a,v)=>a.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('');
const pedName=id=>{const p=A.rows.find(r=>r.id===id);return p?p.empresa:''};

async function load(){
  if(!genDone&&A.rows.length){genDone=true;await gerarMensalidades()}
  const [a,b,c,d]=await Promise.all([A.SB.from('lancamentos').select('*').order('data',{ascending:false}),A.SB.from('recorrentes').select('*').order('proximo'),A.SB.from('contas_projeto').select('*').order('criado'),A.SB.from('cobrancas').select('*').order('vencimento')]);
  if(a.error||b.error||c.error||d.error){console.warn(a.error||b.error||c.error||d.error);A.toast('Não consegui carregar o financeiro');return}
  L=a.data;R=b.data;C=c.data;Q=d.data;loaded=true;render();
}
function projects(){
  const used=new Set([...L,...R,...C].map(x=>x.pedido_id).filter(Boolean));
  return A.rows.filter(r=>['proposta','dev','entregue'].includes(r.status)||used.has(r.id)).sort((a,b)=>(a.empresa||'').localeCompare(b.empresa||''));
}
const inScope=x=>scope==='geral'||x.pedido_id===scope;
const mensal=r=>r.frequencia==='anual'?(+r.valor||0)/12:(+r.valor||0);

function render(){
  const M=$('#fin');if(!M||M.hidden)return;
  if(!loaded){M.innerHTML='<p class="hint" style="margin-top:20px">Carregando financeiro...</p>';return}
  const P=projects();
  if(scope!=='geral'&&!P.some(p=>p.id===scope))scope='geral';
  const ls=L.filter(inScope),rs=R.filter(r=>r.ativo&&inScope(r));
  const mes=today().slice(0,7);
  const sum=(arr,t)=>arr.filter(x=>x.tipo===t).reduce((s,x)=>s+(+x.valor||0),0);
  const lm=ls.filter(x=>ym(x.data)===mes);
  const eM=sum(lm,'entrada'),sM=sum(lm,'saida'),eT=sum(ls,'entrada'),sT=sum(ls,'saida');
  const rec=rs.reduce((s,r)=>s+mensal(r),0);
  const venc=rs.filter(r=>r.proximo&&r.proximo<=today()).length;
  const nfp=ls.filter(x=>x.tipo==='entrada'&&x.nf_status!=='emitida').length;
  const qs=Q.filter(inScope),qa=qs.filter(x=>!x.pago),aRec=qa.reduce((s,x)=>s+(+x.valor||0),0),atr=qa.filter(x=>x.vencimento<today()).reduce((s,x)=>s+(+x.valor||0),0);
  const proj=scope==='geral'?null:A.rows.find(r=>r.id===scope);
  M.innerHTML=`
  <div class="head"><h1>Financeiro</h1><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="fE" type="button">Nova entrada</button><button class="ghost" id="fS" type="button">Nova saída</button><button class="ghost" id="fR" type="button">Custo recorrente</button>${proj?'<button class="ghost" id="fC" type="button">Conta / plataforma</button>':''}</div></div>
  <div class="ptabs scroll" role="tablist">${[['geral','Geral'],...P.map(p=>[p.id,p.empresa||p.codigo])].map(([k,v])=>`<button type="button" role="tab" data-p="${esc(k)}" aria-selected="${scope===k}">${esc(v)}</button>`).join('')}</div>
  ${proj?`<p class="hint" style="margin:6px 0 0">${esc(proj.codigo)} · ${esc(proj.tipo||'')} · ${esc(A.SL[proj.status]||proj.status)}${proj.valor?' · proposta '+brl(proj.valor):''}</p>`:''}
  <div class="kpis">
    <div class="kpi"><b>${brl(eM-sM)}</b>Saldo de ${MES[+mes.slice(5)-1]} (${brl(eM)} entrou, ${brl(sM)} saiu)</div>
    <div class="kpi"><b>${brl(eT-sT)}</b>Saldo total${proj?' do projeto':''}</div>
    <div class="kpi"><b>${brl(rec)}</b>Custos fixos por mês${venc?` <span class="late">· ${venc} vencido${venc>1?'s':''}</span>`:''}</div>
    <div class="kpi"><b>${brl(aRec)}</b>A receber dos clientes${atr?` <span class="late">· ${brl(atr)} atrasado</span>`:''}</div>
    <div class="kpi"><b>${nfp}</b>Notas a emitir</div>
  </div>
  <div class="card"><h3 style="margin-bottom:4px">Entradas e saídas, últimos 12 meses</h3><p class="hint" style="margin:0 0 12px"><span class="sw in"></span>Entradas <span class="sw out"></span>Saídas</p><div class="chart" id="chart"></div></div>
  ${scope==='geral'?`<div class="card" style="margin-top:16px"><h3 style="margin-bottom:12px">Resultado por projeto</h3><div id="byp"></div></div>`:''}
  <div class="fcols">
  <div class="card"><div class="row" style="margin-bottom:10px"><h3>Lançamentos</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><select id="fTipo" aria-label="Tipo"><option value="">Todos</option><option value="entrada">Entradas</option><option value="saida">Saídas</option><option value="nf">Notas a emitir</option></select><input id="fMes" type="month" aria-label="Mês" value="${esc(fMes)}"></div></div><div id="lanc"></div></div>
  <div><div class="card"><div class="row" style="margin-bottom:10px"><h3>${proj?'Cobranças do cliente':'A receber'}</h3>${proj?'<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="ghost sm" id="qP" type="button">Parcelas</button><button class="ghost sm" id="qM" type="button">Mensalidade</button><button class="ghost sm" id="qA" type="button">Avulsa</button></div>':''}</div><div id="cobs"></div></div>
  <div class="card" style="margin-top:16px"><h3 style="margin-bottom:10px">Custos recorrentes</h3><div id="recs"></div></div>
  ${proj?`<div class="card" style="margin-top:16px"><h3 style="margin-bottom:4px">Estrutura do projeto</h3><p class="hint" style="margin:0 0 10px">Cada projeto tem o próprio e-mail e as próprias contas. Toque em Criar conta: o e-mail é copiado e a página de cadastro abre.</p>
  <label for="pemail">E-mail deste projeto</label><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="pemail" type="email" placeholder="ex.: sabordacasa.app@gmail.com" style="flex:1 1 220px"><button class="ghost" id="pesave" type="button">Salvar</button></div>
  <div id="kit" style="margin-top:12px"></div></div>
  <div class="card" style="margin-top:16px"><h3 style="margin-bottom:4px">Onde este app fica</h3><p class="hint" style="margin:0 0 10px">Plataformas e contas deste projeto. Não guarde senhas aqui.</p><div id="contas"></div></div>`:''}</div>
  </div>`;
  $('#fTipo').value=fTipo;
  chart(ls);if(scope==='geral')byProject(P);
  listL(ls);listR(rs);listQ(qs,proj);if(proj){listC();kit(proj);$('#qP').onclick=()=>editParcelas(proj);$('#qM').onclick=()=>editMens(proj);$('#qA').onclick=()=>editQ({pedido_id:proj.id})}
  M.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{scope=b.dataset.p;render()});
  $('#fE').onclick=()=>editL({tipo:'entrada'});$('#fS').onclick=()=>editL({tipo:'saida'});$('#fR').onclick=()=>editR({});
  if(proj)$('#fC').onclick=()=>editC({});
  $('#fTipo').onchange=e=>{fTipo=e.target.value;listL(ls)};$('#fMes').onchange=e=>{fMes=e.target.value;listL(ls)};
}
function chart(ls){
  const d=new Date();const ms=[];for(let i=11;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1);ms.push(x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0'))}
  const v=ms.map(m=>{const a=ls.filter(x=>ym(x.data)===m);return [a.filter(x=>x.tipo==='entrada').reduce((s,x)=>s+(+x.valor||0),0),a.filter(x=>x.tipo==='saida').reduce((s,x)=>s+(+x.valor||0),0)]});
  const max=Math.max(1,...v.flat());
  $('#chart').innerHTML=ms.map((m,i)=>`<div class="col" title="${MES[+m.slice(5)-1]}/${m.slice(2,4)}: entrou ${brl(v[i][0])}, saiu ${brl(v[i][1])}"><div class="bars"><i class="in" style="height:${v[i][0]/max*100}%"></i><i class="out" style="height:${v[i][1]/max*100}%"></i></div><span>${MES[+m.slice(5)-1]}</span></div>`).join('')+
  (v.flat().every(x=>!x)?'<p class="hint chart-empty">Ainda não há lançamentos neste período.</p>':'');
}
function byProject(P){
  const rows=P.map(p=>{const a=L.filter(x=>x.pedido_id===p.id);const e=a.filter(x=>x.tipo==='entrada').reduce((s,x)=>s+(+x.valor||0),0),s=a.filter(x=>x.tipo==='saida').reduce((s,x)=>s+(+x.valor||0),0);return {p,e,s,r:e-s}}).filter(x=>x.e||x.s);
  const max=Math.max(1,...rows.map(x=>Math.abs(x.r)));
  $('#byp').innerHTML=rows.length?rows.sort((a,b)=>b.r-a.r).map(x=>`<button class="prow" type="button" data-go="${esc(x.p.id)}"><span>${esc(x.p.empresa)}</span><span class="pbar"><i class="${x.r<0?'neg':''}" style="width:${Math.max(2,Math.abs(x.r)/max*100)}%"></i></span><b class="${x.r<0?'late':''}">${brl(x.r)}</b></button>`).join(''):'<p class="hint" style="margin:0">Quando houver lançamentos ligados a projetos, o resultado de cada um aparece aqui.</p>';
  $('#byp').querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{scope=b.dataset.go;render();scrollTo(0,0)});
}
function listL(ls){
  let a=ls;if(fTipo==='nf')a=a.filter(x=>x.tipo==='entrada'&&x.nf_status!=='emitida');else if(fTipo)a=a.filter(x=>x.tipo===fTipo);
  if(fMes)a=a.filter(x=>ym(x.data)===fMes);
  const el=$('#lanc');
  el.innerHTML=a.length?a.slice(0,200).map(x=>`<button class="lrow" type="button" data-l="${esc(x.id)}"><span class="ld">${fmtD(x.data)}</span><span class="lt"><b>${esc(x.descricao||x.categoria||'Sem descrição')}</b><small>${esc(x.categoria||'')}${scope==='geral'&&x.pedido_id?' · '+esc(pedName(x.pedido_id)):''}${x.tipo==='entrada'?(x.nf_status==='emitida'?' · <em class="nf ok">NF '+esc(x.nf_numero||'emitida')+'</em>':' · <em class="nf">sem nota</em>'):''}</small></span><span class="lv ${x.tipo}">${x.tipo==='saida'?'−':'+'} ${brl2(x.valor)}</span></button>`).join(''):'<p class="hint" style="margin:0">Nenhum lançamento aqui ainda.</p>';
  el.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>editL(L.find(x=>x.id===b.dataset.l)));
}
function listR(rs){
  const el=$('#recs');const hoje=today();
  el.innerHTML=rs.length?rs.map(r=>`<div class="rrow"><div><b>${esc(r.descricao)}</b><small>${esc(r.plataforma||'')}${scope==='geral'&&r.pedido_id?' · '+esc(pedName(r.pedido_id)):''} · ${brl2(r.valor)} ${r.frequencia==='anual'?'por ano':'por mês'}</small><small class="${r.proximo&&r.proximo<=hoje?'late':''}">Próximo pagamento: ${r.proximo?fmtD(r.proximo):'sem data'}</small></div><div class="rb"><button type="button" data-pay="${esc(r.id)}">Lançar pagamento</button><button class="ghost" type="button" data-er="${esc(r.id)}">Editar</button></div></div>`).join(''):'<p class="hint" style="margin:0">Cadastre aqui hospedagem, domínio, banco de dados e outras mensalidades.</p>';
  el.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>pay(R.find(r=>r.id===b.dataset.pay),b));
  el.querySelectorAll('[data-er]').forEach(b=>b.onclick=()=>editR(R.find(r=>r.id===b.dataset.er)));
}
function listC(){
  const a=C.filter(c=>c.pedido_id===scope),el=$('#contas');
  el.innerHTML=a.length?a.map(c=>`<div class="rrow"><div><b>${esc(c.plataforma)}</b><small>${esc(c.conta||'')}</small>${c.obs?`<small>${esc(c.obs)}</small>`:''}</div><div class="rb">${/^https:\/\//.test(c.url||'')?`<a class="btn ghost" href="${esc(c.url)}" target="_blank" rel="noopener">Abrir</a>`:''}<button class="ghost" type="button" data-ec="${esc(c.id)}">Editar</button></div></div>`).join(''):'<p class="hint" style="margin:0">Nenhuma plataforma cadastrada para este projeto.</p>';
  el.querySelectorAll('[data-ec]').forEach(b=>b.onclick=()=>editC(C.find(c=>c.id===b.dataset.ec)));
}
function addMonths(s,n){const [y,m,d]=s.split('-').map(Number);const x=new Date(y,m-1+n,1);const last=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(Math.min(d,last)).padStart(2,'0')}
async function pay(r,btn){
  btn.disabled=true;
  const data=r.proximo&&r.proximo<=today()?r.proximo:today();
  const ins=await A.SB.from('lancamentos').insert({tipo:'saida',valor:r.valor,data,descricao:r.descricao,categoria:'Hospedagem e servidores',pedido_id:r.pedido_id,recorrente_id:r.id});
  if(ins.error){btn.disabled=false;A.toast('Não consegui lançar');return}
  const nx=addMonths(r.proximo||today(),r.frequencia==='anual'?12:1);
  await A.SB.from('recorrentes').update({proximo:nx}).eq('id',r.id);
  A.toast('Pagamento lançado. Próximo em '+fmtD(nx));load();
}
const pedOpts=v=>'<option value="">Geral da Apliva (sem projeto)</option>'+A.rows.map(p=>`<option value="${esc(p.id)}"${p.id===v?' selected':''}>${esc(p.empresa)} · ${esc(p.codigo)}</option>`).join('');
const delBtn='<div style="margin-top:20px"><button class="ghost" id="xdel" type="button">Excluir</button> <span id="xdc"></span></div>';
function confirmDel(fn){$('#xdel').onclick=()=>{$('#xdc').innerHTML='Tem certeza? <button id="xd2" type="button">Sim, excluir</button>';$('#xd2').onclick=fn}}

function editL(x){
  const isNew=!x.id,ent=x.tipo==='entrada';
  const pid=isNew?(scope==='geral'?'':scope):x.pedido_id||'';
  const ped=A.rows.find(p=>p.id===pid);
  const D=$('#drawer');
  D.innerHTML=`<div class="row"><h2 id="dTitle">${isNew?(ent?'Nova entrada':'Nova saída'):(ent?'Entrada':'Saída')}</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <div class="sec"><div class="grid">
   <div><label for="l_valor">Valor (R$) *</label><input id="l_valor" type="number" inputmode="decimal" min="0" step="0.01"></div>
   <div><label for="l_data">Data</label><input id="l_data" type="date"></div>
   <div style="grid-column:1/-1"><label for="l_desc">Descrição</label><input id="l_desc" placeholder="${ent?'Ex.: Parcela 1 do app':'Ex.: Supabase Pro de dezembro'}"></div>
   <div><label for="l_cat">Categoria</label><select id="l_cat">${opts(CATS[x.tipo],x.categoria||CATS[x.tipo][0])}</select></div>
   <div><label for="l_forma">Forma</label><select id="l_forma">${opts(['Pix','Cartão','Boleto','Transferência','Dinheiro'],x.forma||'Pix')}</select></div>
   <div style="grid-column:1/-1"><label for="l_ped">Projeto</label><select id="l_ped">${pedOpts(pid)}</select></div>
  </div></div>
  ${ent?`<div class="sec"><h3>Nota fiscal</h3><div class="grid">
   <div><label for="l_tn">Nome ou razão social do cliente</label><input id="l_tn"></div>
   <div><label for="l_td">CPF ou CNPJ</label><input id="l_td" inputmode="numeric"></div>
   <div><label for="l_nn">Número da nota</label><input id="l_nn"></div>
   <div><label for="l_nl">Link da nota (PDF)</label><input id="l_nl" type="url" placeholder="https://"></div></div>
   <p class="hint" id="nfst" style="margin:10px 0"></p>
   <div style="display:flex;gap:8px;flex-wrap:wrap"><button id="nfgo" type="button">Emitir nota</button><button class="ghost" id="nfok" type="button">Marcar como emitida</button></div>
   <p class="hint" style="margin:8px 0 0">Emitir nota salva o lançamento, copia os dados do serviço e abre o Emissor Nacional de NFS-e. Depois de emitir, coloque o número e toque em Marcar como emitida.</p></div>`:''}
  <div style="margin-top:16px"><button id="lsave" type="button">Salvar</button></div>${isNew?'':delBtn}`;
  $('#l_valor').value=x.valor??'';$('#l_data').value=x.data||today();$('#l_desc').value=x.descricao||'';
  if(ent){$('#l_tn').value=x.tomador_nome??(ped?.empresa||'');$('#l_td').value=x.tomador_doc||'';$('#l_nn').value=x.nf_numero||'';$('#l_nl').value=x.nf_link||'';
    $('#nfst').textContent=x.nf_status==='emitida'?'Nota emitida.':x.nf_status==='pendente'?'Nota em emissão: falta marcar como emitida.':'Nota ainda não emitida.';
    $('#l_ped').onchange=()=>{const p=A.rows.find(r=>r.id===$('#l_ped').value);if(p&&!$('#l_tn').value)$('#l_tn').value=p.empresa||''};}
  const collect=()=>{const o={tipo:x.tipo,valor:+$('#l_valor').value||0,data:$('#l_data').value||today(),descricao:$('#l_desc').value.trim(),categoria:$('#l_cat').value,forma:$('#l_forma').value,pedido_id:$('#l_ped').value||null};
    if(ent){o.tomador_nome=$('#l_tn').value.trim();o.tomador_doc=$('#l_td').value.trim();o.nf_numero=$('#l_nn').value.trim()||null;const u=$('#l_nl').value.trim();o.nf_link=/^https:\/\//.test(u)?u:null}return o};
  const persist=async o=>{if(!(o.valor>0)){A.toast('Informe o valor');$('#l_valor').focus();return null}
    const q=x.id?A.SB.from('lancamentos').update(o).eq('id',x.id).select().single():A.SB.from('lancamentos').insert(o).select().single();
    const {data,error}=await q;if(error){console.warn(error);A.toast('Não consegui salvar');return null}x=data;return data};
  $('#lsave').onclick=async()=>{if(await persist(collect())){A.toast('Salvo');A.closeDrawer();load()}};
  if(ent){
    $('#nfgo').onclick=async()=>{const o=collect();if(o.nf_status!=='emitida'&&x.nf_status!=='emitida')o.nf_status='pendente';const s=await persist(o);if(!s)return;
      const p=A.rows.find(r=>r.id===o.pedido_id);
      const txt=`Tomador: ${o.tomador_nome||'-'}\nCPF/CNPJ: ${o.tomador_doc||'-'}\nValor: ${brl2(o.valor)}\nServiço: ${o.descricao||'Desenvolvimento de aplicativo'}${p?` (${p.tipo||'aplicativo'}, pedido ${p.codigo})`:''}`;
      try{await navigator.clipboard.writeText(txt);A.toast('Dados copiados. Cole no Emissor Nacional.')}catch{}
      window.open(NFSE,'_blank','noopener');$('#nfst').textContent='Nota em emissão: falta marcar como emitida.';load()};
    $('#nfok').onclick=async()=>{const o=collect();if(!o.nf_numero){A.toast('Informe o número da nota');$('#l_nn').focus();return}o.nf_status='emitida';if(await persist(o)){A.toast('Nota registrada');A.closeDrawer();load()}};
  }
  if(!isNew)confirmDel(async()=>{const {error}=await A.SB.from('lancamentos').delete().eq('id',x.id);if(error){A.toast('Não consegui excluir');return}A.closeDrawer();load()});
  A.show();
}
function editR(r){
  const isNew=!r.id,D=$('#drawer');
  D.innerHTML=`<div class="row"><h2 id="dTitle">${isNew?'Novo custo recorrente':'Custo recorrente'}</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <div class="sec"><div class="grid">
   <div style="grid-column:1/-1"><label for="r_desc">Descrição *</label><input id="r_desc" placeholder="Ex.: Banco de dados do app"></div>
   <div><label for="r_plat">Plataforma</label><select id="r_plat">${opts(PLAT,r.plataforma||'Supabase')}</select></div>
   <div><label for="r_val">Valor (R$)</label><input id="r_val" type="number" inputmode="decimal" min="0" step="0.01"></div>
   <div><label for="r_freq">Cobrança</label><select id="r_freq"><option value="mensal">Mensal</option><option value="anual">Anual</option></select></div>
   <div><label for="r_prox">Próximo pagamento</label><input id="r_prox" type="date"></div>
   <div style="grid-column:1/-1"><label for="r_ped">Projeto</label><select id="r_ped">${pedOpts(isNew?(scope==='geral'?'':scope):r.pedido_id||'')}</select></div>
  </div><label class="chk"><input type="checkbox" id="r_at"> Ativo</label></div>
  <div style="margin-top:16px"><button id="rsave" type="button">Salvar</button></div>${isNew?'':delBtn}`;
  $('#r_desc').value=r.descricao||'';$('#r_val').value=r.valor??'';$('#r_freq').value=r.frequencia||'mensal';$('#r_prox').value=r.proximo||'';$('#r_at').checked=r.ativo!==false;
  $('#rsave').onclick=async()=>{const o={descricao:$('#r_desc').value.trim(),plataforma:$('#r_plat').value,valor:+$('#r_val').value||0,frequencia:$('#r_freq').value,proximo:$('#r_prox').value||null,pedido_id:$('#r_ped').value||null,ativo:$('#r_at').checked};
    if(!o.descricao){A.toast('Informe a descrição');return}
    const {error}=r.id?await A.SB.from('recorrentes').update(o).eq('id',r.id):await A.SB.from('recorrentes').insert(o);
    if(error){console.warn(error);A.toast('Não consegui salvar');return}A.toast('Salvo');A.closeDrawer();load()};
  if(!isNew)confirmDel(async()=>{const {error}=await A.SB.from('recorrentes').delete().eq('id',r.id);if(error){A.toast('Não consegui excluir');return}A.closeDrawer();load()});
  A.show();
}
function editC(c){
  const isNew=!c.id,D=$('#drawer');
  D.innerHTML=`<div class="row"><h2 id="dTitle">${isNew?'Nova plataforma':'Plataforma'}</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <div class="sec"><div class="grid">
   <div><label for="c_plat">Plataforma</label><select id="c_plat">${opts(PLAT,c.plataforma||'Supabase')}</select></div>
   <div><label for="c_conta">Conta (e-mail ou usuário)</label><input id="c_conta"></div>
   <div style="grid-column:1/-1"><label for="c_url">Link do painel</label><input id="c_url" type="url" placeholder="https://"></div>
   <div style="grid-column:1/-1"><label for="c_obs">Observações</label><textarea id="c_obs" placeholder="Ex.: conta no nome do cliente, plano grátis, quem paga"></textarea></div>
  </div><p class="hint" style="margin:8px 0 0">Não guarde senhas aqui.</p></div>
  <div style="margin-top:16px"><button id="csave" type="button">Salvar</button></div>${isNew?'':delBtn}`;
  $('#c_conta').value=c.conta||(A.rows.find(r=>r.id===scope)?.email_projeto||'');$('#c_url').value=c.url||'';$('#c_obs').value=c.obs||'';
  $('#csave').onclick=async()=>{const u=$('#c_url').value.trim();const o={pedido_id:c.pedido_id||scope,plataforma:$('#c_plat').value,conta:$('#c_conta').value.trim(),url:/^https:\/\//.test(u)?u:null,obs:$('#c_obs').value.trim()};
    const {error}=c.id?await A.SB.from('contas_projeto').update(o).eq('id',c.id):await A.SB.from('contas_projeto').insert(o);
    if(error){console.warn(error);A.toast('Não consegui salvar');return}A.toast('Salvo');A.closeDrawer();load()};
  if(!isNew)confirmDel(async()=>{const {error}=await A.SB.from('contas_projeto').delete().eq('id',c.id);if(error){A.toast('Não consegui excluir');return}A.closeDrawer();load()});
  A.show();
}
function kit(p){
  $('#pemail').value=p.email_projeto||'';
  $('#pesave').onclick=async()=>{const e=$('#pemail').value.trim();if(e&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)){A.toast('E-mail inválido');return}
    const {error}=await A.SB.from('pedidos').update({email_projeto:e||null}).eq('id',p.id);if(error){A.toast('Não consegui salvar');return}p.email_projeto=e;A.toast('E-mail do projeto salvo');render()};
  const mine=C.filter(c=>c.pedido_id===p.id),em=p.email_projeto||'';
  const el=$('#kit');
  el.innerHTML=KIT.map(([n,u,req,d],i)=>{const done=i===0?!!em:mine.some(c=>c.plataforma===n);
    return `<div class="rrow kit${done?' done':''}"><div><b>${done?'✓ ':''}${esc(n)}${req?'':' <small style="display:inline">(se precisar)</small>'}</b><small>${esc(d)}</small></div><div class="rb">${done?`<span class="hint">${i?'Cadastrada':'Salvo'}</span>`:`<button type="button" data-k="${i}">${i===0?'Criar e-mail':'Criar conta'}</button>${i>0?`<button class="ghost" type="button" data-kd="${i}">Já criei</button>`:''}`}</div></div>`}).join('');
  el.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{const [n,u]=KIT[+b.dataset.k];
    if(+b.dataset.k>0&&!em){A.toast('Salve primeiro o e-mail do projeto');$('#pemail').focus();return}
    if(em){try{await navigator.clipboard.writeText(em);A.toast('E-mail copiado: '+em)}catch{}}
    window.open(u.replace('{e}',encodeURIComponent(em)),'_blank','noopener')});
  el.querySelectorAll('[data-kd]').forEach(b=>b.onclick=async()=>{const [n]=KIT[+b.dataset.kd];
    const {error}=await A.SB.from('contas_projeto').insert({pedido_id:p.id,plataforma:n,conta:em||null});if(error){A.toast('Não consegui salvar');return}A.toast(n+' marcada como cadastrada');load()});
}
function ymOf(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
async function gerarMensalidades(){
  const rows=[];const now=new Date();const lim=ymOf(new Date(now.getFullYear(),now.getMonth()+1,1));
  A.rows.filter(p=>p.mens_ativa&&+p.mens_valor>0&&p.mens_inicio).forEach(p=>{
    const [y,m]=p.mens_inicio.split('-').map(Number);let d=new Date(y,m-1,1);let n=0;
    while(ymOf(d)<=lim&&n<60){const ref=ymOf(d);rows.push({pedido_id:p.id,tipo:'mensalidade',descricao:'Mensalidade '+MES[d.getMonth()]+'/'+String(d.getFullYear()).slice(2),valor:+p.mens_valor,vencimento:ref+'-'+String(p.mens_dia||10).padStart(2,'0'),ref});d=new Date(d.getFullYear(),d.getMonth()+1,1);n++}
  });
  if(rows.length){const {error}=await A.SB.from('cobrancas').upsert(rows,{onConflict:'pedido_id,ref',ignoreDuplicates:true});if(error)console.warn(error)}
}
const trackUrl=p=>new URL('../',location.href).href+'#c='+encodeURIComponent(p.codigo)+'&t='+encodeURIComponent(p.token);
function listQ(qs,proj){
  const el=$('#cobs');const hoje=today();
  let head='';
  if(proj){const tot=qs.reduce((s,x)=>s+(+x.valor||0),0),pg=qs.filter(x=>x.pago).reduce((s,x)=>s+(+x.valor||0),0);
    head=`<div class="qsum"><div><b>${brl(pg)}</b>pago</div><div><b>${brl(tot-pg)}</b>falta</div><div><b>${brl(tot)}</b>total lançado</div></div>${proj.mens_ativa?`<p class="hint" style="margin:0 0 8px">Mensalidade de ${brl2(proj.mens_valor)}, todo dia ${proj.mens_dia}.</p>`:''}`}
  const list=proj?qs:qs.filter(x=>!x.pago);
  el.innerHTML=head+(list.length?list.map(x=>{const late=!x.pago&&x.vencimento<hoje;return `<div class="rrow"><div><b>${esc(x.descricao||'Cobrança')}</b><small>${!proj?esc(pedName(x.pedido_id))+' · ':''}${brl2(x.valor)} · vence ${fmtD(x.vencimento)}</small><small class="${x.pago?'okc':late?'late':''}">${x.pago?'Pago em '+fmtD(x.pago_em):late?'Atrasado':'Em aberto'}</small></div><div class="rb">${x.pago?'':`<button type="button" data-qp="${esc(x.id)}">Recebi</button>`}<button class="ghost" type="button" data-qe="${esc(x.id)}">${x.pago?'Ver':'Editar'}</button></div></div>`}).join(''):`<p class="hint" style="margin:0">${proj?'Nenhuma cobrança ainda. Crie parcelas, uma mensalidade ou uma cobrança avulsa.':'Nada em aberto.'}</p>`);
  el.querySelectorAll('[data-qp]').forEach(b=>b.onclick=()=>pagar(Q.find(x=>x.id===b.dataset.qp),b));
  el.querySelectorAll('[data-qe]').forEach(b=>b.onclick=()=>editQ(Q.find(x=>x.id===b.dataset.qe)));
}
async function pagar(q,btn){
  if(btn)btn.disabled=true;const p=A.rows.find(r=>r.id===q.pedido_id);
  const {data,error}=await A.SB.from('lancamentos').insert({tipo:'entrada',valor:q.valor,data:today(),descricao:q.descricao||'Pagamento',categoria:q.tipo==='mensalidade'?'Manutenção mensal':'Desenvolvimento',forma:'Pix',pedido_id:q.pedido_id,tomador_nome:p?.empresa||null}).select().single();
  if(error){console.warn(error);if(btn)btn.disabled=false;A.toast('Não consegui registrar');return}
  const r2=await A.SB.from('cobrancas').update({pago:true,pago_em:today(),lancamento_id:data.id}).eq('id',q.id);
  if(r2.error){A.toast('Não consegui registrar');return}
  A.toast('Pagamento registrado e entrada lançada. Lembre de emitir a nota.');A.closeDrawer();load();
}
function editQ(q){
  const isNew=!q.id,D=$('#drawer');const p=A.rows.find(r=>r.id===q.pedido_id);
  D.innerHTML=`<div class="row"><h2 id="dTitle">${isNew?'Nova cobrança':'Cobrança'}</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <p class="hint" id="qpn"></p>
  <div class="sec"><div class="grid">
   <div style="grid-column:1/-1"><label for="q_desc">Descrição</label><input id="q_desc" placeholder="Ex.: Parcela 2 de 3"></div>
   <div><label for="q_val">Valor (R$)</label><input id="q_val" type="number" inputmode="decimal" min="0" step="0.01"></div>
   <div><label for="q_venc">Vencimento</label><input id="q_venc" type="date"></div></div>
   <p class="hint" id="qst" style="margin:10px 0 0"></p></div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">${q.pago?'<button class="ghost" id="qund" type="button">Desfazer pagamento</button>':`<button id="qsave" type="button">Salvar</button>${isNew?'':'<button class="ghost" id="qpay" type="button">Recebi</button><a class="btn ghost" id="qwa" target="_blank" rel="noopener">Cobrar pelo WhatsApp</a>'}`}</div>${isNew?'':delBtn}`;
  $('#qpn').textContent=p?p.empresa+' · '+p.codigo:'';
  $('#q_desc').value=q.descricao||'';$('#q_val').value=q.valor??'';$('#q_venc').value=q.vencimento||today();
  $('#qst').textContent=q.pago?'Pago em '+fmtD(q.pago_em)+'. A entrada já está nos lançamentos.':'';
  if(q.pago){['q_desc','q_val','q_venc'].forEach(i=>$('#'+i).disabled=true);
    $('#qund').onclick=async()=>{if(q.lancamento_id)await A.SB.from('lancamentos').delete().eq('id',q.lancamento_id);const {error}=await A.SB.from('cobrancas').update({pago:false,pago_em:null,lancamento_id:null}).eq('id',q.id);if(error){A.toast('Não consegui desfazer');return}A.toast('Pagamento desfeito');A.closeDrawer();load()}}
  else{
    $('#qsave').onclick=async()=>{const o={pedido_id:q.pedido_id,descricao:$('#q_desc').value.trim()||'Cobrança',valor:+$('#q_val').value||0,vencimento:$('#q_venc').value||today()};if(!(o.valor>0)){A.toast('Informe o valor');return}
      const {error}=q.id?await A.SB.from('cobrancas').update(o).eq('id',q.id):await A.SB.from('cobrancas').insert({...o,tipo:'parcela'});if(error){console.warn(error);A.toast('Não consegui salvar');return}A.toast('Salvo');A.closeDrawer();load()};
    if(!isNew){$('#qpay').onclick=()=>pagar(q);
      const n=String(p?.whats||'').replace(/\D/g,'');const num=n.length>=10&&n.length<=11?'55'+n:n;
      const msg=`Olá${p?.nome?', '+p.nome.split(' ')[0]:''}! Lembrete da Apliva: ${q.descricao||'cobrança'} de ${brl2(q.valor)}, com vencimento em ${fmtD(q.vencimento)}. Você acompanha seus pagamentos aqui: ${p?trackUrl(p):''}`;
      $('#qwa').href=`https://wa.me/${num}?text=${encodeURIComponent(msg)}`}}
  if(!isNew)confirmDel(async()=>{const {error}=await A.SB.from('cobrancas').delete().eq('id',q.id);if(error){A.toast('Não consegui excluir');return}A.closeDrawer();load()});
  A.show();
}
function editParcelas(p){
  const D=$('#drawer');
  D.innerHTML=`<div class="row"><h2 id="dTitle">Criar parcelas</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <div class="sec"><div class="grid">
   <div><label for="pp_tot">Valor total (R$)</label><input id="pp_tot" type="number" inputmode="decimal" min="0" step="0.01"></div>
   <div><label for="pp_n">Número de parcelas</label><input id="pp_n" type="number" min="1" max="24" value="2"></div>
   <div><label for="pp_d">Primeiro vencimento</label><input id="pp_d" type="date"></div>
   <div><label for="pp_desc">Descrição</label><input id="pp_desc" value="Desenvolvimento do app"></div></div>
   <p class="hint" id="pp_prev" style="margin:10px 0 0"></p></div>
  <div style="margin-top:16px"><button id="ppsave" type="button">Criar parcelas</button></div>`;
  $('#pp_tot').value=p.valor||'';$('#pp_d').value=today();
  const prev=()=>{const t=+$('#pp_tot').value||0,n=Math.max(1,Math.min(24,+$('#pp_n').value||1));$('#pp_prev').textContent=t?`${n}x de ${brl2(Math.floor(t/n*100)/100)}, uma por mês.`:''};
  ['pp_tot','pp_n'].forEach(i=>$('#'+i).oninput=prev);prev();
  $('#ppsave').onclick=async()=>{const t=+$('#pp_tot').value||0,n=Math.max(1,Math.min(24,+$('#pp_n').value||1)),d0=$('#pp_d').value||today(),ds=$('#pp_desc').value.trim()||'Parcela';
    if(!(t>0)){A.toast('Informe o valor total');return}
    const base=Math.floor(t/n*100)/100;const rows=[];for(let i=0;i<n;i++){const v=i===n-1?Math.round((t-base*(n-1))*100)/100:base;rows.push({pedido_id:p.id,tipo:'parcela',descricao:n>1?`${ds} · parcela ${i+1} de ${n}`:ds,valor:v,vencimento:addMonths(d0,i)})}
    const {error}=await A.SB.from('cobrancas').insert(rows);if(error){console.warn(error);A.toast('Não consegui criar');return}A.toast(n+' parcela(s) criada(s)');A.closeDrawer();load()};
  A.show();
}
function editMens(p){
  const D=$('#drawer');
  D.innerHTML=`<div class="row"><h2 id="dTitle">Mensalidade</h2><button class="ghost" id="dx" type="button">Fechar</button></div>
  <div class="sec"><p class="hint" style="margin:0 0 10px">Para manutenção, hospedagem incluída ou suporte. O app cria a cobrança de cada mês sozinho, e o cliente vê na página dele.</p><div class="grid">
   <div><label for="m_val">Valor por mês (R$)</label><input id="m_val" type="number" inputmode="decimal" min="0" step="0.01"></div>
   <div><label for="m_dia">Dia do vencimento</label><input id="m_dia" type="number" min="1" max="28"></div>
   <div><label for="m_ini">Começa em</label><input id="m_ini" type="month"></div></div>
   <label class="chk"><input type="checkbox" id="m_at"> Mensalidade ativa</label></div>
  <div style="margin-top:16px"><button id="msave" type="button">Salvar</button></div>`;
  $('#m_val').value=p.mens_valor||'';$('#m_dia').value=p.mens_dia||10;$('#m_ini').value=(p.mens_inicio||today()).slice(0,7);$('#m_at').checked=p.mens_ativa!==false;
  $('#msave').onclick=async()=>{const o={mens_valor:+$('#m_val').value||0,mens_dia:Math.max(1,Math.min(28,+$('#m_dia').value||10)),mens_inicio:($('#m_ini').value||today().slice(0,7))+'-01',mens_ativa:$('#m_at').checked};
    if(o.mens_ativa&&!(o.mens_valor>0)){A.toast('Informe o valor');return}
    const {error}=await A.SB.from('pedidos').update(o).eq('id',p.id);if(error){console.warn(error);A.toast('Não consegui salvar');return}
    Object.assign(p,o);genDone=false;A.toast('Mensalidade salva');A.closeDrawer();load()};
  A.show();
}
A.fin={render,load,reset(){L=[];R=[];C=[];Q=[];genDone=false;loaded=false;scope='geral'}};
}

const STATUS={todo:"To do",in_progress:"In progress",client_review:"Client review",blocked:"Blocked",done:"Done"};
const $=id=>document.getElementById(id);
const state={items:[],today:"",showAll:false,quickFilter:""};
const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const dateLabel=iso=>new Date(`${iso}T12:00:00`).toLocaleDateString("en-US",{month:"short",day:"numeric"});
const isOverdue=item=>item.status!=="done"&&item.due<state.today;
const daysBetween=(a,b)=>(new Date(`${b}T12:00:00`)-new Date(`${a}T12:00:00`))/86400000;
function itemRow(item){
 const owners=item.owners.map(o=>`<span class="owner" title="${escapeHTML(o)}">${escapeHTML(o)}</span>`).join("");
 return `<tr><td class="job-id">${escapeHTML(item.id)}</td><td class="job-title">${escapeHTML(item.title)}</td><td><span class="client-name">${escapeHTML(item.client)}</span><span class="brand-name">${escapeHTML(item.brand)}</span></td><td><span class="status ${item.status}">${STATUS[item.status]||item.status}</span></td><td><span class="priority ${item.priority}">${escapeHTML(item.priority)}</span></td><td>${owners}</td><td class="${isOverdue(item)?"due-overdue":""}">${dateLabel(item.due)}${isOverdue(item)?" · late":""}</td></tr>`;
}
function preview(items,target){
 const el=$(target);
 el.innerHTML=items.length?items.slice(0,3).map(i=>`<div class="preview-item"><span>${escapeHTML(i.title)}</span><small>${escapeHTML(i.client)} · ${dateLabel(i.due)}</small></div>`).join(""):`<div class="preview-empty">Nothing needs attention here.</div>`;
}
function renderMetrics(){
 const open=state.items.filter(i=>i.status!=="done");
 const overdue=open.filter(isOverdue),blocked=open.filter(i=>i.status==="blocked"),review=open.filter(i=>i.status==="client_review"),upcoming=open.filter(i=>i.due>=state.today&&daysBetween(state.today,i.due)<=7);
 $("overdue-count").textContent=overdue.length;$("blocked-count").textContent=blocked.length;$("review-count").textContent=review.length;$("upcoming-count").textContent=upcoming.length;
 $("attention-total").textContent=overdue.length+blocked.length+review.length;
 const byDue=(a,b)=>a.due.localeCompare(b.due);
 preview(overdue.sort(byDue),"overdue-preview");preview(blocked.sort(byDue),"blocked-preview");preview(review.sort(byDue),"review-preview");
}
function filteredItems(){
 const q=$("search-input").value.trim().toLowerCase(),client=$("client-filter").value,status=$("status-filter").value,priority=$("priority-filter").value;
 return state.items.filter(i=>{
  if(!state.showAll&&i.status==="done")return false;
  if(client&&i.client!==client)return false;if(status&&i.status!==status)return false;if(priority&&i.priority!==priority)return false;
  if(state.quickFilter==="overdue"&&!isOverdue(i))return false;
  if(state.quickFilter==="blocked"&&i.status!=="blocked")return false;
  if(state.quickFilter==="client_review"&&i.status!=="client_review")return false;
  return !q||[i.id,i.title,i.client,i.brand,i.type,...i.owners].join(" ").toLowerCase().includes(q);
 });
}
function renderTable(){
 const items=filteredItems();$("rows").innerHTML=items.map(itemRow).join("");$("empty-state").hidden=items.length!==0;
 $("work-total").textContent=`${state.items.length} items`;$("result-count").textContent=`${items.length} shown`;$("footer-count").textContent=`Showing ${items.length} of ${state.items.length} jobs`;$("nav-total").textContent=state.items.length;
}
function reset(){ $("search-input").value="";$("client-filter").value="";$("status-filter").value="";$("priority-filter").value="";state.quickFilter="";state.showAll=false;$("show-open").classList.add("active");$("show-all").classList.remove("active");renderTable();}
async function main(){
 try{
  const response=await fetch("data/work-items.json");if(!response.ok)throw new Error("Could not load data/work-items.json");
  const data=await response.json();state.items=data.items||[];state.today=data.today;
  const clients=[...new Set(state.items.map(i=>i.client))].sort();
  $("client-filter").innerHTML='<option value="">All clients</option>'+clients.map(c=>`<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  $("client-links").innerHTML=clients.map(c=>`<a class="nav-link" href="#work" data-client="${escapeHTML(c)}">${escapeHTML(c)}</a>`).join("");
  $("today-label").textContent=new Date(`${state.today}T12:00:00`).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"});
  renderMetrics();renderTable();
 }catch(error){$("rows").innerHTML=`<tr><td colspan="7">${escapeHTML(error.message)}. Run this site with a local server (for example, python3 -m http.server 8000).</td></tr>`;}
}
["search-input","client-filter","status-filter","priority-filter"].forEach(id=>$(id).addEventListener(id==="search-input"?"input":"change",renderTable));
$("show-open").addEventListener("click",()=>{state.showAll=false;$("show-open").classList.add("active");$("show-all").classList.remove("active");renderTable()});
$("show-all").addEventListener("click",()=>{state.showAll=true;$("show-all").classList.add("active");$("show-open").classList.remove("active");renderTable()});
$("reset-filters").addEventListener("click",reset);$("clear-empty").addEventListener("click",reset);
document.querySelectorAll("[data-filter]").forEach(btn=>btn.addEventListener("click",()=>{state.quickFilter=btn.dataset.filter;state.showAll=true;$("show-all").classList.add("active");$("show-open").classList.remove("active");$("status-filter").value="";$("priority-filter").value="";$("client-filter").value="";$("search-input").value="";renderTable();$("work").scrollIntoView({behavior:"smooth"})}));
$("client-links").addEventListener("click",e=>{const link=e.target.closest("[data-client]");if(link){$("client-filter").value=link.dataset.client;state.quickFilter="";renderTable()}});
$("theme-toggle").addEventListener("click",()=>{const dark=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=dark?"dark":"light";$("theme-text").textContent=dark?"Light mode":"Dark mode";$("theme-toggle").firstChild.textContent=dark?"☀ ":"☾ "});
$("menu-toggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
$("export-btn")?.addEventListener("click",()=>{const rows=filteredItems();const csv=[["ID","Title","Client","Brand","Type","Status","Priority","Owners","Due"],...rows.map(i=>[i.id,i.title,i.client,i.brand,i.type,STATUS[i.status],i.priority,i.owners.join("; "),i.due])];const quote=v=>`"${String(v??"").replace(/"/g,'""')}"`;const blob=new Blob([csv.map(r=>r.map(quote).join(",")).join("\n")],{type:"text/csv"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="all-work.csv";a.click();URL.revokeObjectURL(url)});
main();

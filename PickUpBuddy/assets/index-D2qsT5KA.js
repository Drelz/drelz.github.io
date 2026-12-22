(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const l of r.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&s(l)}).observe(document,{childList:!0,subtree:!0});function n(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(a){if(a.ep)return;a.ep=!0;const r=n(a);fetch(a.href,r)}})();const q=["søn","man","tir","ons","tor","fre","lør"],_=["jan","feb","mar","apr","maj","jun","jul","aug","sep","okt","nov","dec"],Z=[1,2,3,4,5],X=e=>String(e).padStart(2,"0");function V(e){return`${e.getFullYear()}-${X(e.getMonth()+1)}-${X(e.getDate())}`}function w(e){if(typeof e!="string")return null;const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);if(!t)return null;const n=new Date(Number(t[1]),Number(t[2])-1,Number(t[3]));return V(n)!==e?null:n}function R(e,t){const n=w(e);return n?(n.setDate(n.getDate()+t),V(n)):null}function E(e){const t=w(e);return t?R(e,-((t.getDay()+6)%7)):null}function xe(e){const t=E(e);return t?Array.from({length:7},(n,s)=>R(t,s)):[]}function le(e){return xe(e).filter(t=>U(t))}function U(e){const t=w(e);return!!t&&Z.includes(t.getDay())}function we(e,t){return Math.max(0,e*(Z.length-Math.min(Z.length,Math.max(0,t)))/Z.length)}function ue(e){const t=w(e);if(!t)return null;const n=new Date(t);n.setDate(t.getDate()+4-(t.getDay()+6)%7);const s=new Date(n.getFullYear(),0,1);return Math.ceil(((n-s)/864e5+1)/7)}function K(e){const t=w(e);return t?`${q[t.getDay()]} ${t.getDate()}. ${_[t.getMonth()]}`:""}function Ie(e){const t=xe(e);if(t.length!==7)return"";const n=w(t[0]),s=w(t[6]);return n.getMonth()===s.getMonth()?`${n.getDate()}.–${s.getDate()}. ${_[s.getMonth()]} ${s.getFullYear()}`:`${n.getDate()}. ${_[n.getMonth()]} – ${s.getDate()}. ${_[s.getMonth()]} ${s.getFullYear()}`}function De(e){return`Uge ${ue(e)} · ${Ie(e)}`}function L(e){if(typeof e!="string")return null;const t=/^(\d{1,2}):(\d{2})$/.exec(e.trim());if(!t)return null;const n=Number(t[1]),s=Number(t[2]);return n<0||n>23||s<0||s>59?null:n*60+s}function de(e){if(!Number.isFinite(e))return null;const t=(Math.round(e)%1440+1440)%1440;return`${X(Math.floor(t/60))}:${X(t%60)}`}function me(e){if(!Number.isFinite(e))return"0";const t=Math.round(e*100)/100;return String(t).replace(".",",").replace(/,0+$/,"").replace(/\.0+$/,"")}function y(e){return`${me(e)} t`}function oe(e){const t=Math.round(e*100)/100;return t===0?"0 t":`${t>0?"+":"−"}${me(Math.abs(t))} t`}function N(e){const t=L(e==null?void 0:e.start),n=L(e==null?void 0:e.end);return t===null||n===null||n<=t?null:(n-t)/60}function Fe(e){return w(e==null?void 0:e.date)?U(e.date)?L(e==null?void 0:e.start)===null||L(e==null?void 0:e.end)===null?"Indtast gyldige klokkeslæt.":L(e.end)<=L(e.start)?"Afhentning skal være efter aflevering.":null:"Weekender vises ikke — vælg en hverdag (man–fre).":"Vælg en gyldig dato."}function Q(e){return e.reduce((t,n)=>t+(N(n)??0),0)}function Ae(e,t,n,s,a={}){const r=le(s),l=a.closedDates instanceof Set?a.closedDates:new Set(a.closedDates??[]),i=a.absences instanceof Set?a.absences:new Set(a.absences??[]),d=e.filter(p=>p.childId===t&&r.includes(p.date)),g=new Map(d.map(p=>[p.date,p])),m=r.map(p=>{const $=g.get(p)??null;return{date:p,entry:$,hours:$?N($)??0:0,isClosed:l.has(p),isAbsent:i.has(p)}}),u=m.filter(p=>p.isClosed).length,v=we(n,u),b=Q(d);return{mondayKey:s,childId:t,goal:n,effectiveGoal:v,goalReduction:n-v,closedDayCount:u,usedHours:b,remainingHours:v-b,overBy:Math.max(0,b-v),days:m,entries:d}}function ce({weekStatus:e,todayKey:t,dropOffTime:n=null}){const s=e.days.find(h=>h.date===t)??null,a=!!s,r=!!(s!=null&&s.isClosed||s!=null&&s.isAbsent),l=!!(s!=null&&s.entry),i=e.remainingHours,d=Math.max(0,i),g=e.days.filter(h=>h.date>=t&&!h.entry&&!h.isClosed&&!h.isAbsent).length,m=g>0?d/g:0,u=d,v=Math.min(u,m);let b=null,p=null,$=!1;const f=L(n);if(f!==null&&a&&!l&&!r&&u>0){const h=f+Math.round(u*60),I=f+Math.round(v*60);b=h<1440?de(h):null,p=I<1440?de(I):null,$=h>=1440}return{todayInWeek:a,todayUnavailable:r,todayClosed:!!(s!=null&&s.isClosed),todayAbsent:!!(s!=null&&s.isAbsent),hasTodayEntry:l,todayHours:(s==null?void 0:s.hours)??0,remainingHours:i,overBy:Math.max(0,-i),daysLeft:g,paceHours:m,hardLimitHours:u,suggestedHours:v,latestPickup:b,suggestedPickup:p,clipped:$}}function Ee(e,t){const n=new Map;for(const s of e){const a=E(s.date);!a||t&&a>t||(n.has(a)||n.set(a,[]),n.get(a).push(s))}return n}function Ne(e,t,n,s={}){const a=Ee(e,n),r=s.closedDates instanceof Set?s.closedDates:new Set(s.closedDates??[]),l=a.size?[...a.keys()].sort():n?[n]:[];if(!l.length)return[];const i=l[0],d=l[l.length-1],g=[];for(let m=i;m<=d&&m;m=R(m,7)){const u=a.get(m)??[],v=le(m).filter(p=>r.has(p)).length,b=t.map(p=>{const $=u.filter(I=>I.childId===p.id),f=Q($),h=we(p.weeklyGoalHours,v);return{childId:p.id,hours:f,goal:h,overBy:Math.max(0,f-h),days:$.length}});if(g.push({mondayKey:m,totalHours:b.reduce((p,$)=>p+$.hours,0),totalGoal:b.reduce((p,$)=>p+$.goal,0),overBy:b.reduce((p,$)=>p+$.overBy,0),byChild:b}),g.length>260)break}return g.map((m,u)=>({...m,isCurrentWeek:m.mondayKey===n,deltaVsPrevious:u>0?m.totalHours-g[u-1].totalHours:null}))}function Oe(e,t){const n=new Map,s=new Map;for(const a of e){if(t&&a.childId!==t)continue;const r=w(a.date);if(!r)continue;const l=r.getDay();n.set(l,(n.get(l)??0)+(N(a)??0)),s.set(l,(s.get(l)??0)+1)}return[1,2,3,4,5,0,6].map(a=>({day:a,label:q[a],count:s.get(a)??0,average:s.get(a)?n.get(a)/s.get(a):0,hasData:s.has(a)}))}function pe(e,t){const n=e.map(r=>L(r[t])).filter(r=>r!==null).sort((r,l)=>r-l);if(!n.length)return null;const s=Math.floor(n.length/2),a=n.length%2?n[s]:(n[s-1]+n[s])/2;return de(a)}function Ue(e,t,n){const s=e.filter(u=>u.childId===n.id),r=t.filter(u=>u.byChild.some(v=>v.childId===n.id&&v.hours>0)).map(u=>{var v;return((v=u.byChild.find(b=>b.childId===n.id))==null?void 0:v.hours)??0}),l=t.slice(-4),i=t.length>=2?t[t.length-2]:null,d=t.length>=3?t[t.length-3]:null,g=t[t.length-1]??null,m=u=>{var v;return((v=u==null?void 0:u.byChild.find(b=>b.childId===n.id))==null?void 0:v.hours)??null};return{totalHours:Q(s),totalDays:s.length,avgWeekHours:r.length?r.reduce((u,v)=>u+v,0)/r.length:0,avgLast4Weeks:l.length?l.reduce((u,v)=>u+(m(v)??0),0)/l.length:0,avgDayHours:s.length?Q(s)/s.length:0,minWeek:r.length?Math.min(...r):0,maxWeek:r.length?Math.max(...r):0,weeksOverGoal:t.filter(u=>{var v;return(((v=u.byChild.find(b=>b.childId===n.id))==null?void 0:v.overBy)??0)>0}).length,lastWeekHours:m(i),previousWeekHours:m(d),deltaVsLastWeek:m(i)!==null&&m(d)!==null?m(i)-m(d):null,currentWeekHours:m(g)??0,typicalDropOff:pe(s,"start"),typicalPickUp:pe(s,"end"),weekdayAverages:Oe(e,n.id)}}function Ge(e){const t=e%19,n=Math.floor(e/100),s=e%100,a=Math.floor(n/4),r=n%4,l=Math.floor((n+8)/25),i=Math.floor((n-l+1)/3),d=(19*t+n-a-i+15)%30,g=Math.floor(s/4),m=s%4,u=(32+2*r+2*g-d-m)%7,v=Math.floor((t+11*d+22*u)/451),b=Math.floor((d+u-7*v+114)/31),p=(d+u-7*v+114)%31+1;return new Date(e,b-1,p)}function He(e){const t=Ge(e),n=r=>R(V(t),r),s=(r,l)=>V(new Date(e,r-1,l)),a=new Map;return a.set(s(1,1),"Nytår"),a.set(n(-2),"Langfredag"),a.set(n(0),"Påskedag"),a.set(n(1),"2. påskedag"),a.set(s(5,1),"Første maj"),a.set(n(39),"Kristi Himmelfartsdag"),a.set(n(49),"Pinse"),a.set(n(50),"2. pinsedag"),e<=2023&&a.set(n(26),"Store Bededag"),a.set(s(12,24),"Juleaften"),a.set(s(12,25),"1. juledag"),a.set(s(12,26),"2. juledag"),a}function Y(e){const t=w(e);return t?He(t.getFullYear()).get(e)??null:null}function Pe(e,t=[]){const n=new Set([new Date().getFullYear(),...t]);for(const r of[...e.closedDays??[],...e.excludedHolidays??[]]){const l=w(r);l&&n.add(l.getFullYear())}for(const r of e.entries??[]){const l=w(r.date);l&&n.add(l.getFullYear())}const s=new Set((e.closedDays??[]).filter(r=>w(r))),a=new Set(e.excludedHolidays??[]);for(const r of n)for(const l of He(r).keys())a.has(l)||s.add(l);return s}const Me="pickupbuddy.v1",ee=["#c89b3c","#38bdf8","#6fae5a","#a78bfa","#e07a5f","#6aa6ff"],Ve=["auto","light","dark"];function ve(){return{version:2,children:[],entries:[],closedDays:[],excludedHolidays:[],absences:[],theme:"auto"}}function te(){return`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`}function be(e){return Array.isArray(e)?[...new Set(e.filter(t=>w(t)&&U(t)))].sort():[]}function Se(e){if(!e||typeof e!="object"||Array.isArray(e))throw new Error("Filen indeholder ikke gyldige PickUpBuddy-data.");const t=[],n=new Set;for(const i of Array.isArray(e.children)?e.children:[]){if(!i||typeof i!="object")continue;const d=typeof i.name=="string"?i.name.trim():"";if(!d)continue;const g=typeof i.id=="string"&&i.id&&!n.has(i.id)?i.id:te();n.add(g);const m=Number(i.weeklyGoalHours);t.push({id:g,name:d,weeklyGoalHours:Number.isFinite(m)&&m>0&&m<=168?m:30,color:typeof i.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(i.color)?i.color:ee[t.length%ee.length]})}const s=[],a=new Set;for(const i of Array.isArray(e.entries)?e.entries:[]){if(!i||typeof i!="object"||!w(i.date)||!U(i.date)||!n.has(i.childId)||L(i.start)===null||L(i.end)===null||L(i.end)<=L(i.start))continue;const d=`${i.childId}|${i.date}`;a.has(d)||(a.add(d),s.push({id:typeof i.id=="string"&&i.id?i.id:te(),childId:i.childId,date:i.date,start:i.start,end:i.end}))}s.sort((i,d)=>i.date.localeCompare(d.date));const r=[],l=new Set;for(const i of Array.isArray(e.absences)?e.absences:[]){if(!i||!n.has(i.childId)||!w(i.date)||!U(i.date))continue;const d=`${i.childId}|${i.date}`;l.has(d)||(l.add(d),r.push({childId:i.childId,date:i.date}))}return{version:2,children:t,entries:s,closedDays:be(e.closedDays),excludedHolidays:be(e.excludedHolidays),absences:r,theme:Ve.includes(e.theme)?e.theme:"auto"}}function Ke(){try{const e=localStorage.getItem(Me);return e?Se(JSON.parse(e)):ve()}catch(e){return console.warn("Kunne ikke læse gemte data:",e),ve()}}function qe(e){localStorage.setItem(Me,JSON.stringify(e))}function Re(e){return JSON.stringify(e,null,2)}function Ye(e){return Se(JSON.parse(e))}function ze(e,t,n=null){return e.filter(a=>a.childId===t&&(!n||a.date<n)).sort((a,r)=>r.date.localeCompare(a.date))[0]??null}function ie(e,t,n){const s=ze(e,t,n);if(s)return{start:s.start,end:s.end};const a=e.filter(r=>{var l,i;return r.childId===t&&r.date<n&&((l=w(r.date))==null?void 0:l.getDay())===((i=w(n))==null?void 0:i.getDay())}).sort((r,l)=>l.date.localeCompare(r.date))[0];return a?{start:a.start,end:a.end}:{start:"08:00",end:"15:30"}}function Je(){return V(new Date)}let o=Ke();const W=Je(),c={tab:"week",selectedWeek:E(W),statsChild:"all",form:null,formTouched:!1,toastTimer:null},z=document.getElementById("app");function k(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}const _e={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2 2-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-2.8v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-2-2 .1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3v-2.8h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2-2 .1.1a1.7 1.7 0 0 0 1.9.3h.1A1.7 1.7 0 0 0 9.2 4.7V4h2.8v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 2 2-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21v2.8h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',plus:'<path d="M12 5v14M5 12h14"/>',download:'<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/>',upload:'<path d="M12 15V3m0 0 4 4m-4-4L8 7M4 17v3h16v-3"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'};function j(e){return`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${_e[e]}</svg>`}function ne(){var e;return o.theme!=="auto"?o.theme:(e=window.matchMedia)!=null&&e.call(window,"(prefers-color-scheme: dark)").matches?"dark":"light"}function fe(){const e=ne();document.body.classList.toggle("light",e==="light"),document.documentElement.dataset.theme=e;const t=document.querySelector('meta[name="theme-color"]');t&&(t.content=e==="light"?"#eceef4":"#0c0e17")}function T(){try{qe(o)}catch(e){M("Kunne ikke gemme data i browseren."),console.error(e)}}function M(e){const t=document.getElementById("toast");t&&(t.textContent=e,t.hidden=!1,clearTimeout(c.toastTimer),c.toastTimer=setTimeout(()=>{t.hidden=!0},2800))}function ge(){return Pe(o,[c.selectedWeek])}function Ze(e){return!!Y(e)&&!o.excludedHolidays.includes(e)}function re(e){return ge().has(e)}function We(e,t){return o.absences.some(n=>n.childId===e&&n.date===t)}function Xe(e){return new Set(o.absences.filter(t=>t.childId===e).map(t=>t.date))}function se(e,t,n=o.entries){return Ae(n,e.id,e.weeklyGoalHours,t,{closedDates:ge(),absences:Xe(e.id)})}function F(e={}){var a;const t=((a=o.children[0])==null?void 0:a.id)??"",n=W,s=t?ie(o.entries,t,n):{start:"08:00",end:"15:30"};return{mode:"all",editingId:null,childId:t,date:n,start:s.start,end:s.end,...e}}function H(){return c.form||(c.form=F()),c.form.childId&&!o.children.some(e=>e.id===c.form.childId)&&(c.form=F()),c.form}function Ce(){const e=H(),t=E(e.date);if(!t)return null;const n=o.entries.filter(a=>a.id!==e.editingId),s=e.date===W?e.start:null;if(e.mode==="single"){const a=o.children.find(i=>i.id===e.childId);if(!a)return null;const r=se(a,t,n),l=ce({weekStatus:r,todayKey:e.date,dropOffTime:s});return{mode:"single",child:a,status:r,advice:l}}return{mode:"all",items:o.children.map(a=>{const r=se(a,t,n),l=ce({weekStatus:r,todayKey:e.date,dropOffTime:s});return{child:a,status:r,advice:l}})}}function ae({status:e,advice:t,child:n},s,a=!1){const r=y(e.effectiveGoal),l=e.goalReduction>0?`<div class="small" style="margin-top:4px">Ugemål nedsat med ${y(e.goalReduction)} (${e.closedDayCount} lukkedag${e.closedDayCount===1?"":"e"})</div>`:"",i=a?`<div class="row" style="margin-bottom:6px"><span class="dot" style="background:${k(n.color)}"></span><strong>${k(n.name)}</strong><span class="spacer"></span><span class="small">${y(e.usedHours)} / ${r}</span></div>`:"";if(t.todayUnavailable){const g=t.todayClosed?"Børnehaven er lukket i dag":`${k((n==null?void 0:n.name)??"Barnet")} er fraværende i dag`;return`<div class="advice warn">${i}<strong>${s}: ${g}</strong>
      <div class="small">${y(t.remainingHours)} tilbage${t.daysLeft?` · ${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage (ca. ${y(t.paceHours)}/dag)`:""}.</div>${l}</div>`}if(t.overBy>0)return`<div class="advice over">${i}<strong>${s}: målet er overskredet</strong>
      <div class="small">${y(t.overBy)} over ${r}${t.daysLeft?` · ${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage`:""}.</div>${l}</div>`;if(t.hasTodayEntry)return`<div class="advice">${i}<strong>${s}</strong>
      <div class="small">I dag: ${y(t.todayHours)} · ${y(t.remainingHours)} tilbage${t.daysLeft?` fordelt på ${t.daysLeft} dag${t.daysLeft===1?"":"e"} (ca. ${y(t.paceHours)}/dag)`:""}.</div>${l}</div>`;let d="";return t.latestPickup?d=`<div class="advice-times">
      <div class="advice-time"><div class="label">Seneste hentning i dag</div><div class="value">${t.latestPickup}</div></div>
      <div class="advice-time"><div class="label">Forslag (i rytme)</div><div class="value">${t.suggestedPickup??"—"}</div></div>
    </div>`:t.suggestedPickup?d=`<div class="advice-times">
      <div class="advice-time"><div class="label">Forslag (i rytme)</div><div class="value">${t.suggestedPickup}</div></div>
      <div class="advice-time"><div class="label">Seneste hentning</div><div class="value">Hele dagen</div></div>
    </div>`:t.clipped||t.remainingHours<=0?d='<div class="small" style="margin-top:6px">Der er plads til hele dagen i dag uden at overskride målet.</div>':d='<div class="small" style="margin-top:6px">Indtast afleveringstid for at se seneste hentetid i dag.</div>',`<div class="advice${t.remainingHours===0?" warn":""}">${i}
    <strong>${s}: ${y(t.remainingHours)} tilbage</strong>
    <div class="small">${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage i ugen · ca. ${y(t.paceHours)} pr. dag for at ramme ${r}</div>
    ${d}${l}</div>`}function Le(e,t,n=!1){return e?e.mode==="single"?ae({...e,child:e.child},t,n):e.items.map(s=>ae(s,t,!0)).join(""):""}function Qe(){const e=[{id:"week",label:"Uge",icon:"clock"},{id:"stats",label:"Statistik",icon:"chart"},{id:"settings",label:"Indstillinger",icon:"settings"}],t=ne()==="dark"?"sun":"moon",n=ne()==="dark"?"Skift til lyst tema":"Skift til mørkt tema";return`<header class="topbar">
    <div class="topbar-inner">
      <a class="drelz-logo" href="../" title="Drelz · Front Page"><img src="./drelz-logo.png" alt="Drelz"></a>
      <h1>PickUpBuddy</h1>
      <nav class="desktop-nav" aria-label="Hovedmenu">
        ${e.map(s=>`<button class="nav-btn${c.tab===s.id?" active":""}" data-action="tab" data-tab="${s.id}">${s.label}</button>`).join("")}
        <button class="icon-btn theme-btn" type="button" data-action="toggle-theme" title="${n}" aria-label="${n}">${j(t)}</button>
      </nav>
      <button class="icon-btn theme-btn desktop-theme" type="button" data-action="toggle-theme" title="${n}" aria-label="${n}">${j(t)}</button>
    </div>
  </header>`}function et(){return`<nav class="bottom-nav" aria-label="Hovedmenu">
    ${[{id:"week",label:"Uge",icon:"clock"},{id:"stats",label:"Statistik",icon:"chart"},{id:"settings",label:"Indstillinger",icon:"settings"}].map(t=>`<button class="nav-btn${c.tab===t.id?" active":""}" data-action="tab" data-tab="${t.id}">${j(t.icon)}<span>${t.label}</span></button>`).join("")}
  </nav>`}function tt(){return`<div class="card stack" style="max-width:520px;margin:24px auto;text-align:left">
    <h1>Velkommen til PickUpBuddy</h1>
    <p class="subtle" style="margin:0">Tilføj dit første barn og et ugemål (fx 30 timer), så kan du begynde at registrere aflevering og afhentning.</p>
    <form id="add-child-form" data-form="add-child">
      <div class="form-grid">
        <label class="field full">Barnets navn
          <input name="name" type="text" placeholder="Fx Emma" required maxlength="40" autocomplete="off">
        </label>
        <label class="field">Ugemål (timer)
          <input name="goal" type="number" min="1" max="168" step="0.5" value="30" required>
        </label>
        <div class="field" style="justify-content:flex-end">
          <button class="btn btn-primary" type="submit">${j("plus")} Tilføj barn</button>
        </div>
      </div>
    </form>
  </div>`}function nt(){const e=le(c.selectedWeek).filter(n=>re(n));if(!e.length)return"";const t=e.map(n=>{const s=Y(n);return`${q[w(n).getDay()]} ${w(n).getDate()}.${s?` (${s})`:""}`}).join(" · ");return`<div class="closed-summary">Lukkedage: ${k(t)} · ugemålet sænkes med 1/5 pr. dag</div>`}function st(e){const t=se(e,c.selectedWeek),n=t.effectiveGoal>0?Math.min(100,t.usedHours/t.effectiveGoal*100):0,s=t.overBy>0,a=c.selectedWeek===E(W),r=s?`<span class="badge over">${y(t.overBy)} over mål</span>`:t.remainingHours===0?'<span class="badge good">Mål nået</span>':`<span class="badge">${y(t.remainingHours)} tilbage</span>`,l=t.days.map(({date:g,entry:m,hours:u,isClosed:v,isAbsent:b})=>{const p=H().date===g,f=["day-chip",m?"has-entry":"",p?"selected":"",g===W?"today":"",v?"closed":"",b?"absent":""].filter(Boolean).join(" "),h=q[w(g).getDay()],I=re(g)?Y(g):null,C=I?`${K(g)} · ${I}`:K(g),A=v?"Lukket":b?"Fravær":"",x=m?me(u):"–";return`<button type="button" class="${f}" data-action="pick-day" data-date="${g}" data-child="${e.id}" title="${k(C)}">
      <span class="day-name">${h}</span>
      <span class="day-date">${w(g).getDate()}.</span>
      ${A?`<span class="day-flag">${A}</span>`:`<span class="day-hours">${x}</span>`}
    </button>`}).join("");let i="";if(a){const g=se(e,c.selectedWeek,o.entries.filter(u=>u.id!==H().editingId)),m=ce({weekStatus:g,todayKey:W,dropOffTime:H().date===W&&(H().mode==="all"||H().childId===e.id)?H().start:null});i=`<div id="child-advice-${e.id}">${ae({status:g,advice:m,child:e},"I dag")}</div>`}const d=t.goalReduction>0?`<span class="small" style="color:var(--warning);font-weight:700">−${y(t.goalReduction)} (${t.closedDayCount} lukkedag${t.closedDayCount===1?"":"e"})</span>`:`<span class="small subtle">${t.entries.length} dag${t.entries.length===1?"":"e"}</span>`;return`<div class="card child-card" style="--child-color:${k(e.color)}">
    <div class="row-between">
      <div class="row"><span class="dot" style="background:${k(e.color)}"></span><h3>${k(e.name)}</h3></div>
      ${r}
    </div>
    <div class="row-between" style="margin-top:10px">
      <span class="mono"><strong>${y(t.usedHours)}</strong> <span class="subtle">/ ${y(t.effectiveGoal)}</span></span>
      ${d}
    </div>
    <div class="progress-track"><div class="progress-fill${s?" over":""}" style="width:${n}%"></div></div>
    <div class="day-strip">${l}</div>
    ${i}
  </div>`}function at(){var f;const e=H(),t=re(e.date),n=Y(e.date),s=Ze(e.date),a=o.children.filter(h=>We(h.id,e.date)).map(h=>h.id),r=e.mode==="single"&&a.includes(e.childId),l=e.mode==="all"&&o.children.length>0&&a.length===o.children.length,i=!U(e.date),d=i||t||r||l,g=N(e),m=Ce();let u="";t?u=`<div class="blocked-note">Børnehaven er lukket ${K(e.date)}${n?` (${n})`:""}. Ugemålet sænkes med 1/5.</div>`:i?u='<div class="blocked-note">Weekender vises ikke i oversigten — vælg en hverdag (man–fre).</div>':r?u=`<div class="blocked-note">${k(((f=o.children.find(h=>h.id===e.childId))==null?void 0:f.name)??"Barnet")} er markeret fraværende denne dag. Ugemålet ændres ikke.</div>`:l&&(u='<div class="blocked-note">Alle børn er markeret fraværende denne dag. Ugemålet ændres ikke.</div>');const v=s?`Automatisk: ${n} (kan fjernes)`:"Børnehaven lukket · −1/5 af ugemålet",b=e.mode==="all"&&a.length&&!l?`${a.length} af ${o.children.length} børn fraværende`:"Syg, ferie eller fri · ændrer ikke ugemålet",p=e.mode==="all"?l:r,$=!!e.editingId;return`<div class="card" id="entry-form">
    <div class="row-between" style="margin-bottom:12px">
      <h2>${$?"Redigér tid":"Tilføj tid"}</h2>
      ${$?'<button class="btn btn-ghost btn-sm" type="button" data-action="cancel-edit">Annullér</button>':""}
    </div>
    <div class="mode-switch" role="group" aria-label="Hvem gælder tiden for?">
      <button type="button" data-action="form-mode" data-mode="all" class="${e.mode==="all"?"active":""}">Alle børn</button>
      <button type="button" data-action="form-mode" data-mode="single" class="${e.mode==="single"?"active":""}">Enkelt barn</button>
    </div>
    <form id="time-form" data-form="time" novalidate>
      <div class="form-grid">
        ${e.mode==="single"?`<label class="field full">Barn
          <select name="childId" data-form-field>
            ${o.children.map(h=>`<option value="${h.id}"${h.id===e.childId?" selected":""}>${k(h.name)}</option>`).join("")}
          </select>
        </label>`:""}
        <label class="field full">Dato
          <input name="date" type="date" value="${k(e.date)}" data-form-field required>
        </label>
        <label class="field">Aflevering
          <input name="start" type="time" value="${k(e.start)}" data-form-field ${d?"disabled":""} required>
        </label>
        <label class="field">Afhentning
          <input name="end" type="time" value="${k(e.end)}" data-form-field ${d?"disabled":""} required>
        </label>
      </div>
      <div class="row-between" style="margin-top:12px">
        <span class="subtle">Varighed: <strong id="live-duration" class="mono">${g!==null&&!d?y(g):"—"}</strong></span>
        <button class="btn btn-primary" type="submit" ${d?"disabled":""}>${$?"Gem ændring":e.mode==="all"?"Gem for alle":"Gem tid"}</button>
      </div>
      <div id="form-error" class="error-text" hidden></div>
    </form>
    ${u}
    <div id="live-advice" class="${(m==null?void 0:m.mode)==="all"?"advice-list":""}" style="margin-top:12px">${Le(m,e.date===W?"I dag":"Ugebudget")}</div>
    <div class="day-types">
      <label class="toggle-row">
        <input type="checkbox" data-day-type="closed" ${t?"checked":""}>
        <span class="toggle-text"><span class="toggle-title">Lukkedag</span><span class="toggle-hint">${k(v)}</span></span>
      </label>
      <label class="toggle-row">
        <input type="checkbox" data-day-type="absent" ${p?"checked":""}>
        <span class="toggle-text"><span class="toggle-title">Fravær${e.mode==="all"?" (alle børn)":""}</span><span class="toggle-hint">${k(b)}</span></span>
      </label>
    </div>
  </div>`}function lt(){const e=le(c.selectedWeek),t=o.entries.filter(n=>e.includes(n.date)).sort((n,s)=>s.date.localeCompare(n.date)||n.start.localeCompare(s.start));return t.length?`<div class="card">
    <h2 style="margin-bottom:10px">Registreringer denne uge</h2>
    <div class="entry-list">
      ${t.map(n=>{const s=o.children.find(r=>r.id===n.childId),a=N(n);return`<div class="entry-row">
          <span class="dot" style="background:${k((s==null?void 0:s.color)??"#1f6feb")}"></span>
          <span class="entry-date">${K(n.date)}</span>
          <span class="small subtle" style="min-width:70px">${k((s==null?void 0:s.name)??"")}</span>
          <span class="entry-time">${n.start}–${n.end}</span>
          <span class="entry-hours">${y(a??0)}</span>
          <span class="entry-actions">
            <button class="icon-btn" type="button" data-action="edit-entry" data-id="${n.id}" title="Redigér" aria-label="Redigér">${j("edit")}</button>
            <button class="icon-btn" type="button" data-action="delete-entry" data-id="${n.id}" title="Slet" aria-label="Slet">${j("trash")}</button>
          </span>
        </div>`}).join("")}
    </div>
  </div>`:'<div class="card empty"><div class="big">🗓️</div>Ingen timer registreret i denne uge endnu.</div>'}function it(){return o.children.length?`<div class="view-head">
      <h1>Denne uge</h1>
      <span class="subtle">${o.children.length} barn${o.children.length===1?"":":"} ${o.children.map(e=>k(e.name)).join(", ")}</span>
    </div>
    <div class="week-nav">
      <button class="icon-btn" type="button" data-action="prev-week" aria-label="Forrige uge">${j("left")}</button>
      <div class="week-nav-title">${De(c.selectedWeek)}</div>
      <button class="icon-btn" type="button" data-action="next-week" aria-label="Næste uge">${j("right")}</button>
    </div>
    <button class="btn btn-sm" type="button" data-action="this-week" style="margin-bottom:14px">Gå til denne uge</button>
    ${nt()}
    <div class="week-columns">
      <div class="stack">${o.children.map(st).join("")}</div>
      ${at()}
    </div>
    <div style="margin-top:16px">${lt()}</div>`:tt()}function rt(e,t){var C,A;const n=e.slice(-10),s=e.length?t==="all"?e[e.length-1].totalGoal:((C=e[e.length-1].byChild.find(x=>x.childId===t))==null?void 0:C.goal)??30:t==="all"?o.children.reduce((x,B)=>x+B.weeklyGoalHours,0):((A=o.children.find(x=>x.id===t))==null?void 0:A.weeklyGoalHours)??30,a=n.map(x=>{var B;return t==="all"?x.totalHours:((B=x.byChild.find(O=>O.childId===t))==null?void 0:B.hours)??0}),r=Math.max(s,...a,1)*1.15,l=700,i=250,d=38,g=12,m=16,u=38,v=l-d-g,b=i-m-u,p=x=>m+b*(1-x/r),$=v/Math.max(1,n.length),f=Math.min($*.62,56),h=n.map((x,B)=>{var he;const O=d+B*$+($-f)/2;let J=p(0);const je=(t==="all"?o.children.map(S=>{var G;return{color:S.color,name:S.name,value:((G=x.byChild.find(Be=>Be.childId===S.id))==null?void 0:G.hours)??0}}):[{color:((he=o.children.find(S=>S.id===t))==null?void 0:he.color)??"var(--primary)",name:"",value:a[B]}]).filter(S=>S.value>0).map(S=>{const G=S.value/r*b;return J-=G,`<rect x="${O.toFixed(1)}" y="${J.toFixed(1)}" width="${f.toFixed(1)}" height="${G.toFixed(1)}" rx="3" fill="${k(S.color)}"><title>${De(x.mondayKey)}${S.name?` · ${k(S.name)}`:""}: ${y(S.value)}</title></rect>`}).join(""),Te=`<text x="${(O+f/2).toFixed(1)}" y="${i-12}" text-anchor="middle" font-size="11" fill="${x.isCurrentWeek?"var(--primary)":"var(--muted)"}" font-weight="${x.isCurrentWeek?"700":"400"}">Uge ${ue(x.mondayKey)}</text>`;return`${je}${Te}`}).join(""),I=`<line x1="${d}" y1="${p(s).toFixed(1)}" x2="${l-g}" y2="${p(s).toFixed(1)}" stroke="var(--danger)" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="${l-g}" y="${(p(s)-5).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--danger)" font-weight="650">Mål ${y(s)}</text>`;return`<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${l} ${i}" role="img" aria-label="Timer pr. uge de seneste ${n.length} uger">
    <line x1="${d}" y1="${p(0)}" x2="${l-g}" y2="${p(0)}" stroke="var(--line)"/>
    ${I}
    ${h}
    <text x="${d-6}" y="${p(0)+4}" text-anchor="end" font-size="10" fill="var(--muted)">0</text>
  </svg></div>
  <div class="chart-legend">${t==="all"&&o.children.length>1?o.children.map(x=>`<span class="row" style="gap:5px"><span class="dot" style="background:${k(x.color)}"></span>${k(x.name)}</span>`).join(""):"<span>Søjler: timer pr. uge · stiplet linje: ugemål (denne uge, inkl. lukkedage)</span>"}</div>`}function ot(e){const t=Math.max(1,...e.map(n=>n.average));return e.map(n=>`
    <div class="row" style="gap:8px;margin-bottom:6px">
      <span class="small" style="width:34px;color:var(--muted)">${n.label}</span>
      <div class="progress-track" style="flex:1;margin:0;height:8px"><div class="progress-fill" style="width:${n.average/t*100}%;background:var(--primary)"></div></div>
      <span class="small mono" style="width:54px;text-align:right">${n.hasData?y(n.average):"–"}</span>
    </div>`).join("")}function dt(){if(!o.children.length)return'<div class="card empty"><div class="big">📊</div>Tilføj et barn under Indstillinger for at se statistik.</div>';const e=Ne(o.entries,o.children,E(W),{closedDates:ge()}),t=c.statsChild==="all"||o.children.some(f=>f.id===c.statsChild)?c.statsChild:"all",n=t==="all"?o.children:o.children.filter(f=>f.id===t),s=e.filter(f=>f.totalHours>0),a=e.slice(-4),r=f=>{var h;return t==="all"?f.totalHours:((h=f.byChild.find(I=>I.childId===t))==null?void 0:h.hours)??0},l=s.length?s.reduce((f,h)=>f+r(h),0)/s.length:0,i=a.length?a.reduce((f,h)=>f+r(h),0)/a.length:0,d=o.entries.filter(f=>t==="all"||f.childId===t),g=d.reduce((f,h)=>f+(N(h)??0),0),m=e.filter(f=>{var h;return t==="all"?f.overBy>0:(((h=f.byChild.find(I=>I.childId===t))==null?void 0:h.overBy)??0)>0}).length,u=n.map(f=>Ue(o.entries,e,f)),v=u.length===1?u[0].typicalDropOff:"—",b=u.length===1?u[0].typicalPickUp:"—",p=[1,2,3,4,5].map(f=>{const h=d.filter(I=>{var C;return((C=w(I.date))==null?void 0:C.getDay())===f});return{day:f,label:q[f],hasData:h.length>0,average:h.length?h.reduce((I,C)=>I+(N(C)??0),0)/h.length:0}}),$=[...e].reverse().slice(0,12);return`<div class="view-head">
      <h1>Statistik</h1>
      <div class="segmented">
        <button type="button" class="${t==="all"?"active":""}" data-action="stats-child" data-child="all">Alle børn</button>
        ${o.children.map(f=>`<button type="button" class="${t===f.id?"active":""}" data-action="stats-child" data-child="${f.id}">${k(f.name)}</button>`).join("")}
      </div>
    </div>
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-tile"><div class="label">Gns. pr. uge</div><div class="value">${y(l)}</div><div class="hint">${s.length} uger med timer</div></div>
      <div class="stat-tile"><div class="label">Seneste 4 uger</div><div class="value">${y(i)}</div><div class="hint">Gns. pr. uge</div></div>
      <div class="stat-tile"><div class="label">Timer i alt</div><div class="value">${y(g)}</div><div class="hint">${d.length} dag${d.length===1?"":"e"}</div></div>
      <div class="stat-tile"><div class="label">Uger over mål</div><div class="value">${m}</div><div class="hint">af ${e.length} registrerede uger</div></div>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="row-between" style="margin-bottom:10px"><h2>Timer pr. uge</h2><span class="small subtle">Seneste 10 uger</span></div>
      ${rt(e,t)}
    </div>
    <div class="week-columns">
      <div class="card">
        <h2 style="margin-bottom:12px">Uge for uge</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Uge</th><th>Periode</th><th class="num">Timer</th><th class="num">Mål</th><th class="num">Vs. mål</th><th class="num">Vs. forrige</th></tr></thead>
          <tbody>${$.map((f,h)=>{var O;const I=r(f),C=t==="all"?f.totalGoal:((O=f.byChild.find(J=>J.childId===t))==null?void 0:O.goal)??30,A=I-C,x=$[h+1],B=x?r(x):null;return`<tr>
              <td><strong>Uge ${ue(f.mondayKey)}</strong>${f.isCurrentWeek?' <span class="badge">nu</span>':""}</td>
              <td class="subtle">${Ie(f.mondayKey)}</td>
              <td class="num">${y(I)}</td>
              <td class="num subtle">${y(C)}</td>
              <td class="num ${A>0?"negative":"positive"}">${oe(A)}</td>
              <td class="num">${B===null?"–":oe(I-B)}</td>
            </tr>`}).join("")}</tbody>
        </table></div>
      </div>
      <div class="stack">
        <div class="card">
          <h2 style="margin-bottom:10px">Gennemsnit pr. hverdag</h2>
          ${ot(p)}
        </div>
        <div class="card stack" style="gap:8px">
          <h2>Øjebliksbillede</h2>
          <div class="row-between small"><span class="subtle">Typisk aflevering</span><strong class="mono">${v??"–"}</strong></div>
          <div class="row-between small"><span class="subtle">Typisk afhentning</span><strong class="mono">${b??"–"}</strong></div>
          ${u.length===1?`<div class="row-between small"><span class="subtle">Korteste / længste uge</span><strong class="mono">${y(u[0].minWeek)} / ${y(u[0].maxWeek)}</strong></div>
          <div class="row-between small"><span class="subtle">Gns. pr. dag</span><strong class="mono">${y(u[0].avgDayHours)}</strong></div>
          <div class="row-between small"><span class="subtle">Sidste uge vs. forrige</span><strong class="mono">${u[0].deltaVsLastWeek===null?"–":oe(u[0].deltaVsLastWeek)}</strong></div>`:""}
        </div>
      </div>
    </div>`}function ct(){return`<div class="view-head"><h1>Indstillinger</h1></div>
    <div class="stack">
      <div class="card">
        <h2 style="margin-bottom:6px">Tema</h2>
        <p class="subtle small" style="margin:0 0 10px">Vælg lyst, mørkt eller følg enhedens indstilling.</p>
        <div class="segmented">
          ${[["auto","Auto"],["light","Lyst"],["dark","Mørkt"]].map(([e,t])=>`<button type="button" data-action="theme" data-theme="${e}" class="${o.theme===e?"active":""}">${t}</button>`).join("")}
        </div>
      </div>
      <div class="card">
        <h2 style="margin-bottom:6px">Børn og ugemål</h2>
        <p class="subtle small" style="margin:0 0 10px">Hvert barn har sit eget ugemål (standard 30 timer). En <strong>Lukkedag</strong> sænker alle børns ugemål med 1/5; <strong>Fravær</strong> sænker ikke målet.</p>
        ${o.children.map(e=>{const t=o.entries.filter(n=>n.childId===e.id).length;return`<div class="child-row" data-child-row="${e.id}">
            <input type="color" value="${k(e.color)}" data-child-edit="color" aria-label="Farve for ${k(e.name)}">
            <input type="text" value="${k(e.name)}" data-child-edit="name" maxlength="40" aria-label="Navn" class="grow">
            <label class="field goal-field">Ugemål
              <input type="number" min="1" max="168" step="0.5" value="${e.weeklyGoalHours}" data-child-edit="goal">
            </label>
            <button class="btn btn-sm" type="button" data-action="save-child" data-id="${e.id}">Gem</button>
            <button class="icon-btn" type="button" data-action="delete-child" data-id="${e.id}" title="Slet barn" aria-label="Slet barn">${j("trash")}</button>
            <span class="small subtle" style="width:100%">${t} registrering${t===1?"":"er"}</span>
          </div>`}).join("")}
        <form id="add-child-form" data-form="add-child" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">
          <h3 style="margin-bottom:10px">Tilføj barn</h3>
          <div class="form-grid">
            <label class="field full">Navn
              <input name="name" type="text" placeholder="Fx Emma" required maxlength="40" autocomplete="off">
            </label>
            <label class="field">Ugemål (timer)
              <input name="goal" type="number" min="1" max="168" step="0.5" value="30" required>
            </label>
            <div class="field" style="justify-content:flex-end">
              <button class="btn btn-primary" type="submit">${j("plus")} Tilføj barn</button>
            </div>
          </div>
        </form>
      </div>
      <div class="card stack">
        <h2>Sikkerhedskopi</h2>
        <p class="subtle small" style="margin:0">Data gemmes kun i browseren på denne enhed. Telefon og computer deler altså ikke data automatisk — brug eksport/import til at flytte eller sikkerhedskopiere.</p>
        <div class="row wrap">
          <button class="btn" type="button" data-action="export">${j("download")} Eksportér JSON</button>
          <button class="btn" type="button" data-action="import">${j("upload")} Importér JSON</button>
          <button class="btn btn-danger" type="button" data-action="reset">Nulstil alt</button>
          <input id="import-file" type="file" accept="application/json,.json" hidden>
        </div>
      </div>
      <div class="card small subtle">
        <strong>Om PickUpBuddy</strong><br>
        Registrér aflevering og afhentning én gang pr. hverdag pr. barn. Timerne lægges sammen pr. uge (mandag–fredag). <strong>Lukkedag</strong> (fx danske helligdage, som er forudfyldt og kan rettes) trækker 1/5 fra ugemålet pr. dag; <strong>Fravær</strong> (syg, ferie eller fri) trækker ikke fra, så timerne lettere holdes under målet.<br><br>
        <a href="../HuskeListe/" style="color:var(--accent);font-weight:700">→ HuskeListe</a> · <a href="../" style="color:var(--accent);font-weight:700">→ Drelz</a>
      </div>
    </div>`}function D(){H(),fe();const e=c.tab==="week"?it():c.tab==="stats"?dt():ct();z.innerHTML=`${Qe()}<main class="shell">${e}</main>${et()}<div id="toast" class="toast" hidden></div>`}function ut(){const e=N(c.form),t=document.getElementById("live-duration");t&&(t.textContent=e!==null?y(e):"—");const n=Ce(),s=document.getElementById("live-advice");if(s&&(s.className=(n==null?void 0:n.mode)==="all"?"advice-list":"",s.style.marginTop="12px",s.innerHTML=Le(n,c.form.date===W?"I dag":"Ugebudget")),!n)return;const a=n.mode==="all"?n.items:[{...n,child:n.child}];for(const r of a){const l=document.getElementById(`child-advice-${r.child.id}`);l&&(l.innerHTML=ae(r,"I dag"))}}function ye(e,t,n=null){var s,a,r,l;if(c.form={mode:"single",editingId:(n==null?void 0:n.id)??null,childId:t??((s=c.form)==null?void 0:s.childId)??((a=o.children[0])==null?void 0:a.id)??"",date:e,start:(n==null?void 0:n.start)??"",end:(n==null?void 0:n.end)??""},!n&&c.form.childId){const i=ie(o.entries,c.form.childId,e);c.form.start=i.start,c.form.end=i.end}c.formTouched=!1,D(),c.tab==="week"&&((r=document.getElementById("entry-form"))==null||r.scrollIntoView({behavior:"smooth",block:"center"}),(l=document.querySelector('#time-form [name="start"]'))==null||l.focus({preventScroll:!0}))}function mt(e,t){const n=ee[o.children.length%ee.length],s={id:te(),name:e.trim(),weeklyGoalHours:t,color:n};o.children.push(s),T(),(!c.form||!c.form.childId)&&(c.form=F({childId:s.id})),M(`${s.name} er tilføjet`),D()}function ft(){const e=new Blob([Re(o)],{type:"application/json"}),t=URL.createObjectURL(e),n=document.createElement("a");n.href=t,n.download=`pickupbuddy-${W}.json`,n.click(),URL.revokeObjectURL(t),M("Eksport downloadet")}async function gt(e){try{const t=Ye(await e.text());if(!confirm(`Importér ${t.children.length} børn og ${t.entries.length} registreringer? Det erstatter alle nuværende data.`))return;o=t,c.form=F(),c.statsChild="all",T(),M("Data importeret"),D()}catch(t){alert(`Kunne ikke importere filen:
${t.message}`)}}function ht(e,t){const n=Y(e);o.closedDays=o.closedDays.filter(s=>s!==e),o.excludedHolidays=o.excludedHolidays.filter(s=>s!==e),t?(n&&!o.excludedHolidays.includes(e)||o.closedDays.push(e),o.entries=o.entries.filter(s=>s.date!==e),o.absences=o.absences.filter(s=>s.date!==e),M(n?`Lukkedag: ${n} · ugemålet sænkes med 1/5`:"Lukkedag markeret · ugemålet sænkes med 1/5")):(n&&o.excludedHolidays.push(e),M(n?`${n} er fjernet som lukkedag`:"Lukkedag fjernet")),o.closedDays.sort(),o.excludedHolidays.sort(),T()}function pt(e,t,n){for(const s of n)o.absences=o.absences.filter(a=>!(a.childId===s&&a.date===e)),t&&(o.absences.push({childId:s,date:e}),o.entries=o.entries.filter(a=>!(a.childId===s&&a.date===e)));T(),M(t?"Fravær markeret · ugemålet er uændret":"Fravær fjernet")}z.addEventListener("click",e=>{var s,a,r;const t=e.target.closest("[data-action]");if(!t)return;const n=t.dataset.action;if(n==="tab")c.tab=t.dataset.tab,D(),window.scrollTo({top:0,behavior:"smooth"});else if(n==="toggle-theme")o.theme=ne()==="dark"?"light":"dark",T(),fe(),D();else if(n==="theme")o.theme=t.dataset.theme,T(),D();else if(n==="prev-week"||n==="next-week")c.selectedWeek=R(c.selectedWeek,n==="prev-week"?-7:7),D();else if(n==="this-week")c.selectedWeek=E(W),D();else if(n==="form-mode")H().mode=t.dataset.mode,H().mode==="single"&&!H().childId&&(H().childId=((s=o.children[0])==null?void 0:s.id)??""),H().editingId=null,c.formTouched=!1,D();else if(n==="pick-day"){const l=t.dataset.date,i=o.entries.find(d=>d.childId===t.dataset.child&&d.date===l)??null;ye(l,t.dataset.child,i)}else if(n==="edit-entry"){const l=o.entries.find(i=>i.id===t.dataset.id);l&&ye(l.date,l.childId,l)}else if(n==="cancel-edit")c.form=F(),c.formTouched=!1,D();else if(n==="delete-entry"){const l=o.entries.find(i=>i.id===t.dataset.id);if(!l||!confirm(`Slet registreringen ${K(l.date)} (${l.start}–${l.end})?`))return;o.entries=o.entries.filter(i=>i.id!==l.id),((a=c.form)==null?void 0:a.editingId)===l.id&&(c.form=F()),T(),M("Registrering slettet"),D()}else if(n==="stats-child")c.statsChild=t.dataset.child,D();else if(n==="save-child"){const l=t.closest("[data-child-row]"),i=o.children.find(u=>u.id===(l==null?void 0:l.dataset.childRow));if(!i)return;const d=l.querySelector('[data-child-edit="name"]').value.trim(),g=Number(l.querySelector('[data-child-edit="goal"]').value),m=l.querySelector('[data-child-edit="color"]').value;if(!d)return M("Navn må ikke være tomt");if(!Number.isFinite(g)||g<=0||g>168)return M("Ugemål skal være mellem 1 og 168 timer");i.name=d,i.weeklyGoalHours=g,i.color=m,T(),M("Barn opdateret"),D()}else if(n==="delete-child"){const l=o.children.find(d=>d.id===t.dataset.id);if(!l)return;const i=o.entries.filter(d=>d.childId===l.id).length;if(!confirm(`Slet ${l.name} og alle ${i} registreringer?`))return;o.children=o.children.filter(d=>d.id!==l.id),o.entries=o.entries.filter(d=>d.childId!==l.id),o.absences=o.absences.filter(d=>d.childId!==l.id),c.form=F(),c.statsChild===l.id&&(c.statsChild="all"),T(),M(`${l.name} slettet`),D()}else if(n==="export")ft();else if(n==="import")(r=document.getElementById("import-file"))==null||r.click();else if(n==="reset"){if(!confirm("Slet alle børn, registreringer og lukkedage? Dette kan ikke fortrydes."))return;o={version:2,children:[],entries:[],closedDays:[],excludedHolidays:[],absences:[],theme:o.theme},c.form=F(),c.selectedWeek=E(W),c.statsChild="all",T(),M("Alle data er slettet"),D()}});z.addEventListener("change",e=>{var n,s,a,r;const t=e.target;if(((n=t.dataset)==null?void 0:n.dayType)==="closed")ht(H().date,t.checked),c.form=F({mode:c.form.mode,childId:c.form.childId,date:c.form.date,start:c.form.start,end:c.form.end}),D();else if(((s=t.dataset)==null?void 0:s.dayType)==="absent"){const l=H(),i=l.mode==="all"?o.children.map(d=>d.id):[l.childId];pt(l.date,t.checked,i),D()}else if(((a=t.dataset)==null?void 0:a.formField)!==void 0&&(t.name==="date"||t.name==="childId")){const l=H();if(l[t.name]=t.value,!c.formTouched&&l.childId){const i=ie(o.entries,l.childId,l.date);l.start=i.start,l.end=i.end}D()}else t.id==="import-file"&&((r=t.files)!=null&&r[0])&&gt(t.files[0]).finally(()=>{t.value=""})});z.addEventListener("input",e=>{var n;const t=e.target;if(((n=t.dataset)==null?void 0:n.formField)!==void 0&&c.form&&(t.name==="start"||t.name==="end")){c.form[t.name]=t.value,c.formTouched=!0;const s=document.getElementById("form-error");s&&(s.hidden=!0),ut()}});z.addEventListener("submit",e=>{const t=e.target;if(t.dataset.form==="add-child"){e.preventDefault();const n=t.elements.name.value.trim(),s=Number(t.elements.goal.value);if(!n)return;if(!Number.isFinite(s)||s<=0||s>168)return M("Ugemål skal være mellem 1 og 168 timer");mt(n,s)}else if(t.dataset.form==="time"){e.preventDefault();const n=H(),s={date:n.date,start:n.start,end:n.end},a=Fe(s),r=document.getElementById("form-error"),l=m=>{r&&(r.textContent=m,r.hidden=!1)};if(a)return l(a);if(re(n.date))return l("Børnehaven er lukket denne dag.");const i=(n.mode==="all"?o.children:o.children.filter(m=>m.id===n.childId)).filter(m=>!We(m.id,n.date));if(!i.length)return l("Ingen børn kan registreres denne dag (fravær eller lukket).");for(const m of i){const u={childId:m.id,...s},v=o.entries.find(b=>b.childId===m.id&&b.date===s.date);v?Object.assign(v,n.editingId===v.id?u:{start:u.start,end:u.end}):o.entries.push({id:te(),...u})}o.entries.sort((m,u)=>m.date.localeCompare(u.date));const d=n.mode,g=n.childId;c.form=F({mode:d,childId:g,date:s.date,...ie(o.entries,i[0].id,s.date)}),c.formTouched=!1,T(),M(d==="all"?`Tid gemt for ${i.map(m=>m.name).join(", ")}`:"Tid gemt"),D()}});var $e;const P=($e=window.matchMedia)==null?void 0:$e.call(window,"(prefers-color-scheme: dark)");var ke;(ke=P==null?void 0:P.addEventListener)==null||ke.call(P,"change",()=>{fe(),o.theme==="auto"&&D()});"serviceWorker"in navigator&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Service worker:",e))});D();

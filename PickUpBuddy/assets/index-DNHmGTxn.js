(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const a of document.querySelectorAll('link[rel="modulepreload"]'))s(a);new MutationObserver(a=>{for(const r of a)if(r.type==="childList")for(const i of r.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&s(i)}).observe(document,{childList:!0,subtree:!0});function n(a){const r={};return a.integrity&&(r.integrity=a.integrity),a.referrerPolicy&&(r.referrerPolicy=a.referrerPolicy),a.crossOrigin==="use-credentials"?r.credentials="include":a.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function s(a){if(a.ep)return;a.ep=!0;const r=n(a);fetch(a.href,r)}})();const Y=["søn","man","tir","ons","tor","fre","lør"],X=["jan","feb","mar","apr","maj","jun","jul","aug","sep","okt","nov","dec"],Q=[1,2,3,4,5],ee=e=>String(e).padStart(2,"0");function q(e){return`${e.getFullYear()}-${ee(e.getMonth()+1)}-${ee(e.getDate())}`}function w(e){if(typeof e!="string")return null;const t=/^(\d{4})-(\d{2})-(\d{2})$/.exec(e);if(!t)return null;const n=new Date(Number(t[1]),Number(t[2])-1,Number(t[3]));return q(n)!==e?null:n}function z(e,t){const n=w(e);return n?(n.setDate(n.getDate()+t),q(n)):null}function E(e){const t=w(e);return t?z(e,-((t.getDay()+6)%7)):null}function we(e){const t=E(e);return t?Array.from({length:7},(n,s)=>z(t,s)):[]}function re(e){return we(e).filter(t=>U(t))}function U(e){const t=w(e);return!!t&&Q.includes(t.getDay())}function Ie(e,t){return Math.max(0,e*(Q.length-Math.min(Q.length,Math.max(0,t)))/Q.length)}function me(e){const t=w(e);if(!t)return null;const n=new Date(t);n.setDate(t.getDate()+4-(t.getDay()+6)%7);const s=new Date(n.getFullYear(),0,1);return Math.ceil(((n-s)/864e5+1)/7)}function K(e){const t=w(e);return t?`${Y[t.getDay()]} ${t.getDate()}. ${X[t.getMonth()]}`:""}function De(e){const t=we(e);if(t.length!==7)return"";const n=w(t[0]),s=w(t[6]);return n.getMonth()===s.getMonth()?`${n.getDate()}.–${s.getDate()}. ${X[s.getMonth()]} ${s.getFullYear()}`:`${n.getDate()}. ${X[n.getMonth()]} – ${s.getDate()}. ${X[s.getMonth()]} ${s.getFullYear()}`}function Me(e){return`Uge ${me(e)} · ${De(e)}`}function M(e){if(typeof e!="string")return null;const t=/^(\d{1,2}):(\d{2})$/.exec(e.trim());if(!t)return null;const n=Number(t[1]),s=Number(t[2]);return n<0||n>23||s<0||s>59?null:n*60+s}function ce(e){if(!Number.isFinite(e))return null;const t=(Math.round(e)%1440+1440)%1440;return`${ee(Math.floor(t/60))}:${ee(t%60)}`}function fe(e){if(!Number.isFinite(e))return"0";const t=Math.round(e*100)/100;return String(t).replace(".",",").replace(/,0+$/,"").replace(/\.0+$/,"")}function $(e){return`${fe(e)} t`}function de(e){const t=Math.round(e*100)/100;return t===0?"0 t":`${t>0?"+":"−"}${fe(Math.abs(t))} t`}function N(e){const t=M(e==null?void 0:e.start),n=M(e==null?void 0:e.end);return t===null||n===null||n<=t?null:(n-t)/60}function Ae(e){return w(e==null?void 0:e.date)?U(e.date)?M(e==null?void 0:e.start)===null||M(e==null?void 0:e.end)===null?"Indtast gyldige klokkeslæt.":M(e.end)<=M(e.start)?"Afhentning skal være efter aflevering.":null:"Weekender vises ikke — vælg en hverdag (man–fre).":"Vælg en gyldig dato."}function te(e){return e.reduce((t,n)=>t+(N(n)??0),0)}function Ee(e,t,n,s,a={}){const r=re(s),i=a.closedDates instanceof Set?a.closedDates:new Set(a.closedDates??[]),o=a.absences instanceof Set?a.absences:new Set(a.absences??[]),d=e.filter(p=>p.childId===t&&r.includes(p.date)),h=new Map(d.map(p=>[p.date,p])),f=r.map(p=>{const y=h.get(p)??null;return{date:p,entry:y,hours:y?N(y)??0:0,isClosed:i.has(p),isAbsent:o.has(p)}}),m=f.filter(p=>p.isClosed).length,b=Ie(n,m),c=te(d);return{mondayKey:s,childId:t,goal:n,effectiveGoal:b,goalReduction:n-b,closedDayCount:m,usedHours:c,remainingHours:b-c,overBy:Math.max(0,c-b),days:f,entries:d}}function ue({weekStatus:e,todayKey:t,dropOffTime:n=null}){const s=e.days.find(v=>v.date===t)??null,a=!!s,r=!!(s!=null&&s.isClosed||s!=null&&s.isAbsent),i=!!(s!=null&&s.entry),o=e.remainingHours,d=Math.max(0,o),h=e.days.filter(v=>v.date>=t&&!v.entry&&!v.isClosed&&!v.isAbsent).length,f=h>0?d/h:0,m=d,b=Math.min(m,f);let c=null,p=null,y=!1;const g=M(n);if(g!==null&&a&&!i&&!r&&m>0){const v=g+Math.round(m*60),I=g+Math.round(b*60);c=v<1440?ce(v):null,p=I<1440?ce(I):null,y=v>=1440}return{todayInWeek:a,todayUnavailable:r,todayClosed:!!(s!=null&&s.isClosed),todayAbsent:!!(s!=null&&s.isAbsent),hasTodayEntry:i,todayHours:(s==null?void 0:s.hours)??0,remainingHours:o,overBy:Math.max(0,-o),daysLeft:h,paceHours:f,hardLimitHours:m,suggestedHours:b,latestPickup:c,suggestedPickup:p,clipped:y}}function Ne(e,t){const n=new Map;for(const s of e){const a=E(s.date);!a||t&&a>t||(n.has(a)||n.set(a,[]),n.get(a).push(s))}return n}function Oe(e,t,n,s={}){const a=Ne(e,n),r=s.closedDates instanceof Set?s.closedDates:new Set(s.closedDates??[]),i=a.size?[...a.keys()].sort():n?[n]:[];if(!i.length)return[];const o=i[0],d=i[i.length-1],h=[];for(let f=o;f<=d&&f;f=z(f,7)){const m=a.get(f)??[],b=re(f).filter(p=>r.has(p)).length,c=t.map(p=>{const y=m.filter(I=>I.childId===p.id),g=te(y),v=Ie(p.weeklyGoalHours,b);return{childId:p.id,hours:g,goal:v,overBy:Math.max(0,g-v),days:y.length}});if(h.push({mondayKey:f,totalHours:c.reduce((p,y)=>p+y.hours,0),totalGoal:c.reduce((p,y)=>p+y.goal,0),overBy:c.reduce((p,y)=>p+y.overBy,0),byChild:c}),h.length>260)break}return h.map((f,m)=>({...f,isCurrentWeek:f.mondayKey===n,deltaVsPrevious:m>0?f.totalHours-h[m-1].totalHours:null}))}function Ue(e,t){const n=new Map,s=new Map;for(const a of e){if(t&&a.childId!==t)continue;const r=w(a.date);if(!r)continue;const i=r.getDay();n.set(i,(n.get(i)??0)+(N(a)??0)),s.set(i,(s.get(i)??0)+1)}return[1,2,3,4,5,0,6].map(a=>({day:a,label:Y[a],count:s.get(a)??0,average:s.get(a)?n.get(a)/s.get(a):0,hasData:s.has(a)}))}function ve(e,t){const n=e.map(r=>M(r[t])).filter(r=>r!==null).sort((r,i)=>r-i);if(!n.length)return null;const s=Math.floor(n.length/2),a=n.length%2?n[s]:(n[s-1]+n[s])/2;return ce(a)}function Ge(e,t,n){const s=e.filter(m=>m.childId===n.id),r=t.filter(m=>m.byChild.some(b=>b.childId===n.id&&b.hours>0)).map(m=>{var b;return((b=m.byChild.find(c=>c.childId===n.id))==null?void 0:b.hours)??0}),i=t.slice(-4),o=t.length>=2?t[t.length-2]:null,d=t.length>=3?t[t.length-3]:null,h=t[t.length-1]??null,f=m=>{var b;return((b=m==null?void 0:m.byChild.find(c=>c.childId===n.id))==null?void 0:b.hours)??null};return{totalHours:te(s),totalDays:s.length,avgWeekHours:r.length?r.reduce((m,b)=>m+b,0)/r.length:0,avgLast4Weeks:i.length?i.reduce((m,b)=>m+(f(b)??0),0)/i.length:0,avgDayHours:s.length?te(s)/s.length:0,minWeek:r.length?Math.min(...r):0,maxWeek:r.length?Math.max(...r):0,weeksOverGoal:t.filter(m=>{var b;return(((b=m.byChild.find(c=>c.childId===n.id))==null?void 0:b.overBy)??0)>0}).length,lastWeekHours:f(o),previousWeekHours:f(d),deltaVsLastWeek:f(o)!==null&&f(d)!==null?f(o)-f(d):null,currentWeekHours:f(h)??0,typicalDropOff:ve(s,"start"),typicalPickUp:ve(s,"end"),weekdayAverages:Ue(e,n.id)}}function Pe(e){const t=e%19,n=Math.floor(e/100),s=e%100,a=Math.floor(n/4),r=n%4,i=Math.floor((n+8)/25),o=Math.floor((n-i+1)/3),d=(19*t+n-a-o+15)%30,h=Math.floor(s/4),f=s%4,m=(32+2*r+2*h-d-f)%7,b=Math.floor((t+11*d+22*m)/451),c=Math.floor((d+m-7*b+114)/31),p=(d+m-7*b+114)%31+1;return new Date(e,c-1,p)}function He(e){const t=Pe(e),n=r=>z(q(t),r),s=(r,i)=>q(new Date(e,r-1,i)),a=new Map;return a.set(s(1,1),"Nytår"),a.set(n(-2),"Langfredag"),a.set(n(0),"Påskedag"),a.set(n(1),"2. påskedag"),a.set(s(5,1),"Første maj"),a.set(n(39),"Kristi Himmelfartsdag"),a.set(n(49),"Pinse"),a.set(n(50),"2. pinsedag"),e<=2023&&a.set(n(26),"Store Bededag"),a.set(s(12,24),"Juleaften"),a.set(s(12,25),"1. juledag"),a.set(s(12,26),"2. juledag"),a}function J(e){const t=w(e);return t?He(t.getFullYear()).get(e)??null:null}function Ve(e,t=[]){const n=new Set([new Date().getFullYear(),...t]);for(const r of[...e.closedDays??[],...e.excludedHolidays??[]]){const i=w(r);i&&n.add(i.getFullYear())}for(const r of e.entries??[]){const i=w(r.date);i&&n.add(i.getFullYear())}const s=new Set((e.closedDays??[]).filter(r=>w(r))),a=new Set(e.excludedHolidays??[]);for(const r of n)for(const i of He(r).keys())a.has(i)||s.add(i);return s}const Se="pickupbuddy.v1",ne=["#c89b3c","#38bdf8","#6fae5a","#a78bfa","#e07a5f","#6aa6ff"],qe=["auto","light","dark"],V={start:"08:00",end:"15:30"};function be(){return{version:3,children:[],entries:[],closedDays:[],excludedHolidays:[],absences:[],theme:"dark",defaults:{...V},lastMode:"all"}}function se(){return`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,9)}`}function ye(e){return Array.isArray(e)?[...new Set(e.filter(t=>w(t)&&U(t)))].sort():[]}function We(e){if(!e||typeof e!="object"||Array.isArray(e))throw new Error("Filen indeholder ikke gyldige PickUpBuddy-data.");const t=[],n=new Set;for(const c of Array.isArray(e.children)?e.children:[]){if(!c||typeof c!="object")continue;const p=typeof c.name=="string"?c.name.trim():"";if(!p)continue;const y=typeof c.id=="string"&&c.id&&!n.has(c.id)?c.id:se();n.add(y);const g=Number(c.weeklyGoalHours);t.push({id:y,name:p,weeklyGoalHours:Number.isFinite(g)&&g>0&&g<=168?g:30,color:typeof c.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(c.color)?c.color:ne[t.length%ne.length]})}const s=[],a=new Set;for(const c of Array.isArray(e.entries)?e.entries:[]){if(!c||typeof c!="object"||!w(c.date)||!U(c.date)||!n.has(c.childId)||M(c.start)===null||M(c.end)===null||M(c.end)<=M(c.start))continue;const p=`${c.childId}|${c.date}`;a.has(p)||(a.add(p),s.push({id:typeof c.id=="string"&&c.id?c.id:se(),childId:c.childId,date:c.date,start:c.start,end:c.end}))}s.sort((c,p)=>c.date.localeCompare(p.date));const r=[],i=new Set;for(const c of Array.isArray(e.absences)?e.absences:[]){if(!c||!n.has(c.childId)||!w(c.date)||!U(c.date))continue;const p=`${c.childId}|${c.date}`;i.has(p)||(i.add(p),r.push({childId:c.childId,date:c.date}))}const o=e.defaults&&typeof e.defaults=="object"?e.defaults:{},d=M(o.start)!==null?o.start:V.start,h=M(o.end)!==null?o.end:V.end,f=M(h)>M(d)?{start:d,end:h}:{...V},b=Number(e.version)<3&&e.theme==="auto"||!qe.includes(e.theme)?"dark":e.theme;return{version:3,children:t,entries:s,closedDays:ye(e.closedDays),excludedHolidays:ye(e.excludedHolidays),absences:r,theme:b,defaults:f,lastMode:e.lastMode==="single"?"single":"all"}}function Ke(){try{const e=localStorage.getItem(Se);return e?We(JSON.parse(e)):be()}catch(e){return console.warn("Kunne ikke læse gemte data:",e),be()}}function Re(e){localStorage.setItem(Se,JSON.stringify(e))}function Ye(e){return JSON.stringify(e,null,2)}function ze(e){return We(JSON.parse(e))}function Je(e,t,n=null){return e.filter(a=>a.childId===t&&(!n||a.date<n)).sort((a,r)=>r.date.localeCompare(a.date))[0]??null}function R(e,t,n,s=V){const a=Je(e,t,n);if(a)return{start:a.start,end:a.end};const r=e.filter(i=>{var o,d;return i.childId===t&&i.date<n&&((o=w(i.date))==null?void 0:o.getDay())===((d=w(n))==null?void 0:d.getDay())}).sort((i,o)=>o.date.localeCompare(i.date))[0];return r?{start:r.start,end:r.end}:{start:s.start,end:s.end}}function _e(){return q(new Date)}let l=Ke();const T=_e(),u={tab:"week",selectedWeek:E(T),statsChild:"all",form:null,formTouched:!1,toastTimer:null},_=document.getElementById("app");function k(e){return String(e??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}const Ze={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2 2-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-2.8v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1-2-2 .1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3v-2.8h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 2-2 .1.1a1.7 1.7 0 0 0 1.9.3h.1A1.7 1.7 0 0 0 9.2 4.7V4h2.8v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 2 2-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21v2.8h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',left:'<path d="m15 18-6-6 6-6"/>',right:'<path d="m9 18 6-6-6-6"/>',edit:'<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',plus:'<path d="M12 5v14M5 12h14"/>',download:'<path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v3h16v-3"/>',upload:'<path d="M12 15V3m0 0 4 4m-4-4L8 7M4 17v3h16v-3"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',moon:'<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'};function j(e){return`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Ze[e]}</svg>`}function ae(){var e;return l.theme!=="auto"?l.theme:(e=window.matchMedia)!=null&&e.call(window,"(prefers-color-scheme: dark)").matches?"dark":"light"}function ge(){const e=ae();document.body.classList.toggle("light",e==="light"),document.documentElement.dataset.theme=e;const t=document.querySelector('meta[name="theme-color"]');t&&(t.content=e==="light"?"#eceef4":"#0c0e17")}function W(){try{Re(l)}catch(e){S("Kunne ikke gemme data i browseren."),console.error(e)}}function S(e){const t=document.getElementById("toast");t&&(t.textContent=e,t.hidden=!1,clearTimeout(u.toastTimer),u.toastTimer=setTimeout(()=>{t.hidden=!0},2800))}function he(){return Ve(l,[u.selectedWeek])}function Xe(e){return!!J(e)&&!l.excludedHolidays.includes(e)}function oe(e){return he().has(e)}function Ce(e,t){return l.absences.some(n=>n.childId===e&&n.date===t)}function Qe(e){return new Set(l.absences.filter(t=>t.childId===e).map(t=>t.date))}function le(e,t,n=l.entries){return Ee(n,e.id,e.weeklyGoalHours,t,{closedDates:he(),absences:Qe(e.id)})}function F(e={}){var a;const t=((a=l.children[0])==null?void 0:a.id)??"",n=T,s=t?R(l.entries,t,n,l.defaults):{...l.defaults};return{mode:l.lastMode==="single"?"single":"all",editingId:null,childId:t,date:n,start:s.start,end:s.end,...e}}function H(){return u.form||(u.form=F()),u.form.childId&&!l.children.some(e=>e.id===u.form.childId)&&(u.form=F()),u.form}function Te(){const e=H(),t=E(e.date);if(!t)return null;const n=l.entries.filter(a=>a.id!==e.editingId),s=e.date===T?e.start:null;if(e.mode==="single"){const a=l.children.find(o=>o.id===e.childId);if(!a)return null;const r=le(a,t,n),i=ue({weekStatus:r,todayKey:e.date,dropOffTime:s});return{mode:"single",child:a,status:r,advice:i}}return{mode:"all",items:l.children.map(a=>{const r=le(a,t,n),i=ue({weekStatus:r,todayKey:e.date,dropOffTime:s});return{child:a,status:r,advice:i}})}}function ie({status:e,advice:t,child:n},s,a=!1){const r=$(e.effectiveGoal),i=e.goalReduction>0?`<div class="small" style="margin-top:4px">Ugemål nedsat med ${$(e.goalReduction)} (${e.closedDayCount} lukkedag${e.closedDayCount===1?"":"e"})</div>`:"",o=a?`<div class="row" style="margin-bottom:6px"><span class="dot" style="background:${k(n.color)}"></span><strong>${k(n.name)}</strong><span class="spacer"></span><span class="small">${$(e.usedHours)} / ${r}</span></div>`:"";if(t.todayUnavailable){const h=t.todayClosed?"Børnehaven er lukket i dag":`${k((n==null?void 0:n.name)??"Barnet")} er fraværende i dag`;return`<div class="advice warn">${o}<strong>${s}: ${h}</strong>
      <div class="small">${$(t.remainingHours)} tilbage${t.daysLeft?` · ${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage (ca. ${$(t.paceHours)}/dag)`:""}.</div>${i}</div>`}if(t.overBy>0)return`<div class="advice over">${o}<strong>${s}: målet er overskredet</strong>
      <div class="small">${$(t.overBy)} over ${r}${t.daysLeft?` · ${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage`:""}.</div>${i}</div>`;if(t.hasTodayEntry)return`<div class="advice">${o}<strong>${s}</strong>
      <div class="small">I dag: ${$(t.todayHours)} · ${$(t.remainingHours)} tilbage${t.daysLeft?` fordelt på ${t.daysLeft} dag${t.daysLeft===1?"":"e"} (ca. ${$(t.paceHours)}/dag)`:""}.</div>${i}</div>`;let d="";return t.latestPickup?d=`<div class="advice-times">
      <div class="advice-time"><div class="label">Seneste hentning i dag</div><div class="value">${t.latestPickup}</div></div>
      <div class="advice-time"><div class="label">Forslag (i rytme)</div><div class="value">${t.suggestedPickup??"—"}</div></div>
    </div>`:t.suggestedPickup?d=`<div class="advice-times">
      <div class="advice-time"><div class="label">Forslag (i rytme)</div><div class="value">${t.suggestedPickup}</div></div>
      <div class="advice-time"><div class="label">Seneste hentning</div><div class="value">Hele dagen</div></div>
    </div>`:t.clipped||t.remainingHours<=0?d='<div class="small" style="margin-top:6px">Der er plads til hele dagen i dag uden at overskride målet.</div>':d='<div class="small" style="margin-top:6px">Indtast afleveringstid for at se seneste hentetid i dag.</div>',`<div class="advice${t.remainingHours===0?" warn":""}">${o}
    <strong>${s}: ${$(t.remainingHours)} tilbage</strong>
    <div class="small">${t.daysLeft} dag${t.daysLeft===1?"":"e"} tilbage i ugen · ca. ${$(t.paceHours)} pr. dag for at ramme ${r}</div>
    ${d}${i}</div>`}function Le(e,t,n=!1){return e?e.mode==="single"?ie({...e,child:e.child},t,n):e.items.map(s=>ie(s,t,!0)).join(""):""}function et(){const e=[{id:"week",label:"Uge",icon:"clock"},{id:"stats",label:"Statistik",icon:"chart"},{id:"settings",label:"Indstillinger",icon:"settings"}],t=ae()==="dark"?"sun":"moon",n=ae()==="dark"?"Skift til lyst tema":"Skift til mørkt tema";return`<header class="topbar">
    <div class="topbar-inner">
      <a class="drelz-logo" href="../" title="Drelz · Front Page"><img src="./drelz-logo.png" alt="Drelz"></a>
      <h1>PickUpBuddy</h1>
      <nav class="desktop-nav" aria-label="Hovedmenu">
        ${e.map(s=>`<button class="nav-btn${u.tab===s.id?" active":""}" data-action="tab" data-tab="${s.id}">${s.label}</button>`).join("")}
        <button class="icon-btn theme-btn" type="button" data-action="toggle-theme" title="${n}" aria-label="${n}">${j(t)}</button>
      </nav>
      <button class="icon-btn theme-btn desktop-theme" type="button" data-action="toggle-theme" title="${n}" aria-label="${n}">${j(t)}</button>
    </div>
  </header>`}function tt(){return`<nav class="bottom-nav" aria-label="Hovedmenu">
    ${[{id:"week",label:"Uge",icon:"clock"},{id:"stats",label:"Statistik",icon:"chart"},{id:"settings",label:"Indstillinger",icon:"settings"}].map(t=>`<button class="nav-btn${u.tab===t.id?" active":""}" data-action="tab" data-tab="${t.id}">${j(t.icon)}<span>${t.label}</span></button>`).join("")}
  </nav>`}function nt(){return`<div class="card stack" style="max-width:520px;margin:24px auto;text-align:left">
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
  </div>`}function st(){const e=re(u.selectedWeek).filter(n=>oe(n));if(!e.length)return"";const t=e.map(n=>{const s=J(n);return`${Y[w(n).getDay()]} ${w(n).getDate()}.${s?` (${s})`:""}`}).join(" · ");return`<div class="closed-summary">Lukkedage: ${k(t)} · ugemålet sænkes med 1/5 pr. dag</div>`}function at(e){const t=le(e,u.selectedWeek),n=t.effectiveGoal>0?Math.min(100,t.usedHours/t.effectiveGoal*100):0,s=t.overBy>0,a=u.selectedWeek===E(T),r=s?`<span class="badge over">${$(t.overBy)} over mål</span>`:t.remainingHours===0?'<span class="badge good">Mål nået</span>':`<span class="badge">${$(t.remainingHours)} tilbage</span>`,i=t.days.map(({date:h,entry:f,hours:m,isClosed:b,isAbsent:c})=>{const p=H().date===h,g=["day-chip",f?"has-entry":"",p?"selected":"",h===T?"today":"",b?"closed":"",c?"absent":""].filter(Boolean).join(" "),v=Y[w(h).getDay()],I=oe(h)?J(h):null,L=I?`${K(h)} · ${I}`:K(h),A=b?"Lukket":c?"Fravær":"",x=f?fe(m):"–";return`<button type="button" class="${g}" data-action="pick-day" data-date="${h}" data-child="${e.id}" title="${k(L)}">
      <span class="day-name">${v}</span>
      <span class="day-date">${w(h).getDate()}.</span>
      ${A?`<span class="day-flag">${A}</span>`:`<span class="day-hours">${x}</span>`}
    </button>`}).join("");let o="";if(a){const h=le(e,u.selectedWeek,l.entries.filter(m=>m.id!==H().editingId)),f=ue({weekStatus:h,todayKey:T,dropOffTime:H().date===T&&(H().mode==="all"||H().childId===e.id)?H().start:null});o=`<div id="child-advice-${e.id}">${ie({status:h,advice:f,child:e},"I dag")}</div>`}const d=t.goalReduction>0?`<span class="small" style="color:var(--warning);font-weight:700">−${$(t.goalReduction)} (${t.closedDayCount} lukkedag${t.closedDayCount===1?"":"e"})</span>`:`<span class="small subtle">${t.entries.length} dag${t.entries.length===1?"":"e"}</span>`;return`<div class="card child-card" style="--child-color:${k(e.color)}">
    <div class="row-between">
      <div class="row"><span class="dot" style="background:${k(e.color)}"></span><h3>${k(e.name)}</h3></div>
      ${r}
    </div>
    <div class="row-between" style="margin-top:10px">
      <span class="mono"><strong>${$(t.usedHours)}</strong> <span class="subtle">/ ${$(t.effectiveGoal)}</span></span>
      ${d}
    </div>
    <div class="progress-track"><div class="progress-fill${s?" over":""}" style="width:${n}%"></div></div>
    <div class="day-strip">${i}</div>
    ${o}
  </div>`}function lt(){var g;const e=H(),t=oe(e.date),n=J(e.date),s=Xe(e.date),a=l.children.filter(v=>Ce(v.id,e.date)).map(v=>v.id),r=e.mode==="single"&&a.includes(e.childId),i=e.mode==="all"&&l.children.length>0&&a.length===l.children.length,o=!U(e.date),d=o||t||r||i,h=N(e),f=Te();let m="";t?m=`<div class="blocked-note">Børnehaven er lukket ${K(e.date)}${n?` (${n})`:""}. Ugemålet sænkes med 1/5.</div>`:o?m='<div class="blocked-note">Weekender vises ikke i oversigten — vælg en hverdag (man–fre).</div>':r?m=`<div class="blocked-note">${k(((g=l.children.find(v=>v.id===e.childId))==null?void 0:g.name)??"Barnet")} er markeret fraværende denne dag. Ugemålet ændres ikke.</div>`:i&&(m='<div class="blocked-note">Alle børn er markeret fraværende denne dag. Ugemålet ændres ikke.</div>');const b=s?`Automatisk: ${n} (kan fjernes)`:"Børnehaven lukket · −1/5 af ugemålet",c=e.mode==="all"&&a.length&&!i?`${a.length} af ${l.children.length} børn fraværende`:"Syg, ferie eller fri · ændrer ikke ugemålet",p=e.mode==="all"?i:r,y=!!e.editingId;return`<div class="card" id="entry-form">
    <div class="row-between" style="margin-bottom:12px">
      <h2>${y?"Redigér tid":"Tilføj tid"}</h2>
      ${y?'<button class="btn btn-ghost btn-sm" type="button" data-action="cancel-edit">Annullér</button>':""}
    </div>
    <div class="mode-switch" role="group" aria-label="Hvem gælder tiden for?">
      <button type="button" data-action="form-mode" data-mode="all" class="${e.mode==="all"?"active":""}">Alle børn</button>
      <button type="button" data-action="form-mode" data-mode="single" class="${e.mode==="single"?"active":""}">Enkelt barn</button>
    </div>
    <form id="time-form" data-form="time" novalidate>
      <div class="form-grid">
        ${e.mode==="single"?`<label class="field full">Barn
          <select name="childId" data-form-field>
            ${l.children.map(v=>`<option value="${v.id}"${v.id===e.childId?" selected":""}>${k(v.name)}</option>`).join("")}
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
        <span class="subtle">Varighed: <strong id="live-duration" class="mono">${h!==null&&!d?$(h):"—"}</strong></span>
        <button class="btn btn-primary" type="submit" ${d?"disabled":""}>${y?"Gem ændring":e.mode==="all"?"Gem for alle":"Gem tid"}</button>
      </div>
      <div id="form-error" class="error-text" hidden></div>
    </form>
    ${m}
    <div id="live-advice" class="${(f==null?void 0:f.mode)==="all"?"advice-list":""}" style="margin-top:12px">${Le(f,e.date===T?"I dag":"Ugebudget")}</div>
    <div class="day-types">
      <label class="toggle-row">
        <input type="checkbox" data-day-type="closed" ${t?"checked":""}>
        <span class="toggle-text"><span class="toggle-title">Lukkedag</span><span class="toggle-hint">${k(b)}</span></span>
      </label>
      <label class="toggle-row">
        <input type="checkbox" data-day-type="absent" ${p?"checked":""}>
        <span class="toggle-text"><span class="toggle-title">Fravær${e.mode==="all"?" (alle børn)":""}</span><span class="toggle-hint">${k(c)}</span></span>
      </label>
    </div>
  </div>`}function it(){const e=re(u.selectedWeek),t=l.entries.filter(n=>e.includes(n.date)).sort((n,s)=>s.date.localeCompare(n.date)||n.start.localeCompare(s.start));return t.length?`<div class="card">
    <h2 style="margin-bottom:10px">Registreringer denne uge</h2>
    <div class="entry-list">
      ${t.map(n=>{const s=l.children.find(r=>r.id===n.childId),a=N(n);return`<div class="entry-row">
          <span class="dot" style="background:${k((s==null?void 0:s.color)??"#1f6feb")}"></span>
          <span class="entry-date">${K(n.date)}</span>
          <span class="small subtle" style="min-width:70px">${k((s==null?void 0:s.name)??"")}</span>
          <span class="entry-time">${n.start}–${n.end}</span>
          <span class="entry-hours">${$(a??0)}</span>
          <span class="entry-actions">
            <button class="icon-btn" type="button" data-action="edit-entry" data-id="${n.id}" title="Redigér" aria-label="Redigér">${j("edit")}</button>
            <button class="icon-btn" type="button" data-action="delete-entry" data-id="${n.id}" title="Slet" aria-label="Slet">${j("trash")}</button>
          </span>
        </div>`}).join("")}
    </div>
  </div>`:'<div class="card empty"><div class="big">🗓️</div>Ingen timer registreret i denne uge endnu.</div>'}function rt(){return l.children.length?`<div class="view-head">
      <h1>Denne uge</h1>
      <span class="subtle">${l.children.length} barn${l.children.length===1?"":":"} ${l.children.map(e=>k(e.name)).join(", ")}</span>
    </div>
    <div class="week-nav">
      <button class="icon-btn" type="button" data-action="prev-week" aria-label="Forrige uge">${j("left")}</button>
      <div class="week-nav-title">${Me(u.selectedWeek)}</div>
      <button class="icon-btn" type="button" data-action="next-week" aria-label="Næste uge">${j("right")}</button>
    </div>
    <button class="btn btn-sm" type="button" data-action="this-week" style="margin-bottom:14px">Gå til denne uge</button>
    ${st()}
    <div class="week-columns">
      <div class="stack">${l.children.map(at).join("")}</div>
      ${lt()}
    </div>
    <div style="margin-top:16px">${it()}</div>`:nt()}function ot(e,t){var L,A;const n=e.slice(-10),s=e.length?t==="all"?e[e.length-1].totalGoal:((L=e[e.length-1].byChild.find(x=>x.childId===t))==null?void 0:L.goal)??30:t==="all"?l.children.reduce((x,B)=>x+B.weeklyGoalHours,0):((A=l.children.find(x=>x.id===t))==null?void 0:A.weeklyGoalHours)??30,a=n.map(x=>{var B;return t==="all"?x.totalHours:((B=x.byChild.find(O=>O.childId===t))==null?void 0:B.hours)??0}),r=Math.max(s,...a,1)*1.15,i=700,o=250,d=38,h=12,f=16,m=38,b=i-d-h,c=o-f-m,p=x=>f+c*(1-x/r),y=b/Math.max(1,n.length),g=Math.min(y*.62,56),v=n.map((x,B)=>{var pe;const O=d+B*y+(y-g)/2;let Z=p(0);const je=(t==="all"?l.children.map(C=>{var G;return{color:C.color,name:C.name,value:((G=x.byChild.find(Fe=>Fe.childId===C.id))==null?void 0:G.hours)??0}}):[{color:((pe=l.children.find(C=>C.id===t))==null?void 0:pe.color)??"var(--primary)",name:"",value:a[B]}]).filter(C=>C.value>0).map(C=>{const G=C.value/r*c;return Z-=G,`<rect x="${O.toFixed(1)}" y="${Z.toFixed(1)}" width="${g.toFixed(1)}" height="${G.toFixed(1)}" rx="3" fill="${k(C.color)}"><title>${Me(x.mondayKey)}${C.name?` · ${k(C.name)}`:""}: ${$(C.value)}</title></rect>`}).join(""),Be=`<text x="${(O+g/2).toFixed(1)}" y="${o-12}" text-anchor="middle" font-size="11" fill="${x.isCurrentWeek?"var(--primary)":"var(--muted)"}" font-weight="${x.isCurrentWeek?"700":"400"}">Uge ${me(x.mondayKey)}</text>`;return`${je}${Be}`}).join(""),I=`<line x1="${d}" y1="${p(s).toFixed(1)}" x2="${i-h}" y2="${p(s).toFixed(1)}" stroke="var(--danger)" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="${i-h}" y="${(p(s)-5).toFixed(1)}" text-anchor="end" font-size="11" fill="var(--danger)" font-weight="650">Mål ${$(s)}</text>`;return`<div class="chart-wrap"><svg class="chart" viewBox="0 0 ${i} ${o}" role="img" aria-label="Timer pr. uge de seneste ${n.length} uger">
    <line x1="${d}" y1="${p(0)}" x2="${i-h}" y2="${p(0)}" stroke="var(--line)"/>
    ${I}
    ${v}
    <text x="${d-6}" y="${p(0)+4}" text-anchor="end" font-size="10" fill="var(--muted)">0</text>
  </svg></div>
  <div class="chart-legend">${t==="all"&&l.children.length>1?l.children.map(x=>`<span class="row" style="gap:5px"><span class="dot" style="background:${k(x.color)}"></span>${k(x.name)}</span>`).join(""):"<span>Søjler: timer pr. uge · stiplet linje: ugemål (denne uge, inkl. lukkedage)</span>"}</div>`}function dt(e){const t=Math.max(1,...e.map(n=>n.average));return e.map(n=>`
    <div class="row" style="gap:8px;margin-bottom:6px">
      <span class="small" style="width:34px;color:var(--muted)">${n.label}</span>
      <div class="progress-track" style="flex:1;margin:0;height:8px"><div class="progress-fill" style="width:${n.average/t*100}%;background:var(--primary)"></div></div>
      <span class="small mono" style="width:54px;text-align:right">${n.hasData?$(n.average):"–"}</span>
    </div>`).join("")}function ct(){if(!l.children.length)return'<div class="card empty"><div class="big">📊</div>Tilføj et barn under Indstillinger for at se statistik.</div>';const e=Oe(l.entries,l.children,E(T),{closedDates:he()}),t=u.statsChild==="all"||l.children.some(g=>g.id===u.statsChild)?u.statsChild:"all",n=t==="all"?l.children:l.children.filter(g=>g.id===t),s=e.filter(g=>g.totalHours>0),a=e.slice(-4),r=g=>{var v;return t==="all"?g.totalHours:((v=g.byChild.find(I=>I.childId===t))==null?void 0:v.hours)??0},i=s.length?s.reduce((g,v)=>g+r(v),0)/s.length:0,o=a.length?a.reduce((g,v)=>g+r(v),0)/a.length:0,d=l.entries.filter(g=>t==="all"||g.childId===t),h=d.reduce((g,v)=>g+(N(v)??0),0),f=e.filter(g=>{var v;return t==="all"?g.overBy>0:(((v=g.byChild.find(I=>I.childId===t))==null?void 0:v.overBy)??0)>0}).length,m=n.map(g=>Ge(l.entries,e,g)),b=m.length===1?m[0].typicalDropOff:"—",c=m.length===1?m[0].typicalPickUp:"—",p=[1,2,3,4,5].map(g=>{const v=d.filter(I=>{var L;return((L=w(I.date))==null?void 0:L.getDay())===g});return{day:g,label:Y[g],hasData:v.length>0,average:v.length?v.reduce((I,L)=>I+(N(L)??0),0)/v.length:0}}),y=[...e].reverse().slice(0,12);return`<div class="view-head">
      <h1>Statistik</h1>
      <div class="segmented">
        <button type="button" class="${t==="all"?"active":""}" data-action="stats-child" data-child="all">Alle børn</button>
        ${l.children.map(g=>`<button type="button" class="${t===g.id?"active":""}" data-action="stats-child" data-child="${g.id}">${k(g.name)}</button>`).join("")}
      </div>
    </div>
    <div class="stats-grid" style="margin-bottom:16px">
      <div class="stat-tile"><div class="label">Gns. pr. uge</div><div class="value">${$(i)}</div><div class="hint">${s.length} uger med timer</div></div>
      <div class="stat-tile"><div class="label">Seneste 4 uger</div><div class="value">${$(o)}</div><div class="hint">Gns. pr. uge</div></div>
      <div class="stat-tile"><div class="label">Timer i alt</div><div class="value">${$(h)}</div><div class="hint">${d.length} dag${d.length===1?"":"e"}</div></div>
      <div class="stat-tile"><div class="label">Uger over mål</div><div class="value">${f}</div><div class="hint">af ${e.length} registrerede uger</div></div>
    </div>
    <div class="card" style="margin-bottom:16px">
      <div class="row-between" style="margin-bottom:10px"><h2>Timer pr. uge</h2><span class="small subtle">Seneste 10 uger</span></div>
      ${ot(e,t)}
    </div>
    <div class="week-columns">
      <div class="card">
        <h2 style="margin-bottom:12px">Uge for uge</h2>
        <div class="table-wrap"><table>
          <thead><tr><th>Uge</th><th>Periode</th><th class="num">Timer</th><th class="num">Mål</th><th class="num">Vs. mål</th><th class="num">Vs. forrige</th></tr></thead>
          <tbody>${y.map((g,v)=>{var O;const I=r(g),L=t==="all"?g.totalGoal:((O=g.byChild.find(Z=>Z.childId===t))==null?void 0:O.goal)??30,A=I-L,x=y[v+1],B=x?r(x):null;return`<tr>
              <td><strong>Uge ${me(g.mondayKey)}</strong>${g.isCurrentWeek?' <span class="badge">nu</span>':""}</td>
              <td class="subtle">${De(g.mondayKey)}</td>
              <td class="num">${$(I)}</td>
              <td class="num subtle">${$(L)}</td>
              <td class="num ${A>0?"negative":"positive"}">${de(A)}</td>
              <td class="num">${B===null?"–":de(I-B)}</td>
            </tr>`}).join("")}</tbody>
        </table></div>
      </div>
      <div class="stack">
        <div class="card">
          <h2 style="margin-bottom:10px">Gennemsnit pr. hverdag</h2>
          ${dt(p)}
        </div>
        <div class="card stack" style="gap:8px">
          <h2>Øjebliksbillede</h2>
          <div class="row-between small"><span class="subtle">Typisk aflevering</span><strong class="mono">${b??"–"}</strong></div>
          <div class="row-between small"><span class="subtle">Typisk afhentning</span><strong class="mono">${c??"–"}</strong></div>
          ${m.length===1?`<div class="row-between small"><span class="subtle">Korteste / længste uge</span><strong class="mono">${$(m[0].minWeek)} / ${$(m[0].maxWeek)}</strong></div>
          <div class="row-between small"><span class="subtle">Gns. pr. dag</span><strong class="mono">${$(m[0].avgDayHours)}</strong></div>
          <div class="row-between small"><span class="subtle">Sidste uge vs. forrige</span><strong class="mono">${m[0].deltaVsLastWeek===null?"–":de(m[0].deltaVsLastWeek)}</strong></div>`:""}
        </div>
      </div>
    </div>`}function ut(){return`<div class="view-head"><h1>Indstillinger</h1></div>
    <div class="stack">
      <div class="card">
        <h2 style="margin-bottom:6px">Tema</h2>
        <p class="subtle small" style="margin:0 0 10px">Vælg lyst, mørkt eller følg enhedens indstilling.</p>
        <div class="segmented">
          ${[["auto","Auto"],["light","Lyst"],["dark","Mørkt"]].map(([e,t])=>`<button type="button" data-action="theme" data-theme="${e}" class="${l.theme===e?"active":""}">${t}</button>`).join("")}
        </div>
      </div>
      <div class="card" id="settings-defaults">
        <h2 style="margin-bottom:6px">Standardtider</h2>
        <p class="subtle small" style="margin:0 0 10px">Bruges som udgangspunkt for nye dage, når et barn ikke allerede har en tidligere registrering.</p>
        <div class="form-grid">
          <label class="field">Aflevering
            <input type="time" data-default-field="start" value="${k(l.defaults.start)}" required>
          </label>
          <label class="field">Afhentning
            <input type="time" data-default-field="end" value="${k(l.defaults.end)}" required>
          </label>
        </div>
      </div>
      <div class="card">
        <h2 style="margin-bottom:6px">Børn og ugemål</h2>
        <p class="subtle small" style="margin:0 0 10px">Hvert barn har sit eget ugemål (standard 30 timer). En <strong>Lukkedag</strong> sænker alle børns ugemål med 1/5; <strong>Fravær</strong> sænker ikke målet.</p>
        ${l.children.map(e=>{const t=l.entries.filter(n=>n.childId===e.id).length;return`<div class="child-row" data-child-row="${e.id}">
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
    </div>`}function D(){H(),ge();const e=u.tab==="week"?rt():u.tab==="stats"?ct():ut();_.innerHTML=`${et()}<main class="shell">${e}</main>${tt()}<div id="toast" class="toast" hidden></div>`}function mt(){const e=N(u.form),t=document.getElementById("live-duration");t&&(t.textContent=e!==null?$(e):"—");const n=Te(),s=document.getElementById("live-advice");if(s&&(s.className=(n==null?void 0:n.mode)==="all"?"advice-list":"",s.style.marginTop="12px",s.innerHTML=Le(n,u.form.date===T?"I dag":"Ugebudget")),!n)return;const a=n.mode==="all"?n.items:[{...n,child:n.child}];for(const r of a){const i=document.getElementById(`child-advice-${r.child.id}`);i&&(i.innerHTML=ie(r,"I dag"))}}function $e(e,t,n=null){var a,r,i,o;const s=l.lastMode==="single"?"single":"all";if(u.form={mode:s,editingId:s==="single"?(n==null?void 0:n.id)??null:null,childId:t??((a=u.form)==null?void 0:a.childId)??((r=l.children[0])==null?void 0:r.id)??"",date:e,start:(n==null?void 0:n.start)??"",end:(n==null?void 0:n.end)??""},!n&&u.form.childId){const d=R(l.entries,u.form.childId,e,l.defaults);u.form.start=d.start,u.form.end=d.end}u.formTouched=!1,D(),u.tab==="week"&&((i=document.getElementById("entry-form"))==null||i.scrollIntoView({behavior:"smooth",block:"center"}),(o=document.querySelector('#time-form [name="start"]'))==null||o.focus({preventScroll:!0}))}function ft(e,t){const n=ne[l.children.length%ne.length],s={id:se(),name:e.trim(),weeklyGoalHours:t,color:n};l.children.push(s),W(),(!u.form||!u.form.childId)&&(u.form=F({childId:s.id})),S(`${s.name} er tilføjet`),D()}function gt(){const e=new Blob([Ye(l)],{type:"application/json"}),t=URL.createObjectURL(e),n=document.createElement("a");n.href=t,n.download=`pickupbuddy-${T}.json`,n.click(),URL.revokeObjectURL(t),S("Eksport downloadet")}async function ht(e){try{const t=ze(await e.text());if(!confirm(`Importér ${t.children.length} børn og ${t.entries.length} registreringer? Det erstatter alle nuværende data.`))return;l=t,u.form=F(),u.statsChild="all",W(),S("Data importeret"),D()}catch(t){alert(`Kunne ikke importere filen:
${t.message}`)}}function pt(e,t){const n=J(e);l.closedDays=l.closedDays.filter(s=>s!==e),l.excludedHolidays=l.excludedHolidays.filter(s=>s!==e),t?(n&&!l.excludedHolidays.includes(e)||l.closedDays.push(e),l.entries=l.entries.filter(s=>s.date!==e),l.absences=l.absences.filter(s=>s.date!==e),S(n?`Lukkedag: ${n} · ugemålet sænkes med 1/5`:"Lukkedag markeret · ugemålet sænkes med 1/5")):(n&&l.excludedHolidays.push(e),S(n?`${n} er fjernet som lukkedag`:"Lukkedag fjernet")),l.closedDays.sort(),l.excludedHolidays.sort(),W()}function vt(e,t,n){for(const s of n)l.absences=l.absences.filter(a=>!(a.childId===s&&a.date===e)),t&&(l.absences.push({childId:s,date:e}),l.entries=l.entries.filter(a=>!(a.childId===s&&a.date===e)));W(),S(t?"Fravær markeret · ugemålet er uændret":"Fravær fjernet")}_.addEventListener("click",e=>{var s,a,r;const t=e.target.closest("[data-action]");if(!t)return;const n=t.dataset.action;if(n==="tab")u.tab=t.dataset.tab,D(),window.scrollTo({top:0,behavior:"smooth"});else if(n==="toggle-theme")l.theme=ae()==="dark"?"light":"dark",W(),ge(),D();else if(n==="theme")l.theme=t.dataset.theme,W(),D();else if(n==="prev-week"||n==="next-week")u.selectedWeek=z(u.selectedWeek,n==="prev-week"?-7:7),D();else if(n==="this-week")u.selectedWeek=E(T),D();else if(n==="form-mode")l.lastMode=t.dataset.mode==="single"?"single":"all",W(),H().mode=l.lastMode,H().mode==="single"&&!H().childId&&(H().childId=((s=l.children[0])==null?void 0:s.id)??""),H().editingId=null,u.formTouched=!1,D();else if(n==="pick-day"){const i=t.dataset.date,o=l.entries.find(d=>d.childId===t.dataset.child&&d.date===i)??null;$e(i,t.dataset.child,o)}else if(n==="edit-entry"){const i=l.entries.find(o=>o.id===t.dataset.id);i&&(l.lastMode="single",W(),$e(i.date,i.childId,i))}else if(n==="cancel-edit")u.form=F(),u.formTouched=!1,D();else if(n==="delete-entry"){const i=l.entries.find(o=>o.id===t.dataset.id);if(!i||!confirm(`Slet registreringen ${K(i.date)} (${i.start}–${i.end})?`))return;l.entries=l.entries.filter(o=>o.id!==i.id),((a=u.form)==null?void 0:a.editingId)===i.id&&(u.form=F()),W(),S("Registrering slettet"),D()}else if(n==="stats-child")u.statsChild=t.dataset.child,D();else if(n==="save-child"){const i=t.closest("[data-child-row]"),o=l.children.find(m=>m.id===(i==null?void 0:i.dataset.childRow));if(!o)return;const d=i.querySelector('[data-child-edit="name"]').value.trim(),h=Number(i.querySelector('[data-child-edit="goal"]').value),f=i.querySelector('[data-child-edit="color"]').value;if(!d)return S("Navn må ikke være tomt");if(!Number.isFinite(h)||h<=0||h>168)return S("Ugemål skal være mellem 1 og 168 timer");o.name=d,o.weeklyGoalHours=h,o.color=f,W(),S("Barn opdateret"),D()}else if(n==="delete-child"){const i=l.children.find(d=>d.id===t.dataset.id);if(!i)return;const o=l.entries.filter(d=>d.childId===i.id).length;if(!confirm(`Slet ${i.name} og alle ${o} registreringer?`))return;l.children=l.children.filter(d=>d.id!==i.id),l.entries=l.entries.filter(d=>d.childId!==i.id),l.absences=l.absences.filter(d=>d.childId!==i.id),u.form=F(),u.statsChild===i.id&&(u.statsChild="all"),W(),S(`${i.name} slettet`),D()}else if(n==="export")gt();else if(n==="import")(r=document.getElementById("import-file"))==null||r.click();else if(n==="reset"){if(!confirm("Slet alle børn, registreringer og lukkedage? Dette kan ikke fortrydes."))return;l={version:3,children:[],entries:[],closedDays:[],excludedHolidays:[],absences:[],theme:l.theme,defaults:{...l.defaults},lastMode:l.lastMode},u.form=F(),u.selectedWeek=E(T),u.statsChild="all",W(),S("Alle data er slettet"),D()}});_.addEventListener("change",e=>{var n,s,a,r,i;const t=e.target;if(((n=t.dataset)==null?void 0:n.defaultField)!==void 0){const o=document.getElementById("settings-defaults"),d=o.querySelector('[data-default-field="start"]').value,h=o.querySelector('[data-default-field="end"]').value;if(M(d)===null||M(h)===null||M(h)<=M(d)){S("Afhentning skal være efter aflevering"),o.querySelector('[data-default-field="start"]').value=l.defaults.start,o.querySelector('[data-default-field="end"]').value=l.defaults.end;return}if(l.defaults={start:d,end:h},!u.formTouched&&u.form){const f=R(l.entries,u.form.childId,u.form.date,l.defaults);u.form.start=f.start,u.form.end=f.end}W(),S("Standardtider gemt")}else if(((s=t.dataset)==null?void 0:s.dayType)==="closed")pt(H().date,t.checked),u.form=F({mode:u.form.mode,childId:u.form.childId,date:u.form.date,start:u.form.start,end:u.form.end}),D();else if(((a=t.dataset)==null?void 0:a.dayType)==="absent"){const o=H(),d=o.mode==="all"?l.children.map(h=>h.id):[o.childId];vt(o.date,t.checked,d),D()}else if(((r=t.dataset)==null?void 0:r.formField)!==void 0&&(t.name==="date"||t.name==="childId")){const o=H();if(o[t.name]=t.value,!u.formTouched&&o.childId){const d=R(l.entries,o.childId,o.date,l.defaults);o.start=d.start,o.end=d.end}D()}else t.id==="import-file"&&((i=t.files)!=null&&i[0])&&ht(t.files[0]).finally(()=>{t.value=""})});_.addEventListener("input",e=>{var n;const t=e.target;if(((n=t.dataset)==null?void 0:n.formField)!==void 0&&u.form&&(t.name==="start"||t.name==="end")){u.form[t.name]=t.value,u.formTouched=!0;const s=document.getElementById("form-error");s&&(s.hidden=!0),mt()}});_.addEventListener("submit",e=>{const t=e.target;if(t.dataset.form==="add-child"){e.preventDefault();const n=t.elements.name.value.trim(),s=Number(t.elements.goal.value);if(!n)return;if(!Number.isFinite(s)||s<=0||s>168)return S("Ugemål skal være mellem 1 og 168 timer");ft(n,s)}else if(t.dataset.form==="time"){e.preventDefault();const n=H(),s={date:n.date,start:n.start,end:n.end},a=Ae(s),r=document.getElementById("form-error"),i=f=>{r&&(r.textContent=f,r.hidden=!1)};if(a)return i(a);if(oe(n.date))return i("Børnehaven er lukket denne dag.");const o=(n.mode==="all"?l.children:l.children.filter(f=>f.id===n.childId)).filter(f=>!Ce(f.id,n.date));if(!o.length)return i("Ingen børn kan registreres denne dag (fravær eller lukket).");for(const f of o){const m={childId:f.id,...s},b=l.entries.find(c=>c.childId===f.id&&c.date===s.date);b?Object.assign(b,n.editingId===b.id?m:{start:m.start,end:m.end}):l.entries.push({id:se(),...m})}l.entries.sort((f,m)=>f.date.localeCompare(m.date));const d=n.mode,h=n.childId;u.form=F({mode:d,childId:h,date:s.date,...R(l.entries,o[0].id,s.date,l.defaults)}),u.formTouched=!1,W(),S(d==="all"?`Tid gemt for ${o.map(f=>f.name).join(", ")}`:"Tid gemt"),D()}});var ke;const P=(ke=window.matchMedia)==null?void 0:ke.call(window,"(prefers-color-scheme: dark)");var xe;(xe=P==null?void 0:P.addEventListener)==null||xe.call(P,"change",()=>{ge(),l.theme==="auto"&&D()});"serviceWorker"in navigator&&window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Service worker:",e))});D();

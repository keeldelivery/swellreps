let modalOrigin=null;
function focusKey(el){
 if(!el||el===document.body)return null;
 if(el.id)return {id:el.id};
 const group=el.closest?.('[data-check]');if(group)return {group:group.dataset.check,value:el.dataset.chipValue};
 for(const key of ['action','rest','inventoryZone','chipValue'])if(el.dataset?.[key]!=null)return {key,value:el.dataset[key],n:el.dataset.n};
 return null;
}
export function rememberFocus(){return focusKey(document.activeElement);}
function findFocus(key){
 if(!key)return null;if(key.id)return document.getElementById(key.id);
 if(key.group)return [...document.querySelectorAll('[data-check] .chip')].find(el=>el.parentElement.dataset.check===key.group&&el.dataset.chipValue===key.value);
 return [...document.querySelectorAll('button')].find(el=>el.dataset[key.key]===key.value&&el.dataset.n===key.n);
}
export function restoreFocus(key){
 const dialog=document.querySelector('[role=dialog]');
 if(dialog){
  if(!modalOrigin)modalOrigin=key;
  const nodes=()=>[...dialog.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),summary,[tabindex="0"]')].filter(el=>el.getClientRects().length&&!el.closest('[inert]'));
  const target=findFocus(key);(target&&dialog.contains(target)?target:nodes()[0]||dialog).focus?.({preventScroll:true});
  dialog.addEventListener('keydown',event=>{if(event.key!=='Tab')return;const list=nodes(),first=list[0],last=list.at(-1);if(!first){event.preventDefault();return;}if(event.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){event.preventDefault();last.focus();}else if(!event.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){event.preventDefault();first.focus();}});
 }else{
  const target=findFocus(modalOrigin||key);modalOrigin=null;target?.focus?.({preventScroll:true});
 }
}

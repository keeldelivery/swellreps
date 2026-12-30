// Keep the separator and zeroes visible. Validation of the resulting dose stays
// in the session command; a keyboard hint alone never validates an input.
function maskedTime(value) {
 const text=String(value??'');
 if(/[^0-9:]/.test(text))return null;
 if(text.includes(':')){
  const [minutes,seconds,...extra]=text.split(':');
  if(extra.length||minutes.length>3||seconds.length>2)return null;
  return (minutes||'0').padStart(2,'0')+':'+seconds.padEnd(2,'0');
 }
 if(text.length>5)return null;
 const digits=text.padStart(4,'0');return digits.slice(0,-2)+':'+digits.slice(-2);
}
function bindTimeMasks(){
 for(const el of document.querySelectorAll('input[type="number"]')){
  el.addEventListener('keydown',event=>{if(!event.ctrlKey&&!event.metaKey&&event.key?.length===1&&!/[0-9.,]/.test(event.key))event.preventDefault();});
  el.addEventListener('beforeinput',event=>{if(event.data&&/[^0-9.,]/.test(event.data))event.preventDefault();});
  el.addEventListener('paste',event=>{const text=event.clipboardData?.getData('text');if(text!=null&&!/^\d*(?:[.,]\d*)?$/.test(text.trim()))event.preventDefault();});
 }

 for(const el of document.querySelectorAll('[data-target-time],[data-actual-time],[data-time-text],#library-target[data-library-field="seconds"]')){
  el.setAttribute?.('inputmode','numeric');
  const notify=()=>{if(typeof Event!=='undefined')el.dispatchEvent?.(new Event('input',{bubbles:true}));};
  const remember=()=>{el.dataset.maskValue=maskedTime(el.value)||'00:00';};
  remember();el.addEventListener('focus',remember);
  el.addEventListener('beforeinput',event=>{
   const type=event.inputType||'',data=event.data||'';
   if(type.startsWith('insert')&&/[^0-9:]/.test(data)){event.preventDefault();return;}
   if(type.startsWith('delete')){
    event.preventDefault();
    const value=el.value,start=el.selectionStart??value.length,end=el.selectionEnd??start;
    let at=start;
    const digits=[...value];
    if(end>start){for(let i=start;i<end;i++)if(digits[i]!==':')digits[i]='0';}
    else{
     at=type==='deleteContentForward'?start:start-1;
     if(digits[at]===':')at+=type==='deleteContentForward'?1:-1;
     if(at>=0&&at<digits.length)digits[at]='0';
    }
    el.value=digits.join('');remember();el.dataset.committedTime='';
    el.setSelectionRange?.(Math.max(0,at),Math.max(0,at));notify();
   }else if(type==='insertText'&&/^\d$/.test(data)){
    event.preventDefault();
    const value=el.value,start=el.selectionStart??value.length,end=el.selectionEnd??start;
    if(start===value.length||start===0&&end===value.length){
     const digits=(start===0&&end===value.length?'0000':value.replace(':',''))+data;
     const next=digits.slice(-Math.max(4,value.length-1));el.value=next.slice(0,-2)+':'+next.slice(-2);
     el.setSelectionRange?.(el.value.length,el.value.length);
    }else{
     const digits=[...value];let at=value[start]===':'?start+1:start;
     for(let i=start;i<end;i++)if(digits[i]!==':')digits[i]='0';
     digits[at]=data;el.value=digits.join('');at++;if(value[at]===':')at++;
     el.setSelectionRange?.(at,at);
    }
    remember();el.dataset.committedTime='';notify();
   }
  });
  el.addEventListener('paste',event=>{
   const text=event.clipboardData?.getData('text');if(text==null)return;
   event.preventDefault();const value=maskedTime(text.trim());
   if(value!=null){el.value=value;remember();el.dataset.committedTime='';notify();}
  });
  el.addEventListener('input',()=>{
   const next=maskedTime(el.value);
   el.value=next??el.dataset.maskValue??'00:00';remember();el.dataset.committedTime='';
  });
 }
}
export {maskedTime,bindTimeMasks};

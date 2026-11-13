// Optional profile extension; does not participate in workout generation or recovery.
export function validMetricDate(value) {
 return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value+'T12:00:00Z')) && new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
}
export function validateBodyMetrics(value) {
 if(value===undefined)return;
 const fail=()=>{throw Error('Invalid body measurements. No data was imported.');};
 if(!value||typeof value!=='object'||Array.isArray(value))fail();
 if(value.heightCm!=null && (typeof value.heightCm!=='number'||!Number.isFinite(value.heightCm)||value.heightCm<100||value.heightCm>250))fail();
 if(!Array.isArray(value.measurements)||value.measurements.length>10000)fail();
 const ids=new Set();
 for(const row of value.measurements){
  if(!row||typeof row.id!=='string'||!row.id||row.id.length>100||ids.has(row.id)||!validMetricDate(row.date)||typeof row.kg!=='number'||!Number.isFinite(row.kg)||row.kg<20||row.kg>500)fail();
  ids.add(row.id);
 }
 if(value.reminderEnabled!=null&&typeof value.reminderEnabled!=='boolean')fail();
 if(value.snoozeUntil!=null&&!validMetricDate(value.snoozeUntil))fail();
}
export function bodyBMI(heightCm,kg){
 if(!Number.isFinite(heightCm)||heightCm<100||heightCm>250||!Number.isFinite(kg)||kg<20||kg>500)return null;
 return kg/((heightCm/100)**2);
}
export function weightSeries(metrics){return [...(metrics?.measurements||[])].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));}
export function weightReminderDue(metrics,today){
 if(!metrics?.reminderEnabled||!validMetricDate(today)||metrics.snoozeUntil&&metrics.snoozeUntil>today)return false;
 const last=weightSeries(metrics).at(-1);
 return !last||Date.parse(today)-Date.parse(last.date)>=7*86400000;
}

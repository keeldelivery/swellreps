// Canonical storage is SI. Unit choice affects presentation and explicit user input only.
const UNIT_FACTORS={weight:2.2046226218487757,distance:0.621371192237334,speed:0.621371192237334,height:1/2.54};
function displayUnitValue(value,kind,imperial){if(value===''||value==null)return '';const n=Number(value);return Number.isFinite(n)?Number((n*(imperial?(UNIT_FACTORS[kind]||1):1)).toFixed(kind==='distance'?3:2)):value;}
function canonicalUnitValue(value,kind,imperial){if(value===''||value==null)return '';const n=Number(String(value).replace(',','.'));return Number.isFinite(n)?n/(imperial?(UNIT_FACTORS[kind]||1):1):NaN;}
function heightFeetInches(cm){if(!Number.isFinite(cm))return '';const inches=cm/2.54,feet=Math.floor(inches/12);return feet+'′ '+Number((inches-feet*12).toFixed(1))+'″';}
function parseFeetInches(value){const m=String(value).trim().match(/^(\d+)\s*(?:['′]|ft)\s*(\d+(?:\.\d+)?)?\s*(?:["″]|in)?$/i);if(!m||+m[1]<3||+(m[2]||0)>=12)return NaN;return (+m[1]*12+ +(m[2]||0))*2.54;}
function unitDisplayText(text,imperial){
 if(!imperial)return text;
 const unit='kg|кг|km/h|км/год|км/ч|km|км|cm|см';
 const kind=u=>/^(kg|кг)$/.test(u)?'weight':/^(cm|см)$/.test(u)?'height':u.includes('/')?'speed':'distance';
 const label={weight:'lb',height:'in',speed:'mph',distance:'mi'};
 return String(text).replace(new RegExp('(\\d+(?:\\.\\d+)?)\\s*('+unit+')(?![a-zа-яіїєґ])','gi'),(_,n,u)=>displayUnitValue(n,kind(u),true)+' '+label[kind(u)])
 .replace(new RegExp('(?<![a-zа-яіїєґ])('+unit+')(?![a-zа-яіїєґ])','gi'),u=>label[kind(u)]);
}
export { displayUnitValue, canonicalUnitValue, heightFeetInches, parseFeetInches, unitDisplayText };

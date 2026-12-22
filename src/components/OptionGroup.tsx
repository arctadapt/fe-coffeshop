import { Check } from 'lucide-react';
import { money } from '../cart';
import type { Addon } from '../types';
const names:Record<string,string>={size:'Ukuran',milk:'Susu',sugar:'Tingkat manis',ice:'Es',topping:'Topping',extra:'Tambahan',spice:'Rempah',coffee_bean:'Biji kopi'};
export function OptionGroup({type,options,selected,onSelect,showPrice=false}:{type:string;options:Addon[];selected:string;onSelect:(addon:Addon)=>void;showPrice?:boolean}) {return <fieldset className="option-group"><legend>{names[type]||type}</legend><div className="option-grid">{options.map(option=><label className="option" key={option.id}><input type="radio" name={`option-${type}`} checked={selected===option.id} onChange={()=>onSelect(option)}/><span>{selected===option.id&&<Check className="check-mark"/>}{option.name}{showPrice&&option.price>0&&<small>+{money(option.price)}</small>}</span></label>)}</div></fieldset>;}

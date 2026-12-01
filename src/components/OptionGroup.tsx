import { Check } from 'lucide-react';
import type { Addon } from '../types';
const names:Record<string,string>={size:'Ukuran',milk:'Susu',sugar:'Tingkat manis',ice:'Es',topping:'Topping',extra:'Tambahan',spice:'Rempah',coffee_bean:'Biji kopi'};
export function OptionGroup({type,options,selected,onSelect}:{type:string;options:Addon[];selected:string;onSelect:(addon:Addon)=>void}) {return <fieldset className="option-group"><legend>{names[type]||type}</legend><div className="option-grid">{options.map(option=><label className="option" key={option.id}><input type="radio" name={`option-${type}`} checked={selected===option.id} onChange={()=>onSelect(option)}/><span>{selected===option.id&&<Check className="check-mark"/>}{option.name}</span></label>)}</div></fieldset>;}

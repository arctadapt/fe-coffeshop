import { money } from '../cart';
import { useAnimatedNumber } from '../motion/animate-number';
export function Price({value,animate=true}:{value:number;animate?:boolean}) { const shown=useAnimatedNumber(value); return <span className="price" aria-label={money(value)}>{money(animate?shown:value)}</span>; }

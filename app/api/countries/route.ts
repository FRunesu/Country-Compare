import { NextResponse } from 'next/server';
type RestCountry = { cca2?:string; cca3?:string; name?:{common?:string}; currencies?:Record<string,unknown> };
export async function GET(){
  try{
    const response=await fetch('https://restcountries.com/v3.1/all?fields=cca2,cca3,name,currencies',{next:{revalidate:604800}});
    if(!response.ok) throw new Error('Country provider unavailable');
    const data=await response.json() as RestCountry[];
    const countries=data.filter(x=>x.cca2&&x.cca3&&x.name?.common&&x.currencies).map(x=>({code:x.cca2!,iso3:x.cca3!,name:x.name!.common!,currency:Object.keys(x.currencies!)[0]})).sort((a,b)=>a.name.localeCompare(b.name));
    return NextResponse.json(countries,{headers:{'Cache-Control':'s-maxage=604800, stale-while-revalidate=2592000'}});
  }catch(error){return NextResponse.json({error:error instanceof Error?error.message:'Country provider unavailable'},{status:502});}
}


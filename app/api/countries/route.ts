import { NextResponse } from 'next/server';
type RestCountry = { cca2?:string; cca3?:string; name?:{common?:string}; currencies?:Record<string,unknown> };
const fallbackCountries = [
  ['US','USA','United States','USD'],['CA','CAN','Canada','CAD'],['ZW','ZWE','Zimbabwe','USD'],['GB','GBR','United Kingdom','GBP'],['DE','DEU','Germany','EUR'],['PT','PRT','Portugal','EUR'],['AE','ARE','United Arab Emirates','AED'],['AU','AUS','Australia','AUD'],['ZA','ZAF','South Africa','ZAR'],['SG','SGP','Singapore','SGD'],['MX','MEX','Mexico','MXN'],['BR','BRA','Brazil','BRL'],['AR','ARG','Argentina','ARS'],['CL','CHL','Chile','CLP'],['CO','COL','Colombia','COP'],['CR','CRI','Costa Rica','CRC'],['JM','JAM','Jamaica','JMD'],['NG','NGA','Nigeria','NGN'],['KE','KEN','Kenya','KES'],['GH','GHA','Ghana','GHS'],['EG','EGY','Egypt','EGP'],['MA','MAR','Morocco','MAD'],['IN','IND','India','INR'],['PK','PAK','Pakistan','PKR'],['BD','BGD','Bangladesh','BDT'],['LK','LKA','Sri Lanka','LKR'],['CN','CHN','China','CNY'],['JP','JPN','Japan','JPY'],['KR','KOR','South Korea','KRW'],['TH','THA','Thailand','THB'],['VN','VNM','Vietnam','VND'],['MY','MYS','Malaysia','MYR'],['ID','IDN','Indonesia','IDR'],['PH','PHL','Philippines','PHP'],['NZ','NZL','New Zealand','NZD'],['CH','CHE','Switzerland','CHF'],['SE','SWE','Sweden','SEK'],['NO','NOR','Norway','NOK'],['DK','DNK','Denmark','DKK'],['NL','NLD','Netherlands','EUR'],['ES','ESP','Spain','EUR'],['IT','ITA','Italy','EUR'],['FR','FRA','France','EUR'],['IE','IRL','Ireland','EUR'],['PL','POL','Poland','PLN'],['CZ','CZE','Czechia','CZK'],['RO','ROU','Romania','RON'],['TR','TUR','Türkiye','TRY'],['IL','ISR','Israel','ILS'],['SA','SAU','Saudi Arabia','SAR'],['QA','QAT','Qatar','QAR']
].map(([code,iso3,name,currency])=>({code,iso3,name,currency}));
export async function GET(){
  try{
    const response=await fetch('https://restcountries.com/v3.1/all?fields=cca2,cca3,name,currencies',{next:{revalidate:604800}});
    if(!response.ok) throw new Error('Country provider unavailable');
    const data=await response.json() as RestCountry[];
    const countries=data.filter(x=>x.cca2&&x.cca3&&x.name?.common&&x.currencies).map(x=>({code:x.cca2!,iso3:x.cca3!,name:x.name!.common!,currency:Object.keys(x.currencies!)[0]})).sort((a,b)=>a.name.localeCompare(b.name));
    return NextResponse.json(countries,{headers:{'Cache-Control':'s-maxage=604800, stale-while-revalidate=2592000'}});
  }catch(error){return NextResponse.json(fallbackCountries,{headers:{'Cache-Control':'s-maxage=3600, stale-while-revalidate=86400','X-Country-Source':'fallback'}});}
}


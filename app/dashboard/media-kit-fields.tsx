'use client';

import { useState } from 'react';
import { audienceRows, mediaPlatforms, type AudienceDetails, type MediaKitDetails } from '@/lib/site';

const ageGroups = ['13–17','18–24','25–34','35–44','45–54','55–64','65+'];
const genderGroups = ['Women','Men','Non-binary','Other','Unknown'];

function DemographicPicker({label,options,value,onChange}:{label:string;options:string[];value?:string;onChange:(next:string)=>void}) {
  const rows = audienceRows(value);
  const unused = options.filter(option=>!rows.some(row=>row.label===option));
  const save = (next:typeof rows)=>onChange(next.map(row=>row.label+' | '+row.percentage).join('\n'));
  return <fieldset className="stack featured-controls">
    <legend>{label} (optional)</legend>
    {rows.map((row,index)=>{
      const available = [...new Set([row.label,...unused])];
      const update = (patch:Partial<typeof row>)=>save(rows.map((item,i)=>i===index ? {...item,...patch} : item));
      return <div className="stack demographic-row" key={index}>
        <label>Group<select value={row.label} onChange={event=>update({label:event.target.value})}>
          {available.map(option=><option key={option}>{option}</option>)}
        </select></label>
        <label>Percentage <output>{row.percentage}%</output>
          <input type="range" min={0} max={100} step="0.01" value={row.percentage}
            onChange={event=>update({percentage:event.target.valueAsNumber})}/>
        </label>
        <div><button type="button" onClick={()=>save(rows.filter((_,i)=>i!==index))} aria-label={'Remove '+row.label}>Remove</button></div>
      </div>;
    })}
    {rows.reduce((sum,row)=>sum+row.percentage,0)>100.001 && <small role="status">These percentages add up to more than 100%.</small>}
    {unused.length > 0 && rows.length < 8 && <div><button type="button" className="button secondary"
      onClick={()=>save([...rows,{label:unused[0],percentage:0}])}>Add {label === 'Gender' ? 'gender group' : 'age group'}</button></div>}
  </fieldset>;
}

export function MediaKitFields({data,onChange}:{data:MediaKitDetails;onChange:(next:MediaKitDetails)=>void}) {
  const packages = data.packages ?? [];
  const [platform,setPlatform] = useState<'combined'|keyof typeof mediaPlatforms>('combined');
  const audience = platform === 'combined' ? data.audience : data.platformAudience?.[platform];
  function updateAudience(patch:Partial<AudienceDetails>) {
    const next = {...audience,...patch};
    onChange(platform === 'combined' ? {...data,audience:next}
      : {...data,platformAudience:{...data.platformAudience,[platform]:next}});
  }
  return <div className="stack">
    <label>City and country<input maxLength={100} placeholder="e.g. Lucknow, India" value={data.location ?? ''}
      onChange={event=>onChange({...data,location:event.target.value})}/></label>
    <fieldset className="stack">
      <legend>Platform engagement rates</legend>
      {Object.entries(mediaPlatforms).map(([key,name])=>{
        const platform = key as keyof typeof mediaPlatforms;
        return <label key={key}>{name} engagement (%)
          <input type="number" min={0} max={100} step="0.01" value={data.engagement?.[platform] ?? ''}
            onChange={event=>{
              const value = event.target.value;
              onChange({...data,engagement:{...data.engagement,[platform]:value ? Math.min(100,Math.max(0,Number(value))) : undefined}});
            }}/>
        </label>;
      })}
      <p>Follower counts come from your visible links.</p>
    </fieldset>
    <fieldset className="stack">
      <legend>Audience breakdown</legend>
      <label>Platform<select value={platform} onChange={event=>setPlatform(event.target.value as typeof platform)}>
        <option value="combined">Combined audience</option>
        {Object.entries(mediaPlatforms).map(([key,name])=><option key={key} value={key}>{name}</option>)}
      </select></label>
      <label>Top cities (optional)<textarea rows={3} maxLength={400} placeholder="Lucknow | 28"
        value={audience?.cities ?? ''} onChange={event=>updateAudience({cities:event.target.value})}/>
        <small>One city per line in the format City | Percentage.</small>
      </label>
      <DemographicPicker label="Age groups" options={ageGroups} value={audience?.ages}
        onChange={ages=>updateAudience({ages})}/>
      <DemographicPicker label="Gender" options={genderGroups} value={audience?.gender}
        onChange={gender=>updateAudience({gender})}/>
    </fieldset>
    <fieldset className="stack">
      <legend>Collaboration packages</legend>
      {packages.map(item=>{
        const update = (patch:Partial<typeof item>)=>onChange({...data,packages:packages.map(row=>row.id===item.id ? {...row,...patch} : row)});
        return <div className="card stack" key={item.id}>
          <label>Package name<input maxLength={80} value={item.title} onChange={event=>update({title:event.target.value})}/></label>
          <label>Rate or quote<input maxLength={45} placeholder="₹15,000 or Request a quote" value={item.rate} onChange={event=>update({rate:event.target.value})}/></label>
          <label>Deliverables<textarea rows={2} maxLength={240} value={item.description} onChange={event=>update({description:event.target.value})}/></label>
          <div><button type="button" onClick={()=>onChange({...data,packages:packages.filter(row=>row.id!==item.id)})}>Remove package</button></div>
        </div>;
      })}
      {packages.length<8 && <div><button className="button secondary" type="button" onClick={()=>onChange({
        ...data,packages:[...packages,{id:crypto.randomUUID(),title:'',rate:'',description:''}],
      })}>Add collaboration package</button></div>}
    </fieldset>
  </div>;
}

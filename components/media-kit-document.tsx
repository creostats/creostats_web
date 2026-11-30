import { MapPin, Mail, BarChart3 } from 'lucide-react';
import { audienceBreakdowns, audienceRows, mediaPlatforms, type Site } from '@/lib/site';

type YouTubeMetrics = {subscribers:number|null;engagementRate:number|null;videoCount:number};

export function MediaKitDocument({site,youtube=null,preview=false}:{site:Site;youtube?:YouTubeMetrics|null;preview?:boolean}) {
  const details = site.mediaKitDetails ?? {};
  const visible = site.blocks.filter(block=>!block.hidden && block.kind==='link');
  const metrics = Object.entries(mediaPlatforms).flatMap(([key,label])=>{
    const platform = key as keyof typeof mediaPlatforms;
    const account = visible.find(block=>block.icon===platform && block.audienceCount !== undefined);
    const apiFollowers = platform==='youtube' ? youtube?.subscribers : null;
    const apiEngagement = platform==='youtube' ? youtube?.engagementRate : null;
    const followers = apiFollowers ?? account?.audienceCount;
    const rate = apiEngagement ?? details.engagement?.[platform];
    if (followers === undefined && rate === undefined) return [];
    return [{platform,label,followers,rate,liveFollowers:apiFollowers != null,liveEngagement:apiEngagement != null}];
  });
  const audience = (['combined',...(Object.keys(mediaPlatforms) as (keyof typeof mediaPlatforms)[])] as const).flatMap(platform=>{
    const data = platform === 'combined' ? details.audience : details.platformAudience?.[platform];
    const groups = Object.entries(audienceBreakdowns).flatMap(([key,label])=>{
      const rows = audienceRows(data?.[key as keyof typeof audienceBreakdowns]);
      return rows.length ? [{key,label,rows}] : [];
    });
    return groups.length ? [{
      platform, name:platform === 'combined' ? 'Combined audience' : mediaPlatforms[platform], groups,
    }] : [];
  });
  const mediaRoot = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const avatar = mediaRoot && site.iconPath ? `${mediaRoot}/storage/v1/object/public/creator-media/${site.iconPath}` : null;

  return <article className="media-kit-document stack">
      <header className="media-kit-heading">
        {avatar ? <img className="media-kit-avatar" src={avatar} alt="" width={80} height={80}/> :
          <span className="media-kit-avatar media-kit-initials" aria-hidden="true">{site.name.slice(0,2).toUpperCase()}</span>}
        <div className="stack">
          <p className="eyebrow">Media kit</p><h1>{site.name}</h1>
          <p>{site.headline || site.category}</p>
          {details.location && <p className="row"><MapPin size={15} aria-hidden="true"/>{details.location}</p>}
        </div>
      </header>
      {site.bio && <p className="preserve">{site.bio}</p>}
      {!!metrics.length && <section className="stack">
        <h2>Platform reach</h2>
        <div className="media-kit-platforms">
          {metrics.map(metric=><section className="media-kit-platform stack" key={metric.platform}>
            <h3 className="row"><BarChart3 size={17} aria-hidden="true"/>{metric.label}</h3>
            <dl>
              {metric.followers !== undefined && <div><dt>{metric.platform==='youtube' ? 'Subscribers' : 'Followers'}</dt><dd>{metric.followers.toLocaleString('en-IN')}</dd>{metric.liveFollowers && <small>YouTube public data</small>}</div>}
              {metric.rate !== undefined && <div><dt>Engagement</dt><dd>{Number(metric.rate.toFixed(2))}%</dd>{metric.liveEngagement && <small>YouTube · recent views</small>}</div>}
            </dl>
          </section>)}
        </div>
      </section>}
      {site.syncYouTube && !youtube && !preview && <p>YouTube public metrics are currently unavailable.</p>}
      {youtube?.engagementRate != null && <p>YouTube engagement uses likes and comments divided by views across {youtube.videoCount} recent public videos with available counts.</p>}
      {!!audience.length && <section className="stack">
        <h2>Audience demographics</h2>
        <div className="media-kit-audience">
          {audience.map(column=><section className="card stack media-kit-platform-audience" key={column.platform}>
            <h3>{column.name}</h3>
            {column.groups.map(group=><div className="stack media-kit-audience-group" key={group.key}>
              <h4>{group.label}</h4>
              {group.rows.map((row,index)=><div key={index} className="media-kit-audience-row">
                <div className="row between"><span>{row.label}</span><strong>{row.percentage}%</strong></div>
                <div className="media-kit-bar" aria-hidden="true"><span style={{width:row.percentage+'%'}}/></div>
              </div>)}
            </div>)}
          </section>)}
        </div>
      </section>}
      {!!details.packages?.length && <section className="stack">
        <h2>Collaboration packages</h2>
        {details.packages.map(item=><section key={item.id} className="card stack media-kit-package">
          <div className="row between"><h3>{item.title}</h3>{item.rate && <strong>{item.rate}</strong>}</div>
          {item.description && <p className="preserve">{item.description}</p>}
        </section>)}
      </section>}
      {site.kit && <section className="stack"><h2>Portfolio and notes</h2><p className="preserve">{site.kit}</p></section>}
      {site.contact && <div>{preview
        ? <p>Business email {site.contact}</p>
        : <a className="button media-kit-contact" href={'mailto:'+site.contact}><Mail size={18} aria-hidden="true"/>Get in touch</a>}</div>}
    </article>;
}

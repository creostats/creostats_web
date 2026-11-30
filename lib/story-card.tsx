import { ImageResponse } from 'next/og';
import QRCode from 'qrcode';

export async function storyCard({creator,title,url,kind}:{creator:string;title:string;url:string;kind:'link'|'product'}) {
  const qr = await QRCode.toDataURL(url,{width:440,margin:4,errorCorrectionLevel:'M'});
  const titleSize = title.length > 80 ? 64 : title.length > 45 ? 77 : 96;
  return new ImageResponse(
    <div style={{
      display:'flex',flexDirection:'column',width:'100%',height:'100%',alignItems:'center',justifyContent:'center',
      background:'linear-gradient(155deg, #10142d 0%, #332462 53%, #1a3052 100%)',color:'#fff',padding:'180px 95px',textAlign:'center',
    }}>
      <div style={{display:'flex',color:'#e0cdfd',fontSize:40,maxWidth:850,wordBreak:'break-word'}}>{creator}</div>
      <div style={{display:'flex',color:'#aeeafe',fontSize:30,marginTop:24}}>{kind === 'product' ? 'FROM MY STORE' : 'MY LINK'}</div>
      <div style={{display:'flex',fontSize:titleSize,fontWeight:700,lineHeight:1.1,maxWidth:890,marginTop:26,wordBreak:'break-word'}}>{title}</div>
      <div style={{display:'flex',background:'#fff',borderRadius:42,padding:10,marginTop:64}}>
        <img src={qr} width={440} height={440} alt=""/>
      </div>
      <div style={{display:'flex',fontSize:36,color:'#f6efff',marginTop:28}}>Scan to open</div>
    </div>,
    {width:1080,height:1920,headers:{'Cache-Control':'private, no-store'}},
  );
}

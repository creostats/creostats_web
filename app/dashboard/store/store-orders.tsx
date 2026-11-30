import { origin, type db } from '@/lib/supabase';
import { fulfillmentKinds, formatStoreTime, rupeeAmount, whatsappNumber } from '@/lib/store';
import { reviewOrder, setupFulfillment } from './order-actions';

const messages: Record<string,string> = {
  details:'Check the fulfillment details. A private HTTPS link is required for link-based delivery.',
  failed:'The fulfillment settings could not be saved.',
  schedule:'Enter a valid IST schedule, duration and seat limit.',
  saved:'Fulfillment settings saved.',
  'review-failed':'The order could not be reviewed. Check whether this UTR was already approved. Digital downloads need a delivery link, and custom requests need a reply.',
  approved:'Order approved. Use Send via WhatsApp on the order to share the receipt.',
  rejected:'Order rejected.',
};

export async function StoreOrders({client,username,status}:{client:Awaited<ReturnType<typeof db>>;username:string;status?:string}) {
  const [products,settings,orders] = await Promise.all([
    client.from('external_products').select('id,name').eq('username',username).eq('checkout_mode','upi'),
    client.from('store_fulfillment').select('product_id,kind,delivery_url,schedule,duration_minutes,capacity'),
    client.from('store_orders').select('id,product_id,buyer_email,buyer_whatsapp,access_token,utr,request,price_paise,status,kind,starts_at,delivery_url').order('created_at',{ascending:false}),
  ]);
  const byProduct = new Map(settings.data?.map(item=>[item.product_id,item]));
  return <section className="stack" id="upi-orders" aria-labelledby="upi-orders-heading">
    <h2 id="upi-orders-heading">UPI orders</h2>
    {status && messages[status] && <p role="status">{messages[status]}</p>}
    {products.error || settings.error || orders.error ? <p role="alert">Order management could not load.</p> : <>
      {!orders.data?.length && <p>No orders yet.</p>}
      {orders.data?.map(order=>{
        const phone = whatsappNumber.safeParse(order.buyer_whatsapp).data;
        const product = products.data?.find(product=>product.id===order.product_id);
        const receipt = order.status === 'approved' && phone
          ? new URL('/store-receipt/'+order.access_token,origin).href
          : null;
        const message = receipt && 'Your payment for '+(product?.name ?? 'your order')+' was approved. Open your purchase: '+receipt;
        return <article className="card stack" key={order.id}>
        <h3>{product?.name ?? 'Store order'}</h3>
        <p>{phone ? "+"+phone : order.buyer_email} · ₹{rupeeAmount(order.price_paise)} · {order.status}</p>
        {order.starts_at && <p>{formatStoreTime(order.starts_at)}</p>}
        <p>UTR <strong>{order.utr}</strong></p>
        {order.request && <p className="preserve">{order.request}</p>}
        {order.status === 'pending' && <form className="stack" action={reviewOrder}>
          <input type="hidden" name="order_id" value={order.id}/>
          {order.kind === 'request'
            ? <label>Reply or video link<textarea name="response" maxLength={2000}/></label>
            : order.kind === 'download' && !order.delivery_url && !byProduct.get(order.product_id)?.delivery_url
              ? <label>Private delivery link<input name="response" type="url" maxLength={1000}/></label>
              : <input type="hidden" name="response" value=""/>}
          <p>Check the matching payment and amount in your UPI account before approving.</p>
          <div className="row"><button className="button" name="decision" value="approved">Approve</button>
            <button className="button secondary" name="decision" value="rejected">Reject</button></div>
        </form>}
        {message && <div><a className="button" href={'https://wa.me/'+phone+'?text='+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer">Send via WhatsApp</a></div>}
      </article>;})}
      <h3>Product fulfillment</h3>
      {!products.data?.length && <p>Create a paid UPI listing in your store to enable order tracking.</p>}
      {products.data?.map(product=>{
        const config = byProduct.get(product.id);
        return <form className="card stack" action={setupFulfillment} key={product.id}>
          <h3>{product.name}</h3>
          <input name="product_id" type="hidden" value={product.id}/>
          <label>Product format<select name="kind" defaultValue={config?.kind ?? 'download'}>
            {Object.entries(fulfillmentKinds).map(([value,label])=><option value={value} key={value}>{label}</option>)}
          </select></label>
          <label>Private delivery link<input type="url" name="delivery_url" maxLength={1000} defaultValue={config?.delivery_url ?? ''}/></label>
          <label>Call slots or workshop date in IST
            <textarea name="schedule" rows={3} placeholder="2027-01-20T18:30" defaultValue={config?.schedule?.map((slot:string)=>new Date(new Date(slot).getTime()+19_800_000).toISOString().slice(0,16)).join('\n')}/>
          </label>
          <small>Enter one time per line for consultations or a single time for a workshop. Use YYYY-MM-DDTHH:MM.</small>
          <label>Duration in minutes<input type="number" name="duration_minutes" min={5} max={480} defaultValue={config?.duration_minutes ?? 30}/></label>
          <label>Workshop seat limit<input type="number" name="capacity" min={1} max={10000} defaultValue={config?.capacity ?? 50}/></label>
          <small>Enter a file, invite, or meeting link. Custom requests can use a written reply instead.</small>
          <div><button className="button">Enable or update fulfillment</button></div>
        </form>;
      })}
    </>}
  </section>;
}

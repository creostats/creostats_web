import { redirect } from 'next/navigation';

export default async function StoreOrdersRedirect({searchParams}:{searchParams:Promise<{status?:string}>}) {
  const {status} = await searchParams;
  const query = typeof status === 'string' ? '&orderStatus='+encodeURIComponent(status) : '';
  redirect('/dashboard/store?view=orders'+query+'#upi-orders');
}

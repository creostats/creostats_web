'use client';

export function InquiryForm({email}:{email:string}) {
  return <form className="stack" onSubmit={event=>{
    event.preventDefault();
    const details = new FormData(event.currentTarget);
    const body = [details.get('message'), '', 'From: '+details.get('name'), 'Reply to: '+details.get('email')].join('\n');
    window.location.href = 'mailto:'+encodeURIComponent(email).replace(/%40/g,'@')
      +'?subject='+encodeURIComponent('CreoStats inquiry')+'&body='+encodeURIComponent(body);
  }}>
    <label>Name<input name="name" autoComplete="name" required maxLength={80}/></label>
    <label>Email<input name="email" type="email" autoComplete="email" required maxLength={160}/></label>
    <label>Message<textarea name="message" rows={3} required maxLength={800}/></label>
    <button className="button" type="submit">Open email draft</button>
  </form>;
}

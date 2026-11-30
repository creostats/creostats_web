'use client';
export default function ErrorPage({reset}:{reset:()=>void}) {
  return <main className="shell narrow"><div className="card stack"><h1>Something went wrong.</h1><p>Give it another try.</p><div><button className="button" onClick={reset}>Try again</button></div></div></main>;
}

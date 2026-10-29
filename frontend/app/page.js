export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-6 text-white">
      <section className="max-w-2xl text-center">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.3em] text-cyan-400">
          B2B Music Platform
        </p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
          Music workspace is ready.
        </h1>
        <p className="mt-6 text-slate-300">
          Frontend Next.js đã kết nối trong Docker. API health check tại{" "}
          <a className="text-cyan-400 underline" href="http://localhost:8080/health">
            localhost:8080/health
          </a>
          .
        </p>
      </section>
    </main>
  );
}


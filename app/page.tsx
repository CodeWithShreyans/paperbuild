import ModifyForm from "./components/modify-form";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <main className="w-full max-w-4xl">
        <ModifyForm />
      </main>
    </div>
  );
}

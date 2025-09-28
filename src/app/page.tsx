import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-100">
      <h1 className="text-4xl font-bold text-blue-600">Mentoria MVP 🚀</h1>
      <p className="mt-4 text-lg text-gray-700">Tailwind + shadcn funcionando ✅</p>
      <Link href="/calendar" className="mt-6">
        <Button>Ir para Agenda</Button>
      </Link>
    </main>
  );
}
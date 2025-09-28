"use client";

import { useState, useEffect, useCallback } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

type Subject = {
  id: number;
  code: string;
  label: string;
};

type ActivityResponse = {
  id: number;
  title: string;
  subjectId: number;
  subjectCode: string;
  subjectLabel: string;
  startAt: string;
  endAt: string;
  allDay: boolean;
  isCompleted: boolean;
};

export default function CalendarPage() {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8080";
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loadingSubjects, setLoadingSubjects] = useState<boolean>(true);
  const [subjectsError, setSubjectsError] = useState<string | null>(null);

  const [events, setEvents] = useState<any[]>([]);
  const [loadingEvents, setLoadingEvents] = useState<boolean>(true);
  const [eventsError, setEventsError] = useState<string | null>(null);

  const [isNewOpen, setIsNewOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formTitle, setFormTitle] = useState("");
  const [formSubjectId, setFormSubjectId] = useState<number | "">("");
  const [formStart, setFormStart] = useState(""); // datetime-local string
  const [formEnd, setFormEnd] = useState("");     // datetime-local string
  const [formAllDay, setFormAllDay] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const fetchSubjects = async () => {
      try {
        setLoadingSubjects(true);
        setSubjectsError(null);
        const res = await fetch(`${apiBase}/api/subjects`, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: Subject[] = await res.json();
        setSubjects(data);
      } catch (err: any) {
        if (err.name !== "AbortError") setSubjectsError("Falha ao carregar matérias.");
      } finally {
        setLoadingSubjects(false);
      }
    };
    fetchSubjects();
    return () => controller.abort();
  }, [apiBase]);

  const refreshActivities = useCallback(async () => {
    try {
      setLoadingEvents(true);
      setEventsError(null);
      const res = await fetch(`${apiBase}/api/activities`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ActivityResponse[] = await res.json();
      const mapped = data.map((a) => ({
        id: String(a.id),
        title: a.title,
        start: a.startAt,
        end: a.endAt,
        allDay: a.allDay,
        extendedProps: {
          subjectCode: a.subjectCode,
          subjectLabel: a.subjectLabel,
          isCompleted: a.isCompleted,
        },
      }));
      setEvents(mapped);
    } catch (err: any) {
      setEventsError("Falha ao carregar atividades.");
    } finally {
      setLoadingEvents(false);
    }
  }, [apiBase]);

  useEffect(() => {
    const controller = new AbortController();
    refreshActivities();
    return () => controller.abort();
  }, [apiBase, refreshActivities]);

  const onCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formTitle.trim()) return setFormError("Título é obrigatório.");
    if (!formSubjectId) return setFormError("Matéria é obrigatória.");
    if (!formStart || !formEnd) return setFormError("Início e fim são obrigatórios.");

    const startDate = new Date(formStart);
    const endDate = new Date(formEnd);
    if (endDate <= startDate) return setFormError("Fim deve ser após o início.");

    // Converte para ISO (UTC) — backend aceita OffsetDateTime
    const payload = {
      subjectId: Number(formSubjectId),
      title: formTitle.trim(),
      startAt: startDate.toISOString(),
      endAt: endDate.toISOString(),
      allDay: formAllDay,
    };

    try {
      setSaving(true);
      const res = await fetch(`${apiBase}/api/activities`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `HTTP ${res.status}`);
      }
      // Limpa formulário e fecha modal
      setFormTitle("");
      setFormSubjectId("");
      setFormStart("");
      setFormEnd("");
      setFormAllDay(false);
      setIsNewOpen(false);

      // Recarrega lista
      await refreshActivities();
    } catch (err: any) {
      setFormError("Falha ao salvar atividade.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 p-6">
      <div className="mx-auto max-w-6xl space-y-4">
        <h1 className="text-2xl font-bold">Agenda do Aluno</h1>
        {loadingEvents && (
          <span className="ml-2 text-sm text-muted-foreground">Carregando atividades…</span>
        )}
        {eventsError && (
          <span className="ml-2 text-sm text-red-600">{eventsError}</span>
        )}

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex gap-2 flex-wrap">
              {loadingSubjects && (
                <span className="text-sm text-muted-foreground">Carregando matérias…</span>
              )}
              {subjectsError && (
                <span className="text-sm text-red-600">{subjectsError}</span>
              )}
              {!loadingSubjects && !subjectsError && subjects.map((s) => (
                <Badge key={s.id} className="bg-gray-900 text-white">
                  {s.label}
                </Badge>
              ))}
            </div>
            <Button onClick={() => setIsNewOpen(true)}>Nova atividade</Button>
          </div>
          {isNewOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
              <div className="w-full max-w-md rounded-lg bg-white p-4 shadow-lg">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Nova atividade</h2>
                  <button
                    className="rounded px-2 py-1 text-sm text-gray-600 hover:bg-gray-100"
                    onClick={() => setIsNewOpen(false)}
                  >
                    Fechar
                  </button>
                </div>
                {formError && (
                  <div className="mb-3 rounded border border-red-200 bg-red-50 p-2 text-sm text-red-700">
                    {formError}
                  </div>
                )}
                <form onSubmit={onCreateActivity} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Título</label>
                    <input
                      type="text"
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
                      placeholder="Ex.: Estudar Pediatria – capítulos 3 e 4"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">Matéria</label>
                    <select
                      value={formSubjectId}
                      onChange={(e) => setFormSubjectId(e.target.value ? Number(e.target.value) : "")}
                      className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
                      required
                    >
                      <option value="">Selecione…</option>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Início</label>
                      <input
                        type="datetime-local"
                        value={formStart}
                        onChange={(e) => setFormStart(e.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Fim</label>
                      <input
                        type="datetime-local"
                        value={formEnd}
                        onChange={(e) => setFormEnd(e.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm outline-none focus:border-gray-500"
                        required
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formAllDay}
                      onChange={(e) => setFormAllDay(e.target.checked)}
                    />
                    Dia inteiro
                  </label>

                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsNewOpen(false)}
                      className="rounded border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50"
                      disabled={saving}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="rounded bg-black px-4 py-2 text-sm text-white hover:bg-gray-800 disabled:opacity-60"
                      disabled={saving}
                    >
                      {saving ? "Salvando…" : "Salvar"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
          <Separator className="mb-3" />

          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="timeGridWeek"
            height="75vh"
            events={events}
          />
        </Card>
      </div>
    </main>
  );
}
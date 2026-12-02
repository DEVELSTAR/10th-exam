import { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, Ban, Plus, Flame, RotateCcw } from 'lucide-react';
import { api, COLOR_MAP } from '../lib/api';
import type { TodayPlanResponse, TodayPlanTask } from '../types';

export default function TodayPlanPage() {
  const [data, setData] = useState<TodayPlanResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  async function load() {
    try {
      setError('');
      const res = await api.getTodayPlan();
      setData(res);
    } catch (e: any) {
      setError(e.message || 'Failed to load today plan');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleIncrement(task: TodayPlanTask, delta: number) {
    const key = `${task.item_type}-${task.item_id}`;
    try {
      setBusyKey(key);
      if (task.item_type === 'exercise') {
        await api.incrementExercise(task.item_id, delta);
      } else {
        await api.incrementLesson(task.item_id, delta);
      }
      await load();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUnskipLesson(lessonId: number) {
    try {
      await api.updateLesson(lessonId, { status: 'active' });
      await load();
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function handleUnskipSubject(subjectId: number) {
    try {
      await api.updateSubject(subjectId, { status: 'active' });
      await load();
    } catch (e: any) {
      alert(e.message);
    }
  }

  if (loading) {
    return <div className="text-slate-500 py-12 text-center">Loading today's study target...</div>;
  }

  if (error || !data) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-5">
        <p className="font-semibold">Could not load Today's Plan</p>
        <p className="text-sm mt-1">{error}</p>
        <p className="text-xs mt-2 text-rose-600">Make sure MySQL is running and seeded with <code>schema.sql</code> and <code>seed.sql</code>.</p>
      </div>
    );
  }

  const todayPct = data.daily_target > 0
    ? Math.min(100, Math.round((data.done_today / data.daily_target) * 100))
    : 100;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarCheck2 className="w-6 h-6 text-indigo-600" />
            Today's Study Target
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Date: <span className="font-medium text-slate-700">{data.today}</span> ·{' '}
            <span className="font-semibold text-indigo-600">{data.days_left_to_target} days</span> left until{' '}
            {data.target_completion_date}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200 text-amber-800 px-3.5 py-2 rounded-xl text-sm font-semibold">
          <Flame className="w-4 h-4 text-amber-500" />
          Today: {data.done_today} / {data.daily_target} Questions
        </div>
      </div>

      {/* Hero Target Progress */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-2xl p-6 shadow-md">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-indigo-200 text-xs uppercase tracking-wider font-semibold">
              Required Pace (Based on DB Active Questions)
            </p>
            <h3 className="text-3xl font-extrabold mt-1">
              {data.left_today === 0
                ? 'Daily Goal Completed!'
                : `Learn ${data.left_today} more question${data.left_today === 1 ? '' : 's'} today`}
            </h3>
            <p className="text-indigo-100 text-sm mt-1">
              Formula: {data.active_left} active questions left ÷ {data.days_left_to_target} days ={' '}
              <span className="font-bold">{data.computed_daily_target} questions/day</span>
            </p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-black">{todayPct}%</div>
            <div className="text-xs text-indigo-200">of today's goal</div>
          </div>
        </div>
        <div className="mt-4 h-3 bg-indigo-950/40 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-400 rounded-full transition-all duration-300"
            style={{ width: `${todayPct}%` }}
          />
        </div>
      </div>

      {/* 3 Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-emerald-700 font-semibold text-sm">
            <span>Done (Prepared)</span>
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{data.active_done}</div>
          <p className="text-xs text-slate-500 mt-1">Includes {data.done_today} completed today</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-indigo-700 font-semibold text-sm">
            <span>Left (Active Syllabus)</span>
            <Clock className="w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{data.active_left}</div>
          <p className="text-xs text-slate-500 mt-1">Out of {data.active_total} active questions</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-600 font-semibold text-sm">
            <span>Skipped (Not to Prepare)</span>
            <Ban className="w-5 h-5" />
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-2">{data.skipped_total}</div>
          <p className="text-xs text-slate-500 mt-1">
            {data.skipped_lessons.length} skipped lesson(s) excluded
          </p>
        </div>
      </div>

      {/* Recommended Tasks Today */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900">What to Practice Today</h3>
          <p className="text-xs text-slate-500">
            Prioritized by chapter priority & subject order. Click +1 or +5 as you finish questions.
          </p>
        </div>

        {data.recommended_today.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-sm">
            All active questions are completed! Add more chapters or review skipped ones below.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {data.recommended_today.map((task) => {
              const colors = COLOR_MAP[task.subject_color] || COLOR_MAP.indigo;
              const key = `${task.item_type}-${task.item_id}`;
              return (
                <div
                  key={key}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${colors.light} ${colors.text}`}>
                        {task.subject_name}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        Ch {task.chapter_number}: {task.lesson_title}
                        {task.exercise_name ? ` — ${task.exercise_name}` : ''}
                      </span>
                      {task.lesson_priority === 'high' && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-rose-50 text-rose-700">
                          High Priority
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm">
                      <span className="text-slate-500">
                        Done: <strong className="text-slate-800">{task.done_questions}</strong> / {task.total_questions}
                      </span>
                      <span className="text-indigo-600 font-medium">
                        ({task.left_questions} left{task.suggested_today > 0 ? ` · Do ${task.suggested_today} today` : ''})
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={busyKey === key}
                      onClick={() => handleIncrement(task, 1)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
                    >
                      <Plus className="w-3.5 h-3.5" /> 1 Done
                    </button>
                    {task.left_questions >= 5 && (
                      <button
                        disabled={busyKey === key}
                        onClick={() => handleIncrement(task, 5)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-50"
                      >
                        +5 Done
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Skipped / Not to Prepare Section */}
      {(data.skipped_subjects.length > 0 || data.skipped_lessons.length > 0) && (
        <div className="bg-slate-100 border border-slate-200 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-3">
            Skipped / Not Preparing (Excluded from Daily Target)
          </h3>
          <div className="space-y-2">
            {data.skipped_subjects.map((s) => (
              <div key={`sub-${s.id}`} className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
                <span>
                  <strong className="text-slate-800">Subject: {s.name}</strong> (entire subject skipped)
                </span>
                <button
                  onClick={() => handleUnskipSubject(s.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Prepare Again
                </button>
              </div>
            ))}
            {data.skipped_lessons.map((l) => (
              <div key={`les-${l.id}`} className="flex items-center justify-between bg-white px-4 py-2.5 rounded-xl border border-slate-200 text-sm">
                <div>
                  <span className="font-semibold text-slate-800">{l.subject_name}</span> · Ch {l.chapter_number}: {l.title}
                  <span className="ml-2 text-xs text-slate-500">({l.total_questions} questions skipped)</span>
                </div>
                <button
                  onClick={() => handleUnskipLesson(l.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Prepare Again
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

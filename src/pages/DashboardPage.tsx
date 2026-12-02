import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Target, BookOpen, ArrowRight, Ban, CheckCircle2 } from 'lucide-react';
import { api, COLOR_MAP } from '../lib/api';
import type { DashboardSummary } from '../types';

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSummary()
      .then(setSummary)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-slate-500 py-12 text-center">Loading dashboard...</div>;
  if (error || !summary) {
    return (
      <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-5">
        <p className="font-semibold">Database not connected</p>
        <p className="text-sm mt-1">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Welcome, {summary.settings.student_name}!
          </h2>
          <p className="text-sm text-slate-500">
            UP Board Class 10 Self-Study Dashboard · Target: {summary.settings.target_completion_date}
          </p>
        </div>
        <Link
          to="/today"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
        >
          Open Today's Plan <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>60-Day Target</span>
            <Calendar className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {summary.days_left_to_target} <span className="text-base font-medium text-slate-500">days left</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">Exam in {summary.days_left_to_exam} days ({summary.settings.exam_start_date})</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Overall Progress</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-extrabold text-emerald-600 mt-2">{summary.overall_percent}%</div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.active_done} / {summary.active_total} active questions done
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Today's Pace</span>
            <Target className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {summary.done_today} <span className="text-base font-medium text-slate-500">/ {summary.daily_target}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.left_today === 0 ? 'Goal hit for today!' : `${summary.left_today} more to hit today's target`}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase">
            <span>Active vs Skipped</span>
            <Ban className="w-4 h-4 text-slate-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 mt-2">
            {summary.active_lessons} <span className="text-base font-medium text-slate-500">lessons</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {summary.skipped_lessons} skipped ({summary.skipped_total} Qs excluded)
          </p>
        </div>
      </div>

      {/* Subject Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            Subjects Progress
          </h3>
          <Link to="/subjects" className="text-sm font-semibold text-indigo-600 hover:underline">
            Manage Subjects & Chapters →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {summary.subjects.map((sub) => {
            const colors = COLOR_MAP[sub.color] || COLOR_MAP.indigo;
            const isSkipped = sub.status === 'skipped';
            return (
              <Link
                key={sub.id}
                to="/subjects"
                className={`block bg-white border rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow ${
                  isSkipped ? 'border-slate-200 opacity-65' : 'border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${colors.light} ${colors.text}`}>
                    {sub.name}
                  </span>
                  {isSkipped ? (
                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                      Skipped
                    </span>
                  ) : (
                    <span className="text-lg font-extrabold text-slate-900">{sub.percent}%</span>
                  )}
                </div>

                <div className="mt-4 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isSkipped ? 'bg-slate-400' : colors.bar}`}
                    style={{ width: `${sub.percent}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    <strong className="text-slate-700">{sub.active_done}</strong> / {sub.active_total} Qs done
                  </span>
                  <span>
                    {sub.active_lessons} active · {sub.skipped_lessons} skipped
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}

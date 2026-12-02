import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../lib/api';

export default function SettingsPage() {
  const [studentName, setStudentName] = useState('Brother');
  const [targetDate, setTargetDate] = useState('2027-01-31');
  const [examDate, setExamDate] = useState('2027-02-15');
  const [dailyOverride, setDailyOverride] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api.getSummary().then((s) => {
      setStudentName(s.settings.student_name);
      setTargetDate(s.settings.target_completion_date);
      setExamDate(s.settings.exam_start_date);
      setDailyOverride(s.settings.daily_goal_override ? String(s.settings.daily_goal_override) : '');
    });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    await api.updateSettings({
      student_name: studentName,
      target_completion_date: targetDate,
      exam_start_date: examDate,
      daily_goal_override: dailyOverride === '' ? null : Number(dailyOverride),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">60-Day Plan Settings</h2>
        <p className="text-sm text-slate-500">
          Customize your Dec-Jan completion date and exam date for automatic daily target calculation.
        </p>
      </div>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name</label>
          <input
            type="text"
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Syllabus Completion Target Date (60-day Dec–Jan plan)
          </label>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            UP Board Exam Start Date
          </label>
          <input
            type="date"
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1">
            Daily Questions Override (Optional — leave blank for automatic DB calculation)
          </label>
          <input
            type="number"
            min={1}
            placeholder="Auto (active questions left ÷ days left)"
            value={dailyOverride}
            onChange={(e) => setDailyOverride(e.target.value)}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" /> Save Settings
          </button>
          {saved && <span className="text-sm font-semibold text-emerald-600">Saved!</span>}
        </div>
      </form>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Plus, Trash2, Ban, CheckCircle2, ChevronDown, ChevronRight, Minus } from 'lucide-react';
import { api, COLOR_MAP } from '../lib/api';
import type { Subject } from '../types';

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [expandedLessonIds, setExpandedLessonIds] = useState<Record<number, boolean>>({});
  const [loading, setLoading] = useState(true);

  // Add Subject form
  const [newSubName, setNewSubName] = useState('');
  const [newSubColor, setNewSubColor] = useState('indigo');

  // Add Lesson form
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonNum, setNewLessonNum] = useState(1);
  const [newLessonPriority, setNewLessonPriority] = useState('medium');
  const [createDefaults, setCreateDefaults] = useState(true);

  // Add Question Type form (per lesson)
  const [qFormLessonId, setQFormLessonId] = useState<number | null>(null);
  const [qName, setQName] = useState('MCQ');
  const [qTotal, setQTotal] = useState(10);
  const [qDone, setQDone] = useState(0);

  async function load() {
    try {
      const list = await api.getSubjects();
      setSubjects(list);
      if (list.length > 0 && (!selectedSubjectId || !list.some((s) => s.id === selectedSubjectId))) {
        setSelectedSubjectId(list[0].id);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const currentSubject = subjects.find((s) => s.id === selectedSubjectId) || null;

  async function handleAddSubject(e: React.FormEvent) {
    e.preventDefault();
    if (!newSubName.trim()) return;
    await api.createSubject({ name: newSubName, color: newSubColor });
    setNewSubName('');
    await load();
  }

  async function handleToggleSubjectStatus(sub: Subject) {
    const next = sub.status === 'active' ? 'skipped' : 'active';
    await api.updateSubject(sub.id, { status: next });
    await load();
  }

  async function handleDeleteSubject(id: number) {
    if (!confirm('Delete this subject and all its chapters?')) return;
    await api.deleteSubject(id);
    await load();
  }

  async function handleAddLesson(e: React.FormEvent) {
    e.preventDefault();
    if (!currentSubject || !newLessonTitle.trim()) return;
    await api.createLesson({
      subject_id: currentSubject.id,
      title: newLessonTitle,
      chapter_number: newLessonNum,
      priority: newLessonPriority,
      create_default_types: createDefaults,
    });
    setNewLessonTitle('');
    setNewLessonNum((n) => n + 1);
    await load();
  }

  async function handleToggleLessonStatus(lessonId: number, currentStatus: string) {
    const next = currentStatus === 'active' ? 'skipped' : 'active';
    await api.updateLesson(lessonId, { status: next });
    await load();
  }

  async function handleDeleteLesson(lessonId: number) {
    if (!confirm('Delete this lesson and its question types?')) return;
    await api.deleteLesson(lessonId);
    await load();
  }

  async function handleAddQuestionType(e: React.FormEvent, lessonId: number) {
    e.preventDefault();
    if (!qName.trim()) return;
    await api.createQuestionType({
      lesson_id: lessonId,
      name: qName,
      total_questions: qTotal,
      done_questions: qDone,
    });
    setQFormLessonId(null);
    setQName('MCQ');
    setQTotal(10);
    setQDone(0);
    await load();
  }

  async function handleIncrement(qId: number, delta: number) {
    await api.incrementQuestionType(qId, delta);
    await load();
  }

  async function handleUpdateQuestionCounts(qId: number, total: number, done: number) {
    await api.updateQuestionType(qId, { total_questions: total, done_questions: done });
    await load();
  }

  async function handleDeleteQType(qId: number) {
    await api.deleteQuestionType(qId);
    await load();
  }

  if (loading) return <div className="text-slate-500 py-12 text-center">Loading subjects...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Subjects, Lessons & Question Types</h2>
        <p className="text-sm text-slate-500">
          Create subjects/lessons, mark low-priority ones as <strong>Skipped</strong>, and update question counts.
        </p>
      </div>

      {/* Subject Tabs + Quick Add Subject */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-wrap gap-2">
          {subjects.map((sub) => {
            const active = sub.id === selectedSubjectId;
            const colors = COLOR_MAP[sub.color] || COLOR_MAP.indigo;
            return (
              <button
                key={sub.id}
                onClick={() => setSelectedSubjectId(sub.id)}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold border transition-all flex items-center gap-2 ${
                  active
                    ? `${colors.bg} text-white border-transparent shadow-sm`
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{sub.name}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded ${active ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  {sub.status === 'skipped' ? 'Skipped' : `${sub.percent}%`}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddSubject} className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
          <input
            type="text"
            placeholder="New subject name..."
            value={newSubName}
            onChange={(e) => setNewSubName(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm flex-1 min-w-[180px]"
          />
          <select
            value={newSubColor}
            onChange={(e) => setNewSubColor(e.target.value)}
            className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
          >
            {Object.keys(COLOR_MAP).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> Add Subject
          </button>
        </form>
      </div>

      {/* Selected Subject Details */}
      {currentSubject && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-slate-900">{currentSubject.name}</h3>
                {currentSubject.status === 'skipped' && (
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                    Subject Skipped
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-500 mt-1">
                Active: <strong>{currentSubject.active_done}</strong> / {currentSubject.active_total} questions ({currentSubject.percent}%) ·{' '}
                {currentSubject.active_lessons_count} active lessons · {currentSubject.skipped_lessons_count} skipped
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleToggleSubjectStatus(currentSubject)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border ${
                  currentSubject.status === 'active'
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                    : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                }`}
              >
                {currentSubject.status === 'active' ? (
                  <><Ban className="w-3.5 h-3.5" /> Skip Entire Subject</>
                ) : (
                  <><CheckCircle2 className="w-3.5 h-3.5" /> Prepare Subject</>
                )}
              </button>
              <button
                onClick={() => handleDeleteSubject(currentSubject.id)}
                className="p-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                title="Delete Subject"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Add Lesson Form */}
          <form onSubmit={handleAddLesson} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center gap-2">
            <input
              type="number"
              min={1}
              value={newLessonNum}
              onChange={(e) => setNewLessonNum(Number(e.target.value))}
              className="w-20 px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm"
              title="Chapter Number"
            />
            <input
              type="text"
              placeholder={`Add lesson to ${currentSubject.name}...`}
              value={newLessonTitle}
              onChange={(e) => setNewLessonTitle(e.target.value)}
              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm flex-1 min-w-[200px]"
            />
            <select
              value={newLessonPriority}
              onChange={(e) => setNewLessonPriority(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 px-2">
              <input
                type="checkbox"
                checked={createDefaults}
                onChange={(e) => setCreateDefaults(e.target.checked)}
              />
              Auto-add MCQ/VSA/SA/LA/HOTS
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" /> Add Lesson
            </button>
          </form>

          {/* Lessons List */}
          <div className="space-y-3">
            {currentSubject.lessons.map((lesson) => {
              const isExpanded = expandedLessonIds[lesson.id] ?? true;
              const isSkipped = lesson.status === 'skipped' || currentSubject.status === 'skipped';

              return (
                <div
                  key={lesson.id}
                  className={`bg-white border rounded-2xl shadow-sm overflow-hidden ${
                    isSkipped ? 'border-slate-200 opacity-70' : 'border-slate-200'
                  }`}
                >
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70 border-b border-slate-100">
                    <button
                      onClick={() =>
                        setExpandedLessonIds((prev) => ({ ...prev, [lesson.id]: !isExpanded }))
                      }
                      className="flex items-center gap-2 text-left"
                    >
                      {isExpanded ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
                      <span className="font-bold text-slate-900">
                        Ch {lesson.chapter_number}: {lesson.title}
                      </span>
                      {lesson.status === 'skipped' && (
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          Skipped (Not Preparing)
                        </span>
                      )}
                    </button>

                    <div className="flex items-center gap-3 flex-wrap">
                      <span className="text-xs font-semibold text-slate-600">
                        {lesson.done_questions} / {lesson.total_questions} done ({lesson.percent}%)
                      </span>
                      <button
                        onClick={() => handleToggleLessonStatus(lesson.id, lesson.status)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                          lesson.status === 'active'
                            ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {lesson.status === 'active' ? 'Mark Skip' : 'Mark Prepare'}
                      </button>
                      <button
                        onClick={() => setQFormLessonId(qFormLessonId === lesson.id ? null : lesson.id)}
                        className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                      >
                        + Question Type
                      </button>
                      <button
                        onClick={() => handleDeleteLesson(lesson.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Delete Lesson"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 space-y-3">
                      {qFormLessonId === lesson.id && (
                        <form
                          onSubmit={(e) => handleAddQuestionType(e, lesson.id)}
                          className="flex flex-wrap items-center gap-2 bg-indigo-50/70 p-3 rounded-xl border border-indigo-100"
                        >
                          <input
                            type="text"
                            placeholder="Type (e.g. MCQ, VSA, SA)"
                            value={qName}
                            onChange={(e) => setQName(e.target.value)}
                            className="px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs w-36"
                          />
                          <label className="text-xs text-slate-600 flex items-center gap-1">
                            Total:
                            <input
                              type="number"
                              min={0}
                              value={qTotal}
                              onChange={(e) => setQTotal(Number(e.target.value))}
                              className="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs"
                            />
                          </label>
                          <label className="text-xs text-slate-600 flex items-center gap-1">
                            Done:
                            <input
                              type="number"
                              min={0}
                              value={qDone}
                              onChange={(e) => setQDone(Number(e.target.value))}
                              className="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs"
                            />
                          </label>
                          <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
                          >
                            Save
                          </button>
                        </form>
                      )}

                      {lesson.question_types.length === 0 ? (
                        <p className="text-xs text-slate-400">No question types yet. Click "+ Question Type" to add.</p>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {lesson.question_types.map((qt) => (
                            <div
                              key={qt.id}
                              className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between text-sm">
                                  <span className="font-bold text-slate-800">{qt.name}</span>
                                  <span className="text-xs font-semibold text-slate-500">
                                    {qt.done_questions} / {qt.total_questions} ({qt.percent}%)
                                  </span>
                                </div>
                                <div className="mt-1.5 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-indigo-600 rounded-full"
                                    style={{ width: `${qt.percent}%` }}
                                  />
                                </div>
                              </div>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleIncrement(qt.id, -1)}
                                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600"
                                  title="Decrease done"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleIncrement(qt.id, 1)}
                                  className="p-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white"
                                  title="Mark 1 done"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => {
                                    const newTot = prompt(`Total questions for ${qt.name}:`, String(qt.total_questions));
                                    if (newTot !== null && !isNaN(Number(newTot))) {
                                      handleUpdateQuestionCounts(qt.id, Number(newTot), qt.done_questions);
                                    }
                                  }}
                                  className="text-[11px] px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-600"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteQType(qt.id)}
                                  className="p-1 text-slate-400 hover:text-rose-600"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

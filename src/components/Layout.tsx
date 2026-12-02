import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, CalendarCheck2, BookOpen, Sparkles, Settings, GraduationCap } from 'lucide-react';

const navItems = [
  { to: '/today', label: "Today's Plan", icon: CalendarCheck2 },
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/subjects', label: 'Subjects & Chapters', icon: BookOpen },
  { to: '/ai-coach', label: 'AI Study Coach', icon: Sparkles },
  { to: '/settings', label: '60-Day Settings', icon: Settings },
];

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:h-screen md:sticky md:top-0 bg-slate-900 text-slate-100 flex-shrink-0 flex flex-col">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight text-white">UP Board 10th</h1>
            <p className="text-xs text-slate-400">60-Day Mission 2027</p>
          </div>
        </div>

        <nav className="p-3 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto p-4 border-t border-slate-800 hidden md:block">
          <div className="rounded-xl bg-slate-800/80 p-3 text-xs text-slate-300">
            <p className="font-semibold text-white mb-1">Self-Study Rule</p>
            <p className="text-slate-400 leading-relaxed">
              Focus on high-yield NCERT chapters. Skip low-weightage lessons to finish in 60 days.
            </p>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
        {children}
      </main>
    </div>
  );
}

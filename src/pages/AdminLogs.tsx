import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../components/contexts/ThemeContext"; // Імпорт нашої теми
import { db } from "../firebase/config";
import { collection, query, orderBy, onSnapshot } from "firebase/firestore";

interface LogData {
  id: string;
  user: string;
  action: string;
  details: string;
  timestamp: any;
}

export default function AdminLogs() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme(); // Використовуємо глобальний контекст теми
  const [logs, setLogs] = useState<LogData[]>([]);

  const isDark = theme === "dark";

  useEffect(() => {
    const q = query(collection(db, "audit_logs"), orderBy("timestamp", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as LogData[];
      setLogs(logsList);
    });
    return () => unsubscribe();
  }, []);

  // Динамічні преміум-кольори для бейджів дій в залежності від теми
  const getActionBadgeClass = (action: string) => {
    if (isDark) {
      switch(action) {
        case "Вхід у систему": return "bg-emerald-950/40 text-emerald-400 border-emerald-800/60";
        case "Створення документа": return "bg-blue-950/40 text-blue-400 border-blue-800/60";
        case "Видалення документа": return "bg-red-950/40 text-red-400 border-red-800/60";
        case "Відновлення версії": return "bg-amber-950/40 text-amber-400 border-amber-800/60";
        default: return "bg-neutral-900 text-neutral-400 border-neutral-800";
      }
    } else {
      switch(action) {
        case "Вхід у систему": return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "Створення документа": return "bg-blue-50 text-blue-700 border-blue-200";
        case "Видалення документа": return "bg-red-50 text-red-700 border-red-200";
        case "Відновлення версії": return "bg-amber-50 text-amber-700 border-amber-200";
        default: return "bg-neutral-50 text-neutral-700 border-neutral-200";
      }
    }
  };

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors duration-300 ${
      isDark ? "bg-[#0d0d0d] text-neutral-100" : "bg-[#fafafa] text-neutral-950"
    }`}>
      
      {/* Шапка з підтримкою темного режиму */}
      <header className={`border-b sticky top-0 z-50 backdrop-blur-md transition-colors duration-300 ${
        isDark ? "border-neutral-800/80 bg-[#121212]/90 shadow-lg shadow-black/40" : "border-neutral-200/80 bg-white/90 shadow-sm shadow-neutral-100/40"
      }`}>
        <div className="max-w-6xl mx-auto px-6 h-24 flex items-center justify-between">
          <button 
            onClick={() => navigate("/dashboard")} 
            className={`text-xs tracking-wider uppercase font-bold transition-colors ${
              isDark ? "text-neutral-400 hover:text-[#d4af37]" : "text-neutral-500 hover:text-black"
            }`}
          >
            ← На головну
          </button>
          
          <div className="flex items-center gap-4">
            {/* Кнопка перемикання теми */}
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-full border transition-all duration-300 text-sm flex items-center justify-center ${
                isDark 
                  ? "bg-neutral-900 border-neutral-800 text-amber-400 hover:border-amber-400" 
                  : "bg-neutral-50 border-neutral-200 text-neutral-500 hover:border-neutral-950 hover:text-neutral-950"
              }`}
              title={isDark ? "Увімкнути світлу тему" : "Увімкнути темну тему"}
            >
              {isDark ? "🌙" : "☀️"}
            </button>
            <h1 className={`text-sm font-light tracking-widest uppercase select-none ${isDark ? "text-neutral-400" : "text-neutral-500"}`}>
              AUDIT MANAGEMENT
            </h1>
          </div>
        </div>
      </header>

      {/* Головний контент */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-8">
          <h2 className={`text-2xl font-light tracking-wide ${isDark ? "text-white" : "text-neutral-950"}`}>
            Журнал безпеки системи
          </h2>
          <p className="text-sm text-neutral-400 font-light mt-1">
            Повний незалежний аудит операцій користувачів у реальному часі
          </p>
        </div>

        {/* Контейнер таблиці */}
        <div className={`border rounded-xl overflow-hidden shadow-sm transition-all duration-300 ${
          isDark ? "bg-[#121212] border-neutral-800 shadow-black/40" : "bg-white border-neutral-200 shadow-neutral-100/40"
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className={`border-b text-xs tracking-wider uppercase font-semibold transition-colors duration-300 ${
                  isDark ? "bg-[#161616] border-neutral-800 text-neutral-400" : "bg-neutral-50 border-neutral-200 text-neutral-500"
                }`}>
                  <th className="px-6 py-4 font-semibold">Час події</th>
                  <th className="px-6 py-4 font-semibold">Ініціатор</th>
                  <th className="px-6 py-4 font-semibold">Подія</th>
                  <th className="px-6 py-4 font-semibold">Повні деталі</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-medium transition-colors duration-300 ${
                isDark ? "divide-neutral-800/60 text-neutral-300" : "divide-neutral-100 text-neutral-700"
              }`}>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-16 text-center text-neutral-500 font-light">
                      Журнал аудиту порожній
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const time = log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString("uk-UA") : "Щойно";
                    return (
                      <tr key={log.id} className={`transition-colors duration-200 ${
                        isDark ? "hover:bg-neutral-900/30" : "hover:bg-neutral-50/50"
                      }`}>
                        <td className="px-6 py-4 text-xs font-mono text-neutral-400 whitespace-nowrap">{time}</td>
                        <td className={`px-6 py-4 font-bold ${isDark ? "text-white" : "text-neutral-900"}`}>
                          {log.user}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border tracking-wide uppercase ${getActionBadgeClass(log.action)}`}>
                            {log.action}
                          </span>
                        </td>
                        <td className={`px-6 py-4 text-xs italic font-mono max-w-xs truncate md:max-w-none ${
                          isDark ? "text-neutral-400" : "text-neutral-500"
                        }`}>
                          "{log.details}"
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
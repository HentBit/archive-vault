import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTheme } from "../components/contexts/ThemeContext"; // Імпорт теми
import { db, auth } from "../firebase/config";
import { doc, getDoc, collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import Toast from "../components/Toast"; // Імпортуємо новий вид алертів

interface VersionData {
  id: string;
  content: string;
  versionNumber: number;
  createdAt: any;
  author: string;
  comment: string;
}

export default function Document() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme(); // Використовуємо тему
  
  const [docTitle, setDocTitle] = useState("");
  const [currentContent, setCurrentContent] = useState("");
  const [changeComment, setChangeComment] = useState("");
  const [versions, setVersions] = useState<VersionData[]>([]);

  // Стан для керування новими алертами (Toast)
  const [toastOpen, setToastOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  const userEmail = auth.currentUser?.email || "Анонім";
  const isDark = theme === "dark";

  useEffect(() => {
    if (!id) return;

    const fetchDocInfo = async () => {
      const docRef = doc(db, "documents", id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        // Підстраховка під обидва варіанти назви поля назви документа в базі
        setDocTitle(docSnap.data().title || docSnap.data().name || "Без назви");
        setCurrentContent(docSnap.data().content || "");
      }
    };

    fetchDocInfo();

    const q = query(collection(db, `documents/${id}/versions`), orderBy("versionNumber", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const versionsList = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      })) as VersionData[];
      setVersions(versionsList);
    });

    return () => unsubscribe();
  }, [id]);

  const handleSaveVersion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    try {
      const nextVersionNumber = versions.length + 1;
      const commentText = changeComment.trim() || "Оновлення вмісту";

      await addDoc(collection(db, `documents/${id}/versions`), {
        content: currentContent,
        versionNumber: nextVersionNumber,
        createdAt: serverTimestamp(),
        author: userEmail,
        comment: commentText,
      });

      await updateDoc(doc(db, "documents", id), { content: currentContent });

      await addDoc(collection(db, "audit_logs"), {
        user: userEmail,
        action: "Редагування",
        details: `Збережено версію №${nextVersionNumber} для "${docTitle}". Коментар: ${commentText}`,
        timestamp: serverTimestamp()
      });

      setChangeComment("");
      
      setToastMessage(`Версію №${nextVersionNumber} успішно зафіксовано!`);
      setToastOpen(true);
    } catch (error) {
      console.error(error);
      setToastMessage("Помилка при збереженні версії.");
      setToastOpen(true);
    }
  };

  const handleRestoreVersion = async (contentToRestore: string, verNum: number) => {
    if (!id) return;
    try {
      setCurrentContent(contentToRestore);
      await updateDoc(doc(db, "documents", id), { content: contentToRestore });

      await addDoc(collection(db, "audit_logs"), {
        user: userEmail,
        action: "Відновлення версії",
        details: `Відновлено документ "${docTitle}" до версії №${verNum}`,
        timestamp: serverTimestamp()
      });

      setToastMessage(`Вміст документа успішно відновлено до версії №${verNum}!`);
      setToastOpen(true);
    } catch (error) {
      console.error(error);
      setToastMessage("Помилка при відновленні документа.");
      setToastOpen(true);
    }
  };

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors duration-300 ${
      isDark ? "bg-[#0d0d0d] text-neutral-100" : "bg-[#fafafa] text-neutral-950"
    }`}>
      {/* Шапка редактора */}
      <header className={`border-b sticky top-0 z-50 backdrop-blur-md transition-colors duration-300 ${
        isDark ? "border-neutral-800/80 bg-[#121212]/90 shadow-lg shadow-black/40" : "border-neutral-200/60 bg-white/80 shadow-sm shadow-neutral-100/40"
      }`}>
        <div className="max-w-7xl mx-auto px-6 h-24 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => navigate("/dashboard")} 
              className={`text-xs tracking-wider uppercase transition-colors flex items-center gap-1.5 font-medium border-0 bg-transparent cursor-pointer ${
                isDark ? "text-neutral-400 hover:text-white" : "text-neutral-500 hover:text-neutral-900"
              }`}
            >
              <span>←</span> Колекція
            </button>
            <div className={`h-4 w-[1px] ${isDark ? "bg-neutral-800" : "bg-neutral-200"}`}></div>
            <h2 className={`text-lg font-semibold tracking-wide truncate max-w-md m-0 ${isDark ? "text-neutral-200" : "text-neutral-800"}`}>
              {docTitle || "Завантаження..."}
            </h2>
          </div>
          
          <div className="flex items-center gap-4">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-full border transition-all duration-300 text-sm flex items-center justify-center cursor-pointer ${
                isDark ? "bg-neutral-900 border-neutral-800 text-amber-400" : "bg-neutral-50 border-neutral-200 text-neutral-500"
              }`}
            >
              {isDark ? "🌙" : "☀️"}
            </button>
            <div className={`text-[10px] font-mono uppercase px-3 py-1 rounded-full tracking-wider ${
              isDark ? "bg-neutral-900 text-neutral-400 border border-neutral-800" : "bg-neutral-100 text-neutral-500"
            }`}>
              Редактор версій
            </div>
          </div>
        </div>
      </header>

      {/* Робоча зона */}
      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Редактор */}
        <section className={`lg:col-span-7 xl:col-span-8 flex flex-col border rounded-xl p-6 shadow-sm transition-colors ${
          isDark ? "bg-[#121212] border-neutral-800 shadow-black/20" : "bg-white border-neutral-200/80 shadow-neutral-100"
        }`}>
          <h3 className="text-xs uppercase tracking-widest text-neutral-500 font-bold mb-4 mt-0">Вміст документа</h3>
          <form onSubmit={handleSaveVersion} className="flex flex-col flex-1 m-0 p-0">
            <textarea
              value={currentContent}
              onChange={(e) => setCurrentContent(e.target.value)}
              className={`w-full h-[400px] p-5 border rounded-lg outline-none text-base leading-relaxed font-mono transition-all resize-none box-border ${
                isDark 
                  ? "bg-[#161616] border-neutral-800 focus:border-[#d4af37] text-neutral-200 focus:bg-[#121212]" 
                  : "bg-[#fbfbfb] border-neutral-200 focus:border-neutral-950 text-neutral-800 focus:bg-white"
              }`}
              placeholder="Почніть писати ваш текст тут..."
            />
            
            <div className={`mt-5 pt-5 border-0 border-t flex flex-col sm:flex-row gap-3 items-end sm:items-center ${isDark ? "border-neutral-800" : "border-neutral-100"}`}>
              <input 
                type="text"
                placeholder="Додати коментар до цієї версії зміни..."
                value={changeComment}
                onChange={(e) => setChangeComment(e.target.value)}
                className={`w-full px-4 py-3 text-sm border outline-none rounded-md transition-all font-medium box-border ${
                  isDark 
                    ? "bg-[#161616] border-neutral-800 focus:border-[#d4af37] text-white" 
                    : "bg-white border-neutral-200 focus:border-neutral-950 text-neutral-900"
                }`}
              />
              <button type="submit" className={`px-6 py-3 text-sm font-bold tracking-wide rounded-md active:scale-95 transition-all shadow-md whitespace-nowrap w-full sm:w-auto border-0 cursor-pointer ${
                isDark ? "bg-white text-black hover:bg-neutral-200" : "bg-neutral-950 text-white hover:bg-neutral-800"
              }`}>
                💾 Фіксувати версію
              </button>
            </div>
          </form>
        </section>

        {/* Хронологія змін */}
        <section className={`lg:col-span-5 xl:col-span-4 border rounded-xl p-6 shadow-sm flex flex-col h-[560px] transition-colors ${
          isDark ? "bg-[#121212] border-neutral-800 shadow-black/20" : "bg-white border-neutral-200/80 shadow-neutral-100"
        }`}>
          <h3 className="text-xs uppercase tracking-widest text-neutral-500 font-bold mb-4 mt-0">Хронологія змін</h3>
          
          <div className="flex-1 overflow-y-auto pr-1 space-y-4 scrollbar-thin">
            {versions.length === 0 ? (
              <div className="text-center py-20 text-neutral-500 font-medium text-sm">Жодної версії немає</div>
            ) : (
              versions.map((v) => {
                const date = v.createdAt?.toDate ? v.createdAt.toDate().toLocaleString("uk-UA", { hour: '2-digit', minute:'2-digit', day: 'numeric', month: 'short' }) : "Щойно";
                return (
                  <div key={v.id} className={`p-4 rounded-lg border transition-all ${
                    isDark ? "bg-[#161616] border-neutral-800/60" : "bg-neutral-50/50 border-neutral-100"
                  }`}>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${isDark ? "bg-white text-black" : "bg-neutral-900 text-white"}`}>
                        v{v.versionNumber}
                      </span>
                      <span className="text-[11px] text-neutral-400 font-light">{date}</span>
                    </div>
                    <div className={`text-[11px] font-semibold truncate mb-2 ${isDark ? "text-neutral-400" : "text-neutral-500"}`}>
                      👤 {v.author}
                    </div>
                    <div className={`text-xs font-medium italic border p-2.5 rounded-md leading-relaxed ${
                      isDark ? "bg-[#121212] border-neutral-800 text-neutral-300" : "bg-white border-neutral-200/60 text-neutral-700"
                    }`}>
                      "{v.comment}"
                    </div>
                    <div className="mt-3 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(v.content, v.versionNumber)}
                        className={`text-[11px] tracking-wide font-bold border px-3 py-1.5 rounded transition-all shadow-sm cursor-pointer ${
                          isDark 
                            ? "bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white hover:border-neutral-600" 
                            : "bg-white border-neutral-200 text-neutral-600 hover:text-black hover:border-black"
                        }`}
                      >
                        Відновити вміст
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      <Toast 
        message={toastMessage} 
        isOpen={toastOpen} 
        onClose={() => setToastOpen(false)} 
      />
    </div>
  );
}
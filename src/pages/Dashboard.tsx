import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthState } from "../components/contexts/UserContext";
import { useTheme } from "../components/contexts/ThemeContext";
import { db, auth } from "../firebase/config";
import { collection, query, where, onSnapshot, doc, deleteDoc, addDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { motion, Variants, AnimatePresence } from "framer-motion";
import Toast from "../components/Toast"; // Переконайся, що шлях правильний відповідно до структури src/components/Toast.tsx

interface DocumentData {
  id: string;
  name: string;
  createdAt: any;
  isPinned?: boolean;
}

const SkeletonCard = ({ isDark }: { isDark: boolean }) => (
  <div className={`border p-6 rounded-xl h-44 flex flex-col justify-between shadow-sm transition-all duration-300 ${
    isDark ? "bg-[#121212] border-neutral-800 shadow-black/30" : "bg-white border-neutral-200 shadow-neutral-100/50"
  }`}>
    <div className="flex items-start justify-between">
      <div className={`w-10 h-10 rounded-lg animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
      <div className={`w-16 h-6 rounded animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
    </div>
    <div className="mt-4">
      <div className={`h-6 w-3/4 rounded animate-pulse mb-2 ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
      <div className={`h-4 w-1/2 rounded animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
    </div>
  </div>
);

const SkeletonHeader = ({ isDark }: { isDark: boolean }) => (
  <div className="w-full flex items-center justify-between">
    <div className="flex items-center gap-5">
      <div className={`w-32 h-8 rounded animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
      <div className={`w-56 h-8 rounded-full animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
    </div>
    <div className="flex items-center gap-6">
      <div className={`w-8 h-8 rounded-full animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
      <div className={`w-12 h-6 rounded animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
      <div className={`w-20 h-10 rounded-full animate-pulse ${isDark ? "bg-neutral-800" : "bg-neutral-100"}`} />
    </div>
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const { state } = useAuthState();
  const { theme, toggleTheme } = useTheme();
  
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  // Створення документу
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  // Стан для кастомного видалення (Confirm)
  const [deleteConfirm, setDeleteConfirm] = useState<{ isOpen: boolean; docId: string | null }>({
    isOpen: false,
    docId: null
  });

  // Стан для Тостів (Toast)
  const [toast, setToast] = useState({ isOpen: false, message: "" });

  const isDark = theme === "dark";
  const email = state.state === "SIGNED_IN" ? state.currentUser.email : "";
  const uid = state.state === "SIGNED_IN" ? state.currentUser.uid : "";

  useEffect(() => {
    if (!uid) return;
    setIsLoading(true);

    const q = query(collection(db, "documents"), where("owner", "==", uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docsList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as DocumentData[];
      setDocuments(docsList);
      setIsLoading(false);
    }, (error) => {
      console.error(error);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [uid]);

  const showToast = (message: string) => {
    setToast({ isOpen: true, message });
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocName.trim() || !uid) return;

    setIsCreating(true);
    try {
      await addDoc(collection(db, "documents"), {
        name: newDocName.trim(),
        owner: uid,
        createdAt: serverTimestamp(),
        isPinned: false,
      });
      
      await addDoc(collection(db, "audit_logs"), {
        user: email,
        action: "Створення документа",
        details: `Створено документ: "${newDocName.trim()}"`,
        timestamp: serverTimestamp()
      });

      setNewDocName("");
      setIsModalOpen(false);
      showToast("Документ успішно створено!");
    } catch (error) {
      console.error(error);
    } finally {
      setIsCreating(false);
    }
  };

  // Відкриття нашого модного вікна видалення
  const openDeleteConfirm = (e: React.MouseEvent, docId: string) => {
    e.stopPropagation();
    setDeleteConfirm({ isOpen: true, docId });
  };

  // Підтвердження видалення
  const handleExecuteDelete = async () => {
    if (!deleteConfirm.docId) return;
    try {
      await deleteDoc(doc(db, "documents", deleteConfirm.docId));
      showToast("Документ успешно видалено!");
    } catch (error) {
      console.error(error);
    } finally {
      setDeleteConfirm({ isOpen: false, docId: null });
    }
  };

  const handleTogglePin = async (e: React.MouseEvent, docId: string, currentPinned: boolean) => {
    e.stopPropagation();
    try {
      const docRef = doc(db, "documents", docId);
      await updateDoc(docRef, { isPinned: !currentPinned });
      showToast(!currentPinned ? "Документ закріплено вгорі!" : "Документ відкріплено");
    } catch (error) {
      console.error("Помилка при закріпленні документа:", error);
    }
  };

  const filteredAndSortedDocuments = documents
    .filter((doc) => {
      if (!doc || typeof doc.name !== "string") return false;
      return doc.name.toLowerCase().includes(searchQuery.toLowerCase());
    })
    .sort((a, b) => {
      const pinA = a.isPinned ? 1 : 0;
      const pinB = b.isPinned ? 1 : 0;
      if (pinA !== pinB) return pinB - pinA;

      const timeA = a.createdAt?.seconds || 0;
      const timeB = b.createdAt?.seconds || 0;
      return sortBy === "newest" ? timeB - timeA : timeA - timeB;
    });

  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
  };

  const itemVariants: Variants = {
    hidden: { y: 15, opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { duration: 0.3 } },
  };

  return (
    <div className={`min-h-screen font-sans antialiased transition-colors duration-300 selection:bg-[#d4af37]/20 ${
      isDark ? "bg-[#0d0d0d] text-neutral-100" : "bg-[#fafafa] text-neutral-950"
    }`}>
      
      <header className={`border-b sticky top-0 z-40 backdrop-blur-md transition-colors duration-300 ${
        isDark ? "border-neutral-800/80 bg-[#121212]/90 shadow-lg shadow-black/40" : "border-neutral-200/80 bg-white/90 shadow-sm shadow-neutral-100/40"
      }`}>
        <div className="max-w-6xl mx-auto px-6 h-24 flex items-center justify-between">
          {isLoading ? (
            <SkeletonHeader isDark={isDark} />
          ) : (
            <div className="w-full flex items-center justify-between">
              <div className="flex items-center gap-5">
                <h1 className={`text-xl font-light tracking-[0.25em] uppercase select-none m-0 ${isDark ? "text-white" : "text-neutral-950"}`}>
                  Archive
                </h1>
                <div className={`flex items-center gap-2 border px-3 py-1 rounded-full shadow-inner ${
                  isDark ? "bg-neutral-900 border-neutral-800" : "bg-neutral-50 border-neutral-200/70"
                }`}>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <p className={`text-[11px] font-medium tracking-wide m-0 ${isDark ? "text-neutral-400" : "text-neutral-600"}`}>
                    Active vault: <span className={`font-mono font-semibold ${isDark ? "text-neutral-200" : "text-neutral-900"}`}>{email}</span>
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className={`p-2 rounded-full border transition-all duration-300 text-xs flex items-center justify-center cursor-pointer ${
                    isDark ? "bg-neutral-900 border-neutral-800 text-amber-400 hover:border-amber-400" : "bg-neutral-50 border-neutral-200 text-neutral-500 hover:border-neutral-950"
                  }`}
                >
                  {isDark ? "🌙" : "☀️"}
                </button>
                <button 
                  type="button"
                  onClick={() => navigate("/admin")}
                  className={`text-xs font-bold tracking-widest uppercase border-b-2 border-transparent hover:border-current py-1 bg-transparent cursor-pointer transition-colors ${
                    isDark ? "text-neutral-400 hover:text-[#d4af37]" : "text-neutral-500 hover:text-black"
                  }`}
                >
                  Aудит
                </button>
                <button 
                  type="button"
                  onClick={() => auth.signOut()}
                  className={`text-xs font-semibold tracking-wider px-5 py-2 border rounded-full transition-all duration-200 uppercase shadow-sm cursor-pointer ${
                    isDark 
                      ? "bg-neutral-900 border-neutral-800 text-neutral-300 hover:bg-red-950/40 hover:text-red-400" 
                      : "bg-neutral-50 border-neutral-300 text-neutral-800 hover:bg-red-50 hover:text-red-600"
                  }`}
                >
                  Вийти
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className={`flex items-center justify-between mb-12 pb-8 border-b transition-colors duration-300 ${
          isDark ? "border-neutral-800" : "border-neutral-200"
        }`}>
          <div className="flex items-center gap-3">
            <input 
              type="text" 
              placeholder="🔍 Пошук за назвою..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`px-4 py-2.5 w-64 text-sm border-2 rounded-md outline-none transition-all font-medium ${
                isDark ? "bg-[#121212] border-neutral-800 focus:border-[#d4af37] text-white" : "bg-white border-neutral-200 focus:border-neutral-950 text-neutral-900"
              }`} 
            />
            <select 
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className={`px-3 py-2.5 text-sm border-2 rounded-md cursor-pointer font-semibold outline-none transition-all ${
                isDark ? "bg-[#121212] border-neutral-800 text-neutral-300" : "bg-white border-neutral-200 text-neutral-800 focus:border-neutral-950"
              }`}
            >
              <option value="newest">Сортування: Новіші спочатку</option>
              <option value="oldest">Сортування: Старіші спочатку</option>
            </select>
          </div>
          
          <button 
            type="button"
            onClick={() => setIsModalOpen(true)}
            className={`px-6 py-2.5 text-sm font-bold tracking-wide rounded-md active:scale-95 transition-all shadow-md cursor-pointer border-0 ${
              isDark ? "bg-white text-black hover:bg-neutral-200" : "bg-neutral-950 text-white hover:bg-neutral-800"
            }`}
          >
            + Створити документ
          </button>
        </div>

        <h3 className="text-xs uppercase tracking-widest text-neutral-500 mb-6 font-bold">Ваша приватна колекція</h3>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard isDark={isDark} />
            <SkeletonCard isDark={isDark} />
            <SkeletonCard isDark={isDark} />
          </div>
        ) : (
          filteredAndSortedDocuments.length === 0 ? (
            <div className={`text-center py-20 border-2 border-dashed rounded-xl transition-all duration-300 ${
              isDark ? "bg-[#121212] border-neutral-800" : "bg-white border-neutral-200 shadow-inner"
            }`}>
              <p className="text-neutral-500 font-medium text-sm m-0">Документів не знайдено</p>
            </div>
          ) : (
            <motion.div 
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              initial="hidden"
              animate="visible"
              variants={containerVariants}
            >
              {filteredAndSortedDocuments.map((doc) => {
                const pinned = !!doc.isPinned;
                return (
                  <motion.div
                    key={doc.id}
                    onClick={() => navigate(`/document/${doc.id}`)}
                    variants={itemVariants}
                    className={`group relative border-2 p-6 rounded-xl cursor-pointer transition-all duration-300 flex flex-col justify-between h-44 shadow-sm ${
                      isDark 
                        ? `bg-[#121212] ${pinned ? "border-[#d4af37]" : "border-neutral-800/70 hover:border-[#d4af37]"}` 
                        : `bg-white ${pinned ? "border-neutral-950" : "border-neutral-200/80 hover:border-neutral-950"}`
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`transition-colors duration-300 text-3xl ${isDark ? "text-neutral-600 group-hover:text-[#d4af37]" : "text-neutral-400 group-hover:text-[#d4af37]"}`}>📄</div>
                        
                        <button
                          type="button"
                          onClick={(e) => handleTogglePin(e, doc.id, pinned)}
                          className={`text-xs p-1 px-2 rounded-md transition-all duration-200 border cursor-pointer bg-transparent active:scale-90 ${
                            pinned 
                              ? "border-[#d4af37] text-[#d4af37]" 
                              : `opacity-0 group-hover:opacity-100 ${isDark ? "border-neutral-800 text-neutral-500 hover:text-white" : "border-neutral-200 text-neutral-400 hover:text-black"}`
                          }`}
                          title={pinned ? "Відкріпити" : "Закріпити"}
                        >
                          📌 {pinned && <span className="text-[10px] font-mono ml-0.5 font-bold">PINNED</span>}
                        </button>
                      </div>

                      <button 
                        type="button"
                        onClick={(e) => openDeleteConfirm(e, doc.id)} 
                        className={`opacity-0 group-hover:opacity-100 text-xs font-semibold px-2.5 py-1 rounded transition-all duration-200 border cursor-pointer ${
                          isDark ? "bg-neutral-900 text-neutral-400 border-neutral-800 hover:bg-red-950/50 hover:text-red-400" : "bg-neutral-100 text-neutral-500 border-neutral-200 hover:bg-red-50 hover:text-red-600"
                        }`}
                      >
                        Видалити
                      </button>
                    </div>
                    
                    <div className="mt-4">
                      <h4 className={`font-semibold text-lg tracking-wide truncate mb-1 m-0 transition-colors ${
                        isDark ? "text-neutral-200 group-hover:text-white" : "text-neutral-900 group-hover:text-neutral-950"
                      }`}>
                        {doc.name}
                      </h4>
                      <p className="text-[11px] font-mono tracking-wider text-neutral-400 uppercase m-0">
                        ID: {doc.id.substring(0, 12)}...
                      </p>
                    </div>
                    
                    <div className={`absolute bottom-0 left-0 right-0 h-[3px] bg-[#d4af37] origin-left transition-transform duration-300 rounded-b-xl ${pinned ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`}></div>
                  </motion.div>
                );
              })}
            </motion.div>
          )
        )}
      </main>

      {/* МОДАЛКА СТВОРЕННЯ (ВИПРАВЛЕНА: КОМПАКТНА ТА ПО ЦЕНТРУ) */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`relative w-full max-w-[420px] p-8 rounded-2xl border shadow-2xl z-10 box-border flex flex-col transition-colors duration-300 ${
                isDark ? "bg-[#121212] border-neutral-800 text-white" : "bg-white border-neutral-200 text-neutral-950"
              }`}
            >
              <h3 className="text-xl font-light tracking-wide mb-6 text-center m-0">
                Новий документ
              </h3>

              <form onSubmit={handleCreateDocument} className="flex flex-col gap-4 m-0 p-0 w-full">
                <input
                  type="text"
                  placeholder="Назва документа"
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  disabled={isCreating}
                  className={`w-full block box-border px-4 py-3 text-sm border-2 outline-none rounded-xl transition-all font-medium ${
                    isDark 
                      ? "bg-[#161616] border-neutral-800 focus:border-[#d4af37] text-white" 
                      : "bg-white border-neutral-200 focus:border-neutral-950 text-neutral-900"
                  }`}
                  autoFocus
                  required
                />

                <div className="flex gap-3 mt-2 w-full">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className={`w-1/2 block box-border px-4 py-3 text-xs font-bold tracking-widest rounded-xl transition-all uppercase border cursor-pointer ${
                      isDark ? "bg-transparent border-neutral-800 text-neutral-400 hover:bg-neutral-900" : "bg-transparent border-neutral-200 text-neutral-500 hover:bg-neutral-50"
                    }`}
                  >
                    Скасувати
                  </button>
                  
                  <button
                    type="submit"
                    disabled={isCreating}
                    className={`w-1/2 block box-border px-4 py-3 text-xs font-bold tracking-widest rounded-xl transition-all uppercase border-0 shadow-md cursor-pointer ${
                      isDark ? "bg-white text-black hover:bg-neutral-200 disabled:bg-neutral-700" : "bg-neutral-950 text-white hover:bg-neutral-800 disabled:bg-neutral-300"
                    }`}
                  >
                    {isCreating ? "Створення..." : "Зберегти"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* КАСТOМНА МОДАЛКА ВИДAЛЕННЯ (ВИПРАВЛЕНА: КОМПАКТНА ТА ПО ЦЕНТРУ) */}
      <AnimatePresence>
        {deleteConfirm.isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm({ isOpen: false, docId: null })}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className={`relative w-full max-w-[400px] p-8 rounded-2xl border shadow-2xl z-10 box-border flex flex-col items-center text-center transition-colors duration-300 ${
                isDark ? "bg-[#121212] border-neutral-800 text-white" : "bg-white border-neutral-200 text-neutral-950"
              }`}
            >
              <div className="text-4xl mb-4">🗑️</div>
              <h3 className="text-lg font-medium tracking-wide mb-2 m-0">Видалення документа</h3>
              <p className={`text-sm mb-6 m-0 leading-relaxed ${isDark ? "text-neutral-400" : "text-neutral-500"}`}>
                Ви впевнені, що хочете видалити цей документ? Цю дію не можна буде скасувати.
              </p>

              <div className="flex gap-4 w-full">
                <button
                  type="button"
                  onClick={() => setDeleteConfirm({ isOpen: false, docId: null })}
                  className={`w-1/2 block box-border px-4 py-3 text-xs font-bold tracking-widest rounded-xl transition-all uppercase border cursor-pointer ${
                    isDark ? "bg-transparent border-neutral-800 text-neutral-400 hover:bg-neutral-900" : "bg-transparent border-neutral-200 text-neutral-500 hover:bg-neutral-50"
                  }`}
                >
                  Скасувати
                </button>
                
                <button
                  type="button"
                  onClick={handleExecuteDelete}
                  className="w-1/2 block box-border px-4 py-3 text-xs font-bold tracking-widest rounded-xl transition-all uppercase border-0 shadow-md cursor-pointer bg-red-600 text-white hover:bg-red-700 active:scale-95"
                >
                  Видалити
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ТОСТ ДЛЯ ПОВІДОМЛЕНЬ */}
      <Toast 
        isOpen={toast.isOpen} 
        message={toast.message} 
        isDark={isDark} 
        onClose={() => setToast({ ...toast, isOpen: false })} 
      />

    </div>
  );
}
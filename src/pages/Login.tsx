import React, { useState, useEffect } from "react";
import { auth, db } from "../firebase/config";
import { signInWithEmailAndPassword } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { useAuthState } from "../components/contexts/UserContext";
import { useTheme } from "../components/contexts/ThemeContext";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { state } = useAuthState();
  const { theme } = useTheme();

  const isDark = theme === "dark";

  useEffect(() => {
    if (state.state === "SIGNED_IN") {
      navigate("/dashboard");
    }
  }, [state, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email, password);
      await addDoc(collection(db, "audit_logs"), {
        user: email,
        action: "Вхід у систему",
        details: "Користувач успішно авторизувався",
        timestamp: serverTimestamp()
      });
    } catch (err: any) {
      console.error(err);
      setError("Неправильний email або пароль");
    }
  };

  return (
    <div className={`fixed inset-0 flex flex-col justify-center items-center font-sans antialiased px-4 m-0 transition-colors duration-300 ${
      isDark ? "bg-[#0d0d0d]" : "bg-[#fafafa]"
    }`}>
      
      {/* Контейнер-обмежувач, який не дозволить формі розповзтися */}
      <div className="w-[380px] flex flex-col items-center">
        
        {/* Логотип */}
        <div className="mb-8 text-center select-none">
          <h1 className={`text-3xl font-light tracking-[0.25em] uppercase m-0 p-0 ${isDark ? "text-white" : "text-neutral-950"}`}>
            Archive
          </h1>
          <p className="text-[10px] text-neutral-500 tracking-widest uppercase mt-1.5 mb-0 font-medium">Digital Vault</p>
        </div>

        {/* Вікно форми з фіксованою шириною */}
        <div className={`w-full p-8 rounded-2xl border transition-all duration-300 shadow-xl box-border ${
          isDark 
            ? "bg-[#121212] border-neutral-800 shadow-black/50" 
            : "bg-white border-neutral-200/60 shadow-neutral-200/30"
        }`}>
          <h2 className={`text-xl font-light tracking-wide mb-6 text-center m-0 ${isDark ? "text-neutral-200" : "text-neutral-800"}`}>
            Вхід
          </h2>
          
          {error && (
            <p className="bg-red-50 text-red-600 border border-red-200 text-xs font-medium px-3 py-2 rounded-lg mb-4 text-center m-0">
              {error}
            </p>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4 w-full m-0 p-0">
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full block box-border px-4 py-3 text-sm border-2 outline-none rounded-xl transition-all font-medium ${
                isDark 
                  ? "bg-[#161616] border-neutral-800 focus:border-[#d4af37] text-white placeholder-neutral-600" 
                  : "bg-white border-neutral-200 focus:border-neutral-950 text-neutral-900 placeholder-neutral-400"
              }`}
              required
            />
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full block box-border px-4 py-3 text-sm border-2 outline-none rounded-xl transition-all font-medium ${
                isDark 
                  ? "bg-[#161616] border-neutral-800 focus:border-[#d4af37] text-white placeholder-neutral-600" 
                  : "bg-white border-neutral-200 focus:border-neutral-950 text-neutral-900 placeholder-neutral-400"
              }`}
              required
            />
            
            <button type="submit" className={`w-full block box-border mt-2 px-5 py-3.5 text-xs font-bold tracking-widest rounded-xl active:scale-95 transition-all uppercase shadow-md cursor-pointer border-0 ${
              isDark 
                ? "bg-white text-black hover:bg-neutral-200" 
                : "bg-neutral-950 text-white hover:bg-neutral-800"
            }`}>
              Увійти
            </button>
          </form>
          
          <div className="mt-6 pt-5 border-t border-neutral-200/40 text-center">
            <button 
              onClick={() => navigate("/register")} 
              className={`bg-transparent border-0 cursor-pointer text-xs font-semibold tracking-wider border-b border-transparent pb-0.5 transition-colors p-0 ${
                isDark 
                  ? "text-neutral-500 hover:text-[#d4af37] hover:border-[#d4af37]" 
                  : "text-neutral-500 hover:text-neutral-950 hover:border-neutral-950"
              }`}
            >
              Створити акаунт →
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
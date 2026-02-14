
import React, { useState, useMemo } from 'react';
import { GlassCard } from './GlassCard';
import { Meal, GoalType, FoodItem } from '../types';
import { Plus, Search, Apple, Coffee, Utensils, Moon, Sparkles, RefreshCw, Trash2, CheckCircle2, PenTool, X, ChevronRight, Scale, Flame, Zap } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// Fix: Defined DietProps to include user
interface DietProps {
  user: any;
}

const Diet: React.FC<DietProps> = ({ user }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingFoodIA, setLoadingFoodIA] = useState(false);
  const [planMode, setPlanMode] = useState<'selection' | 'active'>('selection');
  const [showMealSelector, setShowMealSelector] = useState(false);
  const [showFoodModal, setShowFoodModal] = useState(false);
  const [targetMealId, setTargetMealId] = useState<string | null>(null);
  
  const [newFood, setNewFood] = useState({
    name: '',
    amount: '100',
  });

  // Fix: Used user.goal to initialize phase
  const [goal] = useState<GoalType>(user?.goal || GoalType.BULKING);
  const [meals, setMeals] = useState<Meal[]>([]);

  const standardMealTypes = [
    { name: 'Café da Manhã', icon: <Coffee size={18} />, time: '08:00' },
    { name: 'Almoço', icon: <Utensils size={18} />, time: '12:30' },
    { name: 'Lanche', icon: <Apple size={18} />, time: '16:30' },
    { name: 'Jantar', icon: <Moon size={18} />, time: '20:00' },
    { name: 'Pré-Treino', icon: <Utensils size={18} />, time: '18:00' },
  ];

  const totals = useMemo(() => {
    return meals.reduce((acc, meal) => ({
      calories: acc.calories + meal.calories,
      protein: acc.protein + meal.protein,
      carbs: acc.carbs + meal.carbs,
      fat: acc.fat + meal.fat,
    }), { calories: 0, protein: 0, carbs: 0, fat: 0 });
  }, [meals]);

  const targetCalories = goal === GoalType.BULKING ? 2800 : 1800;

  const generateAIPlan = async () => {
    setLoadingAI(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Gere um planejamento alimentar estratégico para um usuário em fase de ${goal} (Meta: ${targetCalories}kcal). 
      Retorne um JSON com 4 refeições, incluindo sugestões de alimentos e macros.
      Esquema: [{"name": "...", "suggestion": "...", "calories": 0, "protein": 0, "carbs": 0, "fat": 0}]`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      // Fix: Correctly accessed text property (not method)
      const plan = JSON.parse(response.text.trim());
      const updatedMeals = plan.map((p: any, index: number) => ({
        ...p,
        id: Math.random().toString(36).substr(2, 9),
        time: standardMealTypes[index]?.time || '12:00',
        items: []
      }));
      
      setMeals(updatedMeals);
      setPlanMode('active');
    } catch (error) {
      console.error("Erro ao gerar plano:", error);
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSmartSave = async () => {
    if (!targetMealId || !newFood.name) return;
    
    setLoadingFoodIA(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Você é o banco de dados nutricional do MetaNutri. 
      Calcule os macros para: "${newFood.name}" com a quantidade de ${newFood.amount}g.
      Retorne APENAS um JSON: {"calories": 0, "protein": 0, "carbs": 0, "fat": 0}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: { responseMimeType: "application/json" }
      });

      // Fix: Correctly accessed text property (not method)
      const macros = JSON.parse(response.text.trim());

      setMeals(prev => prev.map(meal => {
        if (meal.id === targetMealId) {
          const newItem: FoodItem = {
            id: Math.random().toString(36).substr(2, 9),
            name: `${newFood.name}`,
            calories: macros.calories || 0,
            protein: macros.protein || 0,
            carbs: macros.carbs || 0,
            fat: macros.fat || 0
          };
          const updatedItems = [...(meal.items || []), newItem];
          return {
            ...meal,
            items: updatedItems,
            calories: updatedItems.reduce((s, i) => s + i.calories, 0),
            protein: updatedItems.reduce((s, i) => s + i.protein, 0),
            carbs: updatedItems.reduce((s, i) => s + i.carbs, 0),
            fat: updatedItems.reduce((s, i) => s + i.fat, 0),
          };
        }
        return meal;
      }));
      
      setShowFoodModal(false);
    } catch (error) {
      console.error("Erro ao calcular macros IA:", error);
      alert("Erro ao processar alimento. Tente novamente.");
    } finally {
      setLoadingFoodIA(false);
    }
  };

  const addManualMeal = (type: typeof standardMealTypes[0]) => {
    const newMeal: Meal = {
      id: Math.random().toString(36).substr(2, 9),
      name: type.name,
      time: type.time,
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      items: []
    };
    setMeals([...meals, newMeal]);
    setShowMealSelector(false);
    setPlanMode('active');
  };

  const openAddFood = (mealId: string) => {
    setTargetMealId(mealId);
    setShowFoodModal(true);
    setNewFood({ name: '', amount: '100' });
  };

  const clearDiet = () => {
    setMeals([]);
    setPlanMode('selection');
  };

  return (
    <div className="flex flex-col gap-6 animate-in slide-in-from-bottom duration-500 pb-28">
      
      {/* Search Header */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={18} />
          <input 
            type="text" 
            placeholder="Buscar alimento inteligente..."
            className="w-full glass rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={generateAIPlan}
          disabled={loadingAI}
          className="p-3 glass rounded-2xl border-purple-500/30 text-purple-400 hover:bg-purple-500/10 transition-all flex items-center justify-center"
        >
          {loadingAI ? <RefreshCw size={20} className="animate-spin" /> : <Sparkles size={20} />}
        </button>
      </div>

      {/* Daily Summary */}
      <GlassCard className="p-4 bg-gradient-to-br from-blue-500/5 to-purple-500/5">
        <div className="flex justify-between items-center mb-4">
          <h4 className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Resumo Diário</h4>
          <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-bold">{goal}</span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          <div className="text-center">
            <p className="text-xs font-bold">{totals.calories}</p>
            <p className="text-[8px] text-gray-500 uppercase">Kcal</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-purple-400">{totals.protein}g</p>
            <p className="text-[8px] text-gray-500 uppercase">Prot</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-green-400">{totals.carbs}g</p>
            <p className="text-[8px] text-gray-500 uppercase">Carb</p>
          </div>
          <div className="text-center">
            <p className="text-xs font-bold text-yellow-500">{totals.fat}g</p>
            <p className="text-[8px] text-gray-500 uppercase">Gord</p>
          </div>
        </div>
      </GlassCard>

      {/* Flow Rendering */}
      {planMode === 'selection' && !showMealSelector && (
        <div className="grid grid-cols-1 gap-4 animate-in fade-in zoom-in-95 duration-500">
          <button onClick={generateAIPlan} disabled={loadingAI} className="w-full h-44 glass rounded-[28px] border-purple-500/20 flex flex-col items-center justify-center gap-4 group active:scale-95 transition-all">
            <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center text-purple-500 group-hover:neon-purple transition-all duration-500">
              {loadingAI ? <RefreshCw size={28} className="animate-spin" /> : <Sparkles size={28} />}
            </div>
            <div className="text-center px-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-purple-400">Plano IA Smart</h3>
              <p className="text-[10px] text-gray-500 uppercase tracking-tighter mt-1">Gerar planejamento automático</p>
            </div>
          </button>

          <button onClick={() => setShowMealSelector(true)} className="w-full h-44 glass rounded-[28px] border-blue-500/20 flex flex-col items-center justify-center gap-4 group active:scale-95 transition-all">
            <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:neon-blue transition-all duration-500">
              <PenTool size={28} />
            </div>
            <div className="text-center px-4">
              <h3 className="text-sm font-bold uppercase tracking-widest text-blue-400">Adicionar Manual</h3>
              <p className="text-[10px] text-gray-500 uppercase tracking-tighter mt-1">Criar refeições personalizadas</p>
            </div>
          </button>
        </div>
      )}

      {showMealSelector && (
        <div className="flex flex-col gap-4 animate-in slide-in-from-right duration-300">
          <div className="flex justify-between items-center px-1">
             <h4 className="text-[10px] text-gray-500 uppercase font-bold tracking-widest">Selecione a Refeição</h4>
             <button onClick={() => setShowMealSelector(false)} className="text-gray-500"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {standardMealTypes.map((type) => (
              <button key={type.name} onClick={() => addManualMeal(type)} className="w-full p-4 glass rounded-2xl flex items-center justify-between hover:border-blue-500/30 active:scale-[0.98] transition-all">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">{type.icon}</div>
                  <span className="font-bold text-sm">{type.name}</span>
                </div>
                <ChevronRight size={18} className="text-gray-600" />
              </button>
            ))}
          </div>
        </div>
      )}

      {planMode === 'active' && !showMealSelector && (
        <div className="flex flex-col gap-4 animate-in fade-in duration-500">
          {meals.map((meal) => (
            <GlassCard key={meal.id} className="p-4 flex flex-col gap-4 group">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                    {meal.name.toLowerCase().includes('café') ? <Coffee size={20} /> : 
                     meal.name.toLowerCase().includes('jantar') ? <Moon size={20} /> : <Utensils size={20} />}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm">{meal.name}</h4>
                    <p className="text-[10px] text-gray-500 uppercase tracking-widest">{meal.time}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <p className="font-bold text-sm">{meal.calories} kcal</p>
                    <div className="flex gap-2 justify-end mt-1">
                      <span className="text-[9px] text-purple-400 font-bold">P: {meal.protein}g</span>
                      <span className="text-[9px] text-green-400 font-bold">C: {meal.carbs}g</span>
                      <span className="text-[9px] text-yellow-500 font-bold">G: {meal.fat}g</span>
                    </div>
                  </div>
                  <button onClick={() => setMeals(meals.filter(m => m.id !== meal.id))} className="text-red-500/30 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {meal.items && meal.items.length > 0 && (
                <div className="flex flex-col gap-2">
                  {meal.items.map(item => (
                    <div key={item.id} className="flex justify-between items-center text-[11px] px-3 py-2 border-l-2 border-blue-500/30 bg-white/5 rounded-r-lg">
                      <div className="flex items-center gap-2">
                         <span className="font-medium text-gray-200">{item.name}</span>
                      </div>
                      <div className="flex items-center gap-3 text-gray-500">
                         <span className="font-mono">{item.calories} kcal</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button 
                onClick={() => openAddFood(meal.id)}
                className="w-full py-3 border border-dashed border-white/10 rounded-xl text-[10px] text-gray-500 uppercase font-bold flex items-center justify-center gap-2 hover:bg-white/5 hover:text-gray-300 transition-all"
              >
                <Plus size={14} /> Adicionar Alimento
              </button>
            </GlassCard>
          ))}

          <div className="flex gap-3 px-1 mt-2">
            <button onClick={clearDiet} className="flex-1 py-3 glass rounded-2xl text-[10px] font-bold uppercase text-gray-500 flex items-center justify-center gap-2 hover:text-red-400 transition-colors">
              <Trash2 size={14} /> Limpar
            </button>
            <button onClick={() => setShowMealSelector(true)} className="flex-[2] py-3 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl text-[10px] font-bold uppercase text-white flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20 active:scale-95 transition-all">
              <Plus size={16} /> Nova Refeição
            </button>
          </div>
        </div>
      )}

      {/* Smart Food Entry Modal */}
      {showFoodModal && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-end animate-in fade-in duration-300">
          <div className="w-full max-w-md mx-auto glass rounded-t-[40px] p-8 border-t border-white/10 animate-in slide-in-from-bottom duration-500 shadow-[0_-20px_50px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-center mb-8">
               <div className="flex items-center gap-3">
                 <div className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                   <Zap size={20} />
                 </div>
                 <div>
                   <h3 className="text-sm font-bold uppercase tracking-widest text-white">Smart Add</h3>
                   <p className="text-[10px] text-gray-500 uppercase font-medium">A IA calcula os macros para você</p>
                 </div>
               </div>
               <button onClick={() => setShowFoodModal(false)} className="w-10 h-10 rounded-full glass flex items-center justify-center text-gray-500 hover:text-white"><X size={20} /></button>
            </div>

            <div className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1 flex items-center gap-2">O que você comeu?</label>
                <input 
                  type="text" 
                  autoFocus
                  placeholder="Ex: Peito de frango, Arroz integral..."
                  className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-1 focus:ring-purple-500/50 text-white placeholder:text-gray-600"
                  value={newFood.name}
                  onChange={e => setNewFood({...newFood, name: e.target.value})}
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-[10px] text-gray-500 uppercase font-bold ml-1 flex items-center gap-2"><Scale size={12} className="text-blue-400" /> Quantidade em gramas</label>
                <div className="relative">
                  <input 
                    type="number" 
                    placeholder="100"
                    className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-xl font-black focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-white"
                    value={newFood.amount} 
                    onChange={e => setNewFood({...newFood, amount: e.target.value})} 
                  />
                  <span className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 font-bold uppercase text-xs">gramas</span>
                </div>
              </div>

              <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-4">
                 <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-400">
                   <Flame size={20} />
                 </div>
                 <p className="text-[10px] text-gray-400 leading-tight">
                   Ao salvar, nossa IA analisará a densidade calórica e distribuirá os macros automaticamente para sua base de dados.
                 </p>
              </div>

              <button 
                onClick={handleSmartSave}
                disabled={loadingFoodIA || !newFood.name}
                className="w-full py-5 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[24px] text-sm font-bold uppercase tracking-[0.2em] text-white shadow-2xl shadow-blue-600/30 active:scale-95 transition-all mt-4 flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {loadingFoodIA ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    <span>Analisando Fisiologia...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    <span>Salvar no Registro</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Diet;

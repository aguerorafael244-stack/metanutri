
import React, { useState, useMemo } from 'react';
import { GlassCard } from './GlassCard';
import { GoalType } from '../types';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Calendar, Plus, RefreshCw, Sparkles, Target, TrendingUp } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";

// Fix: Defined GoalsProps to include user
interface GoalsProps {
  user: any;
}

const Goals: React.FC<GoalsProps> = ({ user }) => {
  const [selectedGoal, setSelectedGoal] = useState<GoalType>(GoalType.MAINTENANCE);
  // Fix: Initialized current weight from user data
  const [currentWeight, setCurrentWeight] = useState<number>(user?.weight || 85.5);
  const [targetWeight, setTargetWeight] = useState<number>(78.0);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [strategicPlan, setStrategicPlan] = useState<string | null>(null);
  const [showInputs, setShowInputs] = useState(false);

  // Precise calculations
  const weightDiff = useMemo(() => Math.abs(currentWeight - targetWeight), [currentWeight, targetWeight]);
  
  // Recommended Pace (kg/week)
  const recommendedPace = useMemo(() => {
    if (selectedGoal === GoalType.CUTTING) return 0.7; // Healthy aggressive cutting
    if (selectedGoal === GoalType.BULKING) return 0.3; // Lean bulking
    return 0;
  }, [selectedGoal]);

  const estimatedWeeks = useMemo(() => {
    if (recommendedPace === 0) return 0;
    return Math.ceil(weightDiff / recommendedPace);
  }, [weightDiff, recommendedPace]);

  // Generate projection data for chart
  const projectionData = useMemo(() => {
    const data = [];
    const weeksToShow = Math.max(8, estimatedWeeks);
    for (let i = 0; i <= weeksToShow; i++) {
      let projectedWeight;
      if (selectedGoal === GoalType.CUTTING) {
        projectedWeight = Math.max(targetWeight, currentWeight - (i * recommendedPace));
      } else if (selectedGoal === GoalType.BULKING) {
        projectedWeight = Math.min(targetWeight, currentWeight + (i * recommendedPace));
      } else {
        projectedWeight = currentWeight;
      }
      data.push({
        week: `S${i}`,
        weight: parseFloat(projectedWeight.toFixed(1))
      });
    }
    return data;
  }, [currentWeight, targetWeight, selectedGoal, recommendedPace, estimatedWeeks]);

  const runStrategicAnalysis = async () => {
    setLoadingAnalysis(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Analise o seguinte plano de metas do usuário MetaNutri:
      - Peso Atual: ${currentWeight}kg
      - Peso Meta: ${targetWeight}kg
      - Objetivo: ${selectedGoal}
      - Diferença de Peso: ${weightDiff.toFixed(1)}kg
      - Ritmo Recomendado: ${recommendedPace}kg/semana
      - Tempo Estimado: ${estimatedWeeks} semanas
      
      Forneça:
      1. Plano estratégico resumido e técnico.
      2. Ajustes sugeridos (ex: se o ritmo é muito agressivo para o peso atual).
      3. Simulação "se manter consistência" (resultados finais projetados).
      
      Seja preciso com números, use tom motivador mas estritamente baseado em dados fisiológicos. Formate em Markdown curto.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      // Fix: Correctly accessed text property (not method)
      setStrategicPlan(response.text || "Análise indisponível.");
    } catch (error) {
      console.error("Erro na análise estratégica:", error);
      setStrategicPlan("Erro ao processar análise. Verifique sua conexão.");
    } finally {
      setLoadingAnalysis(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-in slide-in-from-right duration-500 pb-24">
      {/* Goal Selector */}
      <div className="flex gap-2 p-1 glass rounded-2xl">
        {Object.values(GoalType).map((goal) => (
          <button
            key={goal}
            onClick={() => setSelectedGoal(goal)}
            className={`flex-1 py-2 rounded-xl text-[10px] uppercase tracking-widest font-bold transition-all duration-300 ${
              selectedGoal === goal 
                ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/20' 
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            {goal}
          </button>
        ))}
      </div>

      {/* Conditional: "New Goal" Button or Weight Inputs */}
      {!showInputs ? (
        <button 
          onClick={() => setShowInputs(true)}
          className="w-full aspect-[2/1] glass rounded-[28px] border-dashed border-2 border-blue-500/20 flex flex-col items-center justify-center gap-4 group hover:bg-blue-500/5 transition-all"
        >
          <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 group-hover:neon-blue transition-all duration-500">
            <Plus size={32} />
          </div>
          <div className="text-center">
            <h3 className="text-sm font-bold uppercase tracking-widest text-blue-400">Nova Meta</h3>
            <p className="text-[10px] text-gray-500 uppercase tracking-tighter mt-1">Definir novos parâmetros biométricos</p>
          </div>
        </button>
      ) : (
        <GlassCard className="flex flex-col gap-6 animate-in zoom-in-95 duration-300 relative overflow-hidden">
          <div className="absolute top-4 right-4 text-[10px] text-gray-500 uppercase font-bold flex items-center gap-1 cursor-pointer" onClick={() => setShowInputs(false)}>
            Fechar
          </div>
          <div className="flex items-center gap-2">
            <Target size={16} className="text-blue-500" />
            <h4 className="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">Parâmetros Biométricos</h4>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-gray-500 uppercase font-bold px-1">Peso Atual (kg)</label>
              <input 
                type="number" 
                step="0.1"
                value={currentWeight}
                onChange={(e) => setCurrentWeight(parseFloat(e.target.value) || 0)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xl font-bold focus:outline-none focus:ring-1 focus:ring-blue-500/50 text-white"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[10px] text-gray-500 uppercase font-bold px-1">Peso Meta (kg)</label>
              <input 
                type="number" 
                step="0.1"
                value={targetWeight}
                onChange={(e) => setTargetWeight(parseFloat(e.target.value) || 0)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xl font-bold focus:outline-none focus:ring-1 focus:ring-purple-500/50 text-white"
              />
            </div>
          </div>

          <div className="h-[1px] w-full bg-white/5"></div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col">
              <span className="text-[9px] text-gray-500 uppercase font-bold">Variação Total</span>
              <span className={`text-xl font-black ${selectedGoal === GoalType.CUTTING ? 'text-red-400' : 'text-green-400'}`}>
                {selectedGoal === GoalType.CUTTING ? '-' : '+'}{weightDiff.toFixed(1)} kg
              </span>
            </div>
            <div className="flex flex-col items-end text-right">
              <span className="text-[9px] text-gray-500 uppercase font-bold">Tempo Estimado</span>
              <span className="text-xl font-black text-blue-400">
                {estimatedWeeks} <span className="text-xs font-normal">semanas</span>
              </span>
            </div>
          </div>
        </GlassCard>
      )}

      {/* Strategic Analysis Button */}
      <button 
        onClick={runStrategicAnalysis}
        disabled={loadingAnalysis}
        className="w-full py-4 glass rounded-2xl border-blue-500/20 text-blue-400 font-bold uppercase text-[10px] tracking-widest flex items-center justify-center gap-3 hover:bg-blue-500/10 transition-all group active:scale-95"
      >
        {loadingAnalysis ? <RefreshCw size={16} className="animate-spin" /> : <Sparkles size={16} className="group-hover:rotate-12 transition-transform" />}
        {loadingAnalysis ? 'Analisando Fisiologia...' : 'Analisar Estratégia IA'}
      </button>

      {/* AI Strategy Display */}
      {strategicPlan && (
        <GlassCard className="border-l-4 border-purple-500 bg-purple-500/5 animate-in fade-in zoom-in-95">
          <div className="flex items-start gap-3">
             <div className="p-2 rounded-lg bg-purple-500/20 text-purple-400">
                <Target size={18} />
             </div>
             <div className="flex-1">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-purple-400 mb-2">Plano Estratégico</h4>
                <div className="text-xs text-gray-300 leading-relaxed prose prose-invert max-w-none">
                  {strategicPlan}
                </div>
             </div>
          </div>
        </GlassCard>
      )}

      {/* Projection Chart */}
      <GlassCard className="h-72 flex flex-col gap-4 relative overflow-hidden">
        <div className="flex items-center justify-between z-10">
          <h4 className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Projeção de Curva de Peso</h4>
          <TrendingUp size={16} className="text-blue-500" />
        </div>
        
        <div className="flex-1 z-10">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={projectionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="week" 
                axisLine={false} 
                tickLine={false} 
                tick={{fill: '#4B5563', fontSize: 10}}
              />
              <YAxis 
                domain={['auto', 'auto']} 
                axisLine={false} 
                tickLine={false} 
                tick={{fill: '#4B5563', fontSize: 10}}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#0B1020', 
                  borderColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  fontSize: '12px'
                }}
              />
              <Area 
                type="monotone" 
                dataKey="weight" 
                stroke="#3B82F6" 
                strokeWidth={3}
                fillOpacity={1} 
                fill="url(#colorWeight)" 
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="absolute bottom-4 right-6 text-right z-10">
           <p className="text-[9px] text-gray-600 uppercase font-bold mb-1">Ritmo de Consistência</p>
           <div className="flex gap-1 justify-end">
             {[...Array(5)].map((_, i) => (
               <div key={i} className={`h-1 w-4 rounded-full ${i < 4 ? 'bg-blue-500' : 'bg-white/10'}`}></div>
             ))}
           </div>
        </div>
      </GlassCard>

      {/* Info Warning */}
      <div className="flex items-center gap-3 p-4 rounded-2xl border border-white/5 bg-white/5">
         <Calendar size={18} className="text-gray-500" />
         <p className="text-[10px] text-gray-500 leading-tight">
           Os cálculos baseiam-se em modelos de metabolismo basal padrão. Resultados reais podem variar dependendo da atividade física e consistência nutricional.
         </p>
      </div>
    </div>
  );
};

export default Goals;

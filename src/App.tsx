import { useState, useEffect, ReactNode, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Settings, HelpCircle, LayoutDashboard, History, Lightbulb, PawPrint, Mic, MicOff } from 'lucide-react';
import { ViewType, Animal, NoiseRecord } from './types';

// Initial Mock Data
const INITIAL_ANIMALS: Animal[] = [
  { 
    id: 'bear', 
    name: '바나비 곰', 
    role: '듬직한 리더', 
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBFVXv143NkjCeTOxHuPfR6isbyUnkLIvL5V6KHI2UCo6E4tewkAdszenDC3ibzu7IrYXDvCWRx-3Dz1GeNrf4ZREfKIi2DmeH96zYuocPc8MEsIuWJNHsCidTHzlM7I4kMIdPpXd-FStv4kOHNmbifAgkzEEs8dbO2oRrLhCh0sbvag2E-71vIHaVq_pcWkr7xlVz3xi07i8oNkJKNtwc_nZrRqiQv-CYG4QkvlxrFy8XIsYLa7lyScXbB3C-9EXa6V-XYOUxQMQ', 
    unlocked: true,
    color: 'secondary'
  },
  { 
    id: 'rabbit', 
    name: '로비 토끼', 
    role: '에너지 마스터', 
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBdb9wHE32o7yivAJh7dHkhJCM4Zp4Glcou1alwHoVTslhPPyx8BVeZnpwSRkLUjhH1L66AIZRLVLpqrRculu3kER0Hu1tmEDn7vqqlZohHHFARP48Qy_0zoeHgvN7erpKHHFrJhBtxcPwTMxd_ODHvq_OkdlDDNzD0jkqZUCBuu-b0v_3GCoPlfKn_tbU1aqjLf7Xz8vh07pjrnpiMyBXAHhCTvhod-Pfv2v007N5PAGd3_BOCAdwZ3yfnqm1EJYrCROrfFdGfqw', 
    unlocked: true,
    color: 'primary'
  },
  { 
    id: 'fox', 
    name: '루시 여우', 
    role: '지혜로운 친구', 
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDlNRxqxLU4Lc9HqQesWsNsyRIdwRtA9FW1nvNT7B1PZ_bbW_hEZzBky4b_zJdjW--x3JTYs5pNM8xXQl-p5fK74_fuQgo3Fdsv3O39LcViRsQx9QyK7bhh8qkse6PcLOCUInw47fcMbcTFqM-3UgjjqDuJFGj5y5LR2yCIZNVsn5e-o7YUvMfQIR5zAb8pv54-aDMtEoH_mSYjpXjOAmNxZkGJgHqu68Ao2iRsX_BGK_n1j7KGR98O3R7O_mB3t9FnYEKzEY2uBA', 
    unlocked: true,
    color: 'primary'
  },
  { 
    id: 'elephant', 
    name: '엘리 코끼리', 
    role: '조용한 속삭임', 
    image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBm7KvfOg6qTimfsR8x10CaHz58YF-ODBP1-iAtRT3wa7EmCrqx08NvOJIchV1u7-DGTq4T5WsCbl40k5DRXaCQTApGwTJHD1048s9TbsoBFEhoogvTYNjuA_yMA3BrNMEyNFq3i0txuBFXQk0emdM0j6W0c7igP7PULez-7B3LbvhmKydSY-2X-5pa_GAA8yt0CW0hZcxoie1V-0oK9HbAbSlkllYuJUxN13cqPKhDT4llX3IlSNwHd956B6Vz6eDfmHmGWt42_A', 
    unlocked: false, 
    lockCondition: '5일 연속 조용히 하면 잠금 해제',
    color: 'tertiary'
  },
];

// Helper components
const ViewContainer = ({ children, id }: { children: ReactNode, id: string }) => (
  <motion.div
    key={id}
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    transition={{ duration: 0.3 }}
    className="w-full max-w-7xl mx-auto px-4 pb-32 pt-8"
  >
    {children}
  </motion.div>
);

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('meter');
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [threshold, setThreshold] = useState(50);
  const [selectedAnimal, setSelectedAnimal] = useState(INITIAL_ANIMALS[0]);
  const [isMicEnabled, setIsMicEnabled] = useState(false);
  const [history, setHistory] = useState<NoiseRecord[]>([]);
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState(30);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Microphone Logic
  const startMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const audioContext = new AudioContext();
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;
      setIsMicEnabled(true);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateLevel = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        const sum = dataArray.reduce((acc, val) => acc + val, 0);
        const average = sum / dataArray.length;
        // Dampen sensitivity to prevent jitter (lowered multiplier from 1.1 to 0.7)
        const normalized = Math.min(100, Math.round(average * 0.7));
        setNoiseLevel(prev => (prev * 0.9 + normalized * 0.1)); // Much stronger EMA smoothing (0.9 instead of 0.7)
        requestAnimationFrame(updateLevel);
      };
      updateLevel();
    } catch (err) {
      console.error('Microphone error:', err);
      alert('마이크를 연결하거나 권한을 허용해주세요!');
    }
  };

  const stopMicrophone = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    audioContextRef.current?.close();
    setIsMicEnabled(false);
    setNoiseLevel(0);
  };

  // Timer logic
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((t) => t - 1);
      }, 1000);
    } else if (timeLeft === 0 && timerActive) {
      setTimerActive(false);
      alert('집중 학습 시간이 종료되었습니다! 정말 잘했어요!');
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  // Generate dynamic history based on current time
  useEffect(() => {
    const updateHistory = () => {
      const now = new Date();
      const newHistory: NoiseRecord[] = [];
      for (let i = 5; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 10 * 60 * 1000);
        newHistory.push({
          time: `${time.getHours()}:${time.getMinutes().toString().padStart(2, '0')}`,
          level: Math.random() * 40 + 20,
          isLoud: Math.random() > 0.8
        });
      }
      setHistory(newHistory);
    };
    updateHistory();
    const interval = setInterval(updateHistory, 1000 * 60); // Update every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-surface font-body text-on-surface">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-surface/80 backdrop-blur-xl border-b border-outline-variant/30">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-container rounded-lg flex items-center justify-center">
              <PawPrint className="text-primary w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-bold text-primary">NoisePals</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={isMicEnabled ? stopMicrophone : startMicrophone}
              className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold transition-all shadow-md ${
                isMicEnabled ? 'bg-error text-white' : 'bg-primary text-white'
              }`}
            >
              {isMicEnabled ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {isMicEnabled ? '끄기' : '모니터링 시작'}
            </button>
            <button 
              onClick={() => setCurrentView('tips')}
              className="p-2 hover:bg-surface-container rounded-full transition-colors"
            >
              <HelpCircle className="w-6 h-6 text-on-surface-variant" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {currentView === 'meter' && (
          <ViewContainer id="meter">
            <MeterView 
              noiseLevel={noiseLevel} 
              threshold={threshold} 
              animal={selectedAnimal} 
              isMicEnabled={isMicEnabled} 
              onStatsClick={() => setCurrentView('history')}
              onRewardsClick={() => setCurrentView('animals')}
              timerActive={timerActive}
              timeLeft={timeLeft}
            />
          </ViewContainer>
        )}
        {currentView === 'animals' && (
          <ViewContainer id="animals">
            <AnimalsView 
              animals={INITIAL_ANIMALS} 
              onSelect={setSelectedAnimal} 
              selectedId={selectedAnimal.id} 
              onBack={() => setCurrentView('meter')}
            />
          </ViewContainer>
        )}
        {currentView === 'history' && (
          <ViewContainer id="history">
            <HistoryView 
              threshold={threshold} 
              setThreshold={setThreshold} 
              history={history} 
              selectedDuration={selectedDuration}
              setSelectedDuration={setSelectedDuration}
              timerActive={timerActive}
              setTimerActive={setTimerActive}
              setTimeLeft={setTimeLeft}
            />
          </ViewContainer>
        )}
        {currentView === 'tips' && (
          <ViewContainer id="tips">
            <TipsView />
          </ViewContainer>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 w-full z-50 bg-surface-container-low/90 backdrop-blur-lg border-t border-outline-variant/30 pb-4 pt-2">
        <div className="max-w-md mx-auto flex justify-around items-end h-16 px-4">
          <NavItem 
            isActive={currentView === 'meter'} 
            onClick={() => setCurrentView('meter')} 
            icon={<LayoutDashboard />} 
            label="측정기" 
          />
          <NavItem 
            isActive={currentView === 'animals'} 
            onClick={() => setCurrentView('animals')} 
            icon={<PawPrint />} 
            label="캐릭터" 
          />
          <NavItem 
            isActive={currentView === 'history'} 
            onClick={() => setCurrentView('history')} 
            icon={<History />} 
            label="기록" 
          />
          <NavItem 
            isActive={currentView === 'tips'} 
            onClick={() => setCurrentView('tips')} 
            icon={<Lightbulb />} 
            label="팁" 
          />
        </div>
      </nav>
    </div>
  );
}

function NavItem({ isActive, onClick, icon, label }: { isActive: boolean, onClick: () => void, icon: ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center justify-center transition-all duration-300 relative ${
        isActive ? 'text-primary' : 'text-on-surface-variant/60 hover:text-on-surface-variant'
      }`}
    >
      <div className={`p-3 rounded-full transition-all duration-300 ${
        isActive ? 'bg-primary-container text-primary -translate-y-2 bubbly-shadow' : ''
      }`}>
        {icon}
      </div>
      <span className="font-label text-[10px] mt-1 font-bold">{label}</span>
    </button>
  );
}

function MeterView({ 
  noiseLevel, 
  threshold, 
  animal, 
  isMicEnabled, 
  onStatsClick, 
  onRewardsClick,
  timerActive,
  timeLeft
}: { 
  noiseLevel: number, 
  threshold: number, 
  animal: Animal, 
  isMicEnabled: boolean,
  onStatsClick: () => void,
  onRewardsClick: () => void,
  timerActive: boolean,
  timeLeft: number
}) {
  const isLoud = noiseLevel > threshold;
  
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };
  
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      {!isMicEnabled && !timerActive && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-8 p-4 bg-tertiary-container rounded-2xl border border-tertiary/20 text-on-tertiary-container text-center max-w-sm"
        >
          <p className="font-bold mb-2">마이크가 꺼져있어요!</p>
          <p className="text-sm">상단 메뉴의 '모니터링 시작' 버튼을 눌러 교실 소음을 측정해보세요.</p>
        </motion.div>
      )}

      <div className="mb-8 flex flex-col items-center gap-4">
        {timerActive && (
          <div className="bg-primary px-6 py-2 rounded-full text-white font-bold animate-pulse shadow-lg flex items-center gap-2">
            <History className="w-4 h-4" /> 집중 학습 중: {formatTime(timeLeft)}
          </div>
        )}
        <motion.div 
          animate={{
            backgroundColor: isLoud ? 'var(--color-tertiary-container)' : 'var(--color-primary-container)',
            color: isLoud ? 'var(--color-on-tertiary-container)' : 'var(--color-on-primary-container)'
          }}
          className="px-6 py-3 rounded-full shadow-lg border-2 border-white/50 font-label uppercase tracking-widest text-sm flex items-center gap-2"
        >
          {isLoud ? (
            <>
              <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity }}>⚠️</motion.div>
              조금 시끄러워요!
            </>
          ) : (
            <>
              <div className="w-2 h-2 rounded-full bg-current animate-pulse" />
              속삭임 구역: 활성화 중
            </>
          )}
        </motion.div>
      </div>

      <div className="relative w-[300px] h-[300px] md:w-[400px] md:h-[400px] flex items-center justify-center">
        <svg className="w-full h-full -rotate-90">
          <circle
            cx="50%"
            cy="50%"
            r="45%"
            className="text-surface-container-high"
            fill="transparent"
            stroke="currentColor"
            strokeWidth="24"
            strokeLinecap="round"
          />
          <motion.circle
            cx="50%"
            cy="50%"
            r="45%"
            initial={{ strokeDasharray: "0 1000" }}
            animate={{ 
              strokeDasharray: `${(noiseLevel / 100) * 850} 1000`,
              color: isLoud ? 'var(--color-tertiary)' : 'var(--color-primary)'
            }}
            fill="transparent"
            stroke="currentColor"
            strokeWidth="24"
            strokeLinecap="round"
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </svg>

        <div className="absolute flex flex-col items-center text-center">
           <motion.div 
             animate={isLoud ? { y: [0, -5, 0], scale: 1.05 } : {}}
             className="relative w-40 h-40 md:w-56 md:h-56 mb-4"
           >
             <img 
               src={animal.image} 
               alt={animal.name}
               className={`w-full h-full object-contain rounded-full border-8 border-white shadow-2xl transition-all duration-500 ${isLoud ? 'hue-rotate-[320deg] grayscale-[0.2]' : ''}`} 
             />
             <div className="absolute inset-x-0 -bottom-4 h-4 bg-black/10 blur-xl rounded-full" />
           </motion.div>
           <h2 className={`font-display text-3xl font-bold mb-1 ${isLoud ? 'text-tertiary' : 'text-primary'}`}>
             {isLoud ? '어머나!' : '훌륭해요!'}
           </h2>
           <p className="font-body text-on-surface-variant font-medium">
             {isLoud ? '조금 시끄러운 것 같아요!' : '우리 반은 아주 평온해요'}
           </p>
        </div>

        <div className="absolute -bottom-10 flex items-center justify-center">
          <div className="bg-secondary-container text-on-secondary-container px-6 py-2 rounded-full font-label text-xs shadow-sm border border-secondary/20 font-bold">
            CURRENT: {Math.round(noiseLevel)}dB
          </div>
        </div>
      </div>

      <div className="mt-24 grid grid-cols-2 gap-6 w-full max-w-sm">
        <button 
          onClick={onStatsClick}
          className="squish-btn bg-white hover:bg-surface-container flex items-center justify-center gap-3 py-4 px-6 rounded-lg border-2 border-primary-container/30 text-primary font-bold shadow-lg"
        >
          <History className="w-5 h-5" /> 통계
        </button>
        <button 
          onClick={onRewardsClick}
          className="squish-btn bg-secondary-container hover:bg-secondary text-on-secondary-container flex items-center justify-center gap-3 py-4 px-6 rounded-lg font-bold shadow-lg"
        >
          <PawPrint className="w-5 h-5" /> 캐릭터 변경
        </button>
      </div>
    </div>
  );
}

function AnimalsView({ animals, selectedId, onSelect, onBack }: { animals: Animal[], selectedId: string, onSelect: (a: Animal) => void, onBack: () => void }) {
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <span className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-secondary-container text-on-secondary-container font-label text-xs mb-4">
            🌟 나의 캐릭터 친구들
          </span>
          <h1 className="font-display text-5xl font-bold text-primary">캐릭터 컬렉션</h1>
          <p className="font-body text-lg text-on-surface-variant max-w-xl mt-2">
            교실을 조용히 유지해서 측정기에 사용할 새로운 3D 캐릭터 친구들을 만나보세요!
          </p>
        </div>
        <button 
          onClick={onBack}
          className="squish-btn bg-primary text-on-primary font-label text-sm px-8 py-4 rounded-lg flex items-center gap-3 shadow-lg"
        >
          <LayoutDashboard className="w-5 h-5" /> 측정기로 돌아가기
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {animals.map((animal) => (
          <motion.div
            key={animal.id}
            whileHover={{ scale: 1.02 }}
            className={`p-6 rounded-3xl border-2 transition-all relative ${
              animal.unlocked 
                ? selectedId === animal.id ? 'bg-surface-container-lowest border-primary shadow-xl ring-4 ring-primary/10' : 'bg-surface-container-lowest border-outline-variant hover:border-primary'
                : 'bg-surface-container/50 border-outline-variant grayscale backdrop-blur-sm'
            }`}
          >
            {!animal.unlocked && (
              <div className="absolute inset-0 flex flex-col items-center justify-center z-10 bg-surface/40 backdrop-blur-[2px] rounded-3xl">
                <div className="bg-surface-container-highest p-4 rounded-full shadow-lg mb-3">
                  <div className="w-8 h-8">🔒</div>
                </div>
                <span className="bg-on-surface text-surface px-4 py-1 rounded-full text-xs font-bold">잠금됨</span>
              </div>
            )}
            
            {animal.unlocked && selectedId === animal.id && (
              <div className="absolute top-4 right-4 z-10">
                <div className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold border border-primary/20">사용 중</div>
              </div>
            )}

            <div className={`aspect-square rounded-2xl flex items-center justify-center mb-6 overflow-hidden ${
              animal.id === 'rabbit' || animal.id === 'fox' ? 'bg-primary-container/20' : 
              animal.id === 'bear' ? 'bg-secondary-container/20' : 'bg-tertiary-container/20'
            }`}>
              <img src={animal.image} alt={animal.name} className="w-full h-full object-contain drop-shadow-2xl" />
            </div>

            <div className="text-center">
              <h3 className="font-display text-2xl font-bold text-on-surface mb-1">{animal.name}</h3>
              <p className="text-on-surface-variant font-label text-xs tracking-widest mb-4 uppercase">{animal.role}</p>
              
              {animal.unlocked ? (
                <button 
                  disabled={selectedId === animal.id}
                  onClick={() => onSelect(animal)}
                  className={`w-full py-3 rounded-xl font-bold transition-all ${
                    selectedId === animal.id 
                      ? 'bg-surface-container text-primary border-2 border-primary' 
                      : 'bg-secondary text-white hover:brightness-110 squish-btn'
                  }`}
                >
                  {selectedId === animal.id ? '선택됨' : '친구 선택'}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 text-on-surface-variant">
                  <div className="w-4 h-4">⌛</div>
                  <span className="font-label text-[10px]">{animal.lockCondition}</span>
                </div>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function HistoryView({ 
  threshold, 
  setThreshold, 
  history,
  selectedDuration,
  setSelectedDuration,
  timerActive,
  setTimerActive,
  setTimeLeft
}: { 
  threshold: number, 
  setThreshold: (v: number) => void, 
  history: NoiseRecord[],
  selectedDuration: number,
  setSelectedDuration: (v: number) => void,
  timerActive: boolean,
  setTimerActive: (v: boolean) => void,
  setTimeLeft: (v: number) => void
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-12 lg:col-span-5 space-y-8">
        <div className="space-y-2">
          <h2 className="font-display text-4xl font-bold text-primary">교실 관리</h2>
          <p className="font-body text-lg text-on-surface-variant">우리 동물 친구들의 소음 민감도를 조절해보세요.</p>
        </div>

        <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-lg border border-outline-variant/30 space-y-8">
          <div className="flex justify-between items-center">
            <h3 className="font-display text-xl font-bold">청력 민감도</h3>
            <div className="w-10 h-10 bg-secondary/10 rounded-full flex items-center justify-center text-secondary">
              <Mic className="w-5 h-5" />
            </div>
          </div>
          
          <div className="space-y-6">
            <div className="flex items-center justify-between opacity-60 font-label text-[10px] uppercase font-bold px-2">
              <div className="flex flex-col items-center gap-1">🌙 <span>조용하게</span></div>
              <div className="flex flex-col items-center gap-1 text-primary opacity-100">🔊 <span>평균 상태</span></div>
              <div className="flex flex-col items-center gap-1">🎉 <span>활기차게</span></div>
            </div>
            
            <div className="px-4">
              <input 
                type="range" 
                min="30" 
                max="90" 
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full h-3 bg-surface-container-high rounded-full appearance-none cursor-pointer accent-primary"
              />
              <div className="flex justify-between mt-2 text-[10px] text-on-surface-variant font-bold">
                <span>30dB</span>
                <span>Threshold: {threshold}dB</span>
                <span>90dB</span>
              </div>
            </div>
          </div>
          
          <p className="font-body text-sm text-center text-on-surface-variant bg-surface-container-low p-4 rounded-xl">
            교실이 너무 활기차지면 <span className="font-bold text-primary">토끼</span> 친구가 알려줄 거예요!
          </p>
        </div>

        <div className="bg-surface-container-low p-8 rounded-3xl border border-outline-variant/30 space-y-4">
          <h3 className="font-display text-xl font-bold">집중 학습 시간</h3>
          <div className="flex gap-4">
            {[15, 30, 45].map(t => (
              <button 
                key={t} 
                onClick={() => setSelectedDuration(t)}
                className={`flex-1 py-4 rounded-2xl font-bold transition-all border-2 ${selectedDuration === t ? 'bg-primary-container border-primary text-on-primary-container' : 'bg-white border-outline-variant hover:border-primary'}`}
              >
                {t}m
              </button>
            ))}
          </div>
          <button 
            onClick={() => {
              setTimeLeft(selectedDuration * 60);
              setTimerActive(true);
            }}
            disabled={timerActive}
            className={`w-full py-4 rounded-2xl font-bold squish-btn shadow-md ${
              timerActive ? 'bg-surface-container text-on-surface-variant' : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            {timerActive ? '모드 작동 중...' : '집중 모드 시작'}
          </button>
          {timerActive && (
             <button 
               onClick={() => setTimerActive(false)}
               className="w-full text-error text-sm font-bold mt-2"
             >
               그만하기
             </button>
          )}
        </div>
      </div>

      <div className="md:col-span-12 lg:col-span-7">
        <div className="bg-surface-container-lowest p-8 rounded-3xl shadow-lg border border-outline-variant/30 h-full flex flex-col">
          <div className="flex justify-between items-end mb-10">
            <div>
              <h2 className="font-display text-3xl font-bold">소음 기록</h2>
              <p className="font-body text-on-surface-variant">교실 소음 수치가 실시간 반영됩니다.</p>
            </div>
            <div className="bg-primary/10 px-4 py-2 rounded-full flex items-center gap-2">
              <div className="w-2 h-2 bg-primary rounded-full" />
              <span className="font-label text-[10px] text-primary uppercase font-bold">평균 상태: 평온함</span>
            </div>
          </div>
          
          <div className="flex-1 flex items-end justify-between gap-4 h-64 px-4 border-b border-outline-variant/10 pb-4">
            {history.map((record, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-4 group">
                <motion.div 
                  initial={{ height: 0 }}
                  animate={{ height: `${record.level}%` }}
                  className={`w-full rounded-t-xl relative transition-all duration-500 ${
                    record.level > threshold ? 'bg-tertiary/60' : 'bg-primary/40'
                  }`}
                >
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-on-surface text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                    {Math.round(record.level)}dB
                  </div>
                </motion.div>
                <span className="font-label text-[10px] text-on-surface-variant font-bold">{record.time}</span>
              </div>
            ))}
          </div>

          <div className="mt-12 p-6 bg-surface-container-low rounded-2xl border border-outline-variant/20 flex items-center gap-6">
            <img 
              src={INITIAL_ANIMALS[0].image} 
              className="w-20 h-20 rounded-full border-4 border-white shadow-md object-contain" 
            />
            <div>
              <p className="font-display text-lg font-bold">바나비 곰이 말해요:</p>
              <p className="font-body text-sm text-on-surface-variant italic">
                "현재 시간 기준으로 기록을 보여드리고 있어요! 우리 반은 아주 모범적이고 조용하네요. 정말 잘하고 있어요!"
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TipsView() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <h1 className="font-display text-4xl font-bold text-primary">평화로운 교실을 위한 꿀팁 💡</h1>
      <div className="grid gap-6">
        {[
          { title: "속삭임 목소리를 사용해요", text: "친한 친구에게만 들릴 정도로 작은 목소리로 말하면 동물 친구들이 아주 좋아해요." },
          { title: "발소리를 깃털처럼 가볍게", text: "교실에서 이동할 때는 닌자나 고양이처럼 부드럽게 걸어보세요." },
          { title: "물건은 부드럽게 내려놓아요", text: "연필이나 책상을 사용할 때 소리가 나지 않게 조심하면 집중력이 쑥쑥 올라가요!" }
        ].map((tip, i) => (
          <div key={i} className="p-8 bg-surface-container-lowest rounded-3xl shadow-md border border-outline-variant/30 flex gap-6 items-start">
            <div className="text-4xl">✨</div>
            <div>
              <h3 className="font-display text-xl font-bold text-primary mb-2">{tip.title}</h3>
              <p className="font-body text-on-surface-variant leading-relaxed">{tip.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

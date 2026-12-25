import { Pause, Play, RotateCcw, Home, Route, GitCommitHorizontal, Zap, ShieldCheck } from 'lucide-react';
import { HudSnapshot, LINE_THEMES, UpgradeChoice } from '../game/types';

function UpgradeIcon({ choice }: { choice: UpgradeChoice }) {
  if (choice.relief) return <ShieldCheck className="w-5 h-5 text-[#1B7A58]" strokeWidth={1.8} />;
  if (choice.id === 'bridges_pack') return <GitCommitHorizontal className="w-5 h-5 text-[#1E5A9E]" strokeWidth={1.8} />;
  if (choice.id === 'express_pack') return <Zap className="w-5 h-5 text-[#CF8416]" strokeWidth={1.8} />;
  return <Route className="w-5 h-5 text-[#1B2028]" strokeWidth={1.8} />;
}

export function UpgradeModal({
  week,
  choices,
  onSelect,
}: {
  week: number;
  choices: UpgradeChoice[];
  onSelect: (id: string) => void;
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1B2028]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-title"
    >
      <div className="w-full max-w-xl bg-[#F6F3ED] border border-[#1B2028]/18 rounded-xl shadow-[0_24px_60px_rgba(27,32,40,0.22)] p-6 md:p-7">
        <div className="flex items-baseline justify-between gap-4 border-b border-[#1B2028]/12 pb-4">
          <div>
            <p className="text-xs text-[#5C626B] font-mono tabular-nums">Semana {week}</p>
            <h2
              id="upgrade-title"
              className="text-2xl md:text-3xl font-semibold text-[#1B2028] tracking-[-0.02em] mt-0.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Elige una mejora para la red
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
          {choices.map((choice) => (
            <button
              key={choice.id}
              type="button"
              onClick={() => onSelect(choice.id)}
              className="group text-left bg-[#FFFFFF] hover:bg-[#FAF8F4] border border-[#1B2028]/14 hover:border-[#1B2028]/45 rounded-lg p-5 transition-[transform,border-color,background-color] duration-150 ease-out active:scale-[0.985] cursor-pointer flex flex-col justify-between gap-4 min-h-[148px]"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <UpgradeIcon choice={choice} />
                </div>
                <h3 className="text-base font-semibold text-[#1B2028] leading-snug">{choice.title}</h3>
                <p className="text-sm text-[#5C626B] leading-relaxed">{choice.detail}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#1B2028] border-t border-[#1B2028]/10 pt-3">
                {choice.roads > 0 && <span>+{choice.roads} vías</span>}
                {choice.bridges > 0 && <span>+{choice.bridges} {choice.bridges === 1 ? 'puente' : 'puentes'}</span>}
                {choice.express > 0 && <span>+{choice.express} {choice.express === 1 ? 'expreso' : 'expresos'}</span>}
                {choice.relief && <span className="text-[#1B7A58]">− presión</span>}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PauseModal({
  hud,
  onResume,
  onRestart,
  onTitle,
}: {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1B2028]/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="w-full max-w-sm bg-[#F6F3ED] border border-[#1B2028]/18 rounded-xl shadow-[0_24px_60px_rgba(27,32,40,0.22)] p-6">
        <div className="flex items-center justify-between border-b border-[#1B2028]/12 pb-3.5">
          <div>
            <p className="text-xs text-[#5C626B]">{hud.cityName}</p>
            <h2
              id="pause-title"
              className="text-2xl font-semibold text-[#1B2028] tracking-[-0.02em]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Pausa
            </h2>
          </div>
          <Pause className="w-5 h-5 text-[#5C626B]" strokeWidth={1.8} />
        </div>

        <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#5C626B] py-4 border-b border-[#1B2028]/10">
          <span>Viajes: <strong className="text-[#1B2028] font-semibold">{hud.score}</strong></span>
          <span>Semana <strong className="text-[#1B2028] font-semibold">{hud.week}</strong></span>
          <span>Récord: <strong className="text-[#1B2028] font-semibold">{hud.bestScore}</strong></span>
        </div>

        <div className="flex flex-col gap-2.5 mt-5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 px-5 rounded-lg bg-[#1B2028] hover:bg-[#2C333E] text-[#F6F3ED] text-sm font-medium transition-[transform,background-color] duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Continuar
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 px-5 rounded-lg bg-[#FFFFFF] hover:bg-[#EDE9E0] text-[#1B2028] border border-[#1B2028]/15 text-sm font-medium transition-[transform,background-color] duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Reiniciar mapa
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 px-5 rounded-lg text-[#5C626B] hover:text-[#1B2028] text-sm font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Volver al inicio
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameOverModal({
  hud,
  onRestart,
  onTitle,
}: {
  hud: HudSnapshot;
  onRestart: () => void;
  onTitle: () => void;
}) {
  const failedLabel = hud.failedHubColor ? LINE_THEMES[hud.failedHubColor].label : '';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#1B2028]/42"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
    >
      <div className="w-full max-w-md bg-[#F6F3ED] border border-[#1B2028]/18 rounded-xl shadow-[0_28px_72px_rgba(27,32,40,0.28)] p-6 md:p-7">
        <div className="border-b border-[#1B2028]/12 pb-4">
          <div className="flex items-center gap-2 text-xs text-[#C93A32] font-medium">
            <span>{hud.cityName}</span>
            <span aria-hidden="true">·</span>
            <span>Núcleo saturado{failedLabel ? ` (${failedLabel})` : ''}</span>
          </div>
          <h2
            id="gameover-title"
            className="text-3xl font-semibold text-[#1B2028] tracking-[-0.02em] mt-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Red colapsada
          </h2>
        </div>

        <div className="flex items-baseline justify-between py-5 border-b border-[#1B2028]/10">
          <div>
            <p className="text-xs text-[#5C626B]">Viajes completados</p>
            <p className="text-5xl font-semibold text-[#1B2028] font-mono tabular-nums tracking-tight mt-1">
              {hud.score}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-[#5C626B]">
              {hud.isNewBest ? 'Nuevo récord' : 'Mejor marca'}
            </p>
            <p className="text-2xl font-semibold text-[#1B2028] font-mono tabular-nums mt-1">
              {hud.bestScore}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4 py-4 text-xs font-mono tabular-nums text-[#5C626B]">
          <div>
            <span className="block text-[#5C626B] font-sans">Semana</span>
            <span className="text-base font-semibold text-[#1B2028]">{hud.week}</span>
          </div>
          <div>
            <span className="block text-[#5C626B] font-sans">Vías</span>
            <span className="text-base font-semibold text-[#1B2028]">{hud.roadLengthBuilt}</span>
          </div>
          <div>
            <span className="block text-[#5C626B] font-sans">Puentes</span>
            <span className="text-base font-semibold text-[#1B2028]">{hud.bridgesBuilt}</span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 mt-4">
          <button
            type="button"
            onClick={onRestart}
            className="flex-1 py-2.5 px-5 rounded-lg bg-[#1B2028] hover:bg-[#2C333E] text-[#F6F3ED] text-sm font-medium transition-[transform,background-color] duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            Jugar de nuevo
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="py-2.5 px-5 rounded-lg bg-[#FFFFFF] hover:bg-[#EDE9E0] text-[#1B2028] border border-[#1B2028]/15 text-sm font-medium transition-[transform,background-color] duration-150 active:scale-[0.985] cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            Inicio
          </button>
        </div>
      </div>
    </div>
  );
}

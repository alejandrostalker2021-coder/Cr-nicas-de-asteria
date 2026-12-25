import { useState } from 'react';
import { Gamepad2, Layout, Monitor, Move, RotateCcw, Save, Settings, X } from 'lucide-react';
import { AsteriaEngine } from '../asteria/engine';
import {
  AsteriaSettings,
  PpssppBackend,
  PpssppPostShader,
  PpssppRenderMode,
  PpssppSpeedCounter,
  PpssppSplineQuality,
  PpssppTexFilter,
  PpssppTexScaling,
} from '../asteria/save';

type SettingsTab = 'graphics' | 'ui' | 'controls';

interface SettingsModalProps {
  settings: AsteriaSettings;
  engine: AsteriaEngine | null;
  onEnableHudEditor: () => void;
  onClose: () => void;
}

export function SettingsModal({ settings, engine, onEnableHudEditor, onClose }: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [savedToast, setSavedToast] = useState(false);

  const handleSave = () => {
    engine?.saveState(false);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#060B14]/84"
      role="dialog"
      aria-modal="true"
      aria-label="Configuraciones"
    >
      <div className="w-full max-w-[740px] max-h-[92dvh] flex flex-col bg-[#0D1A2E] border-2 border-[#4B74A6] rounded-xl shadow-[0_24px_72px_rgba(0,0,0,0.85)] overflow-hidden text-[#EAF2FF]">
        {/* Header estilo MLBB */}
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 bg-[#12243F] border-b border-[#4B74A6]/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 text-[#7DC4FF]" />
            <h2 className="text-sm sm:text-base font-bold tracking-[0.04em]" style={{ fontFamily: 'var(--font-display)' }}>
              Configuraciones
            </h2>
            <span className="hidden sm:inline text-[11px] text-[#9CC0E8]">
              · Guardado automático activo
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar configuraciones"
            className="h-8 w-8 rounded-lg bg-[#0A1322] border border-[#4B74A6]/50 text-[#BFD9F5] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Left tab rail + right options panel */}
        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          <nav className="flex sm:flex-col gap-1 p-2 sm:p-2.5 sm:w-[172px] bg-[#091322] border-b sm:border-b-0 sm:border-r border-[#4B74A6]/35 shrink-0 overflow-x-auto">
            {[
              { id: 'graphics' as const, label: 'Gráficos', icon: Monitor },
              { id: 'ui' as const, label: 'Interfaz', icon: Layout },
              { id: 'controls' as const, label: 'Controles', icon: Gamepad2 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  tab === id
                    ? 'bg-[#1F4A80] border border-[#7DC4FF]/80 text-white'
                    : 'text-[#A8C2E0] hover:bg-[#132642] border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 text-[#7DC4FF]" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          <div className="flex-1 overflow-y-auto asteria-scroll p-4 sm:p-5 space-y-3 text-xs">
            {tab === 'graphics' && (
              <>
                <div className="rounded-lg border border-[#4ADE80]/55 bg-[#10291B] p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-[#86EFAC] text-xs">
                      Optimización Android de recursos limitados
                    </div>
                    <div className="text-[10px] text-[#BBF7D0]">
                      30 FPS, 1x PSP, sin sombras, niebla corta y menor carga de polígonos.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => engine?.applyAndroidLowPreset()}
                    className="px-3 py-1.5 rounded-lg bg-[#22C55E] hover:bg-[#4ADE80] text-[#052E16] font-bold text-[11px] cursor-pointer shrink-0"
                  >
                    Activar Modo Ligero
                  </button>
                </div>

                <SectionTitle>Renderizado (Estilo PPSSPP APK)</SectionTitle>
                <Row label="Motor gráfico (Backend)">
                  <SelectBtn<PpssppBackend>
                    value={settings.backend}
                    options={[
                      { value: 'webgl2', label: 'WebGL 2 / Vulkan' },
                      { value: 'webgl1', label: 'WebGL 1 / OpenGL' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ backend: v })}
                  />
                </Row>
                <Row label="Modo de renderizado">
                  <SelectBtn<PpssppRenderMode>
                    value={settings.renderMode}
                    options={[
                      { value: 'buffered', label: 'Con buffer (Normal)' },
                      { value: 'skip_buffer', label: 'Omitir efectos buffer' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ renderMode: v })}
                  />
                </Row>
                <Row label="Salto de fotogramas (Frameskip)">
                  <div className="flex gap-1">
                    {([0, 1, 2, 3] as const).map((fs) => (
                      <ChipBtn
                        key={fs}
                        active={settings.frameskip === fs}
                        label={fs === 0 ? 'Off' : fs === 3 ? 'Auto' : `${fs}`}
                        onClick={() => engine?.updateSettings({ frameskip: fs })}
                      />
                    ))}
                  </div>
                </Row>
                <Row label="Resolución de renderizado">
                  <div className="flex gap-1">
                    {([1, 2, 3, 4] as const).map((r) => (
                      <ChipBtn
                        key={r}
                        active={settings.renderRes === r}
                        label={`${r}x PSP`}
                        onClick={() => engine?.updateSettings({ renderRes: r })}
                      />
                    ))}
                  </div>
                </Row>
                <Row label="Resolución de pantalla">
                  <SelectBtn<AsteriaSettings['displayRes']>
                    value={settings.displayRes}
                    options={[
                      { value: 'auto', label: 'Automática' },
                      { value: 'native', label: 'Nativa' },
                      { value: '720p', label: '720p HD' },
                      { value: '1080p', label: '1080p FHD' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ displayRes: v })}
                  />
                </Row>
                <Row label="Escala fina de resolución">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.6}
                      max={1.4}
                      step={0.1}
                      value={settings.res}
                      onChange={(e) => engine?.updateSettings({ res: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-9 text-right">{Math.round(settings.res * 100)}%</span>
                  </div>
                </Row>
                <Row label="Límite de FPS">
                  <div className="flex gap-1.5">
                    {([30, 60] as const).map((f) => (
                      <ChipBtn
                        key={f}
                        active={settings.fps === f}
                        label={`${f} FPS`}
                        onClick={() => engine?.updateSettings({ fps: f })}
                      />
                    ))}
                  </div>
                </Row>

                <SectionTitle>Texturas y Filtrado</SectionTitle>
                <Row label="Filtro de texturas">
                  <SelectBtn<PpssppTexFilter>
                    value={settings.texFilter}
                    options={[
                      { value: 'auto', label: 'Auto' },
                      { value: 'nearest', label: 'Vecino más cercano (N64)' },
                      { value: 'linear', label: 'Lineal' },
                      { value: 'linear_fmv', label: 'Lineal en FMV' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ texFilter: v, filter: v === 'nearest' ? 0 : 1 })}
                  />
                </Row>
                <Row label="Filtrado anisotrópico">
                  <div className="flex gap-1">
                    {([0, 2, 4, 8, 16] as const).map((a) => (
                      <ChipBtn
                        key={a}
                        active={settings.anisotropic === a}
                        label={a === 0 ? 'Off' : `${a}x`}
                        onClick={() => engine?.updateSettings({ anisotropic: a })}
                      />
                    ))}
                  </div>
                </Row>
                <Row label="Escalado de texturas">
                  <SelectBtn<PpssppTexScaling>
                    value={settings.texScaling}
                    options={[
                      { value: 'off', label: 'Desactivado' },
                      { value: 'xbrz', label: 'xBRZ' },
                      { value: 'hybrid', label: 'Híbrido' },
                      { value: 'bicubic', label: 'Bicúbico' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ texScaling: v })}
                  />
                </Row>
                <Row label="Nivel de escalado">
                  <div className="flex gap-1">
                    {([0, 2, 3] as const).map((lv) => (
                      <ChipBtn
                        key={lv}
                        active={settings.texScaleLevel === lv}
                        label={lv === 0 ? 'Off' : `${lv}x`}
                        onClick={() => engine?.updateSettings({ texScaleLevel: lv })}
                      />
                    ))}
                  </div>
                </Row>
                <Row label="Deposterización">
                  <ToggleBtn
                    active={settings.deposterize === 1}
                    onLabel="Activada"
                    offLabel="Apagada"
                    onToggle={() => engine?.updateSettings({ deposterize: settings.deposterize ? 0 : 1 })}
                  />
                </Row>

                <SectionTitle>Rendimiento, Shaders y Estilo N64 / OoT</SectionTitle>
                <Row label="Shader de posprocesado">
                  <SelectBtn<PpssppPostShader>
                    value={settings.postShader}
                    options={[
                      { value: 'off', label: 'Ninguno' },
                      { value: 'fxaa', label: 'FXAA Antialiasing' },
                      { value: 'crt', label: 'Líneas CRT retro' },
                      { value: 'bloom', label: 'Bloom suave' },
                      { value: 'contrast', label: 'Alto contraste' },
                      { value: 'vignette', label: 'Viñeta cinematográfica' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ postShader: v })}
                  />
                </Row>
                <Row label="Calidad de curvas / splines">
                  <SelectBtn<PpssppSplineQuality>
                    value={settings.splineQuality}
                    options={[
                      { value: 'low', label: 'Baja' },
                      { value: 'medium', label: 'Media' },
                      { value: 'high', label: 'Alta' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ splineQuality: v })}
                  />
                </Row>
                <Row label="Transformación por hardware">
                  <ToggleBtn
                    active={settings.hwTransform === 1}
                    onLabel="Activada"
                    offLabel="Apagada"
                    onToggle={() => engine?.updateSettings({ hwTransform: settings.hwTransform ? 0 : 1 })}
                  />
                </Row>
                <Row label="Caché de vértices">
                  <ToggleBtn
                    active={settings.vertexCache === 1}
                    onLabel="Activada"
                    offLabel="Apagada"
                    onToggle={() => engine?.updateSettings({ vertexCache: settings.vertexCache ? 0 : 1 })}
                  />
                </Row>
                <Row label="Desactivar efectos lentos (Rápido)">
                  <ToggleBtn
                    active={settings.disableSlowerFx === 1}
                    onLabel="Sí (Más FPS)"
                    offLabel="No"
                    onToggle={() => engine?.updateSettings({ disableSlowerFx: settings.disableSlowerFx ? 0 : 1 })}
                  />
                </Row>
                <Row label="Sombreado facetado N64 / OoT">
                  <ToggleBtn
                    active={settings.n64Shading === 1}
                    onLabel="N64 / OoT"
                    offLabel="Suave"
                    onToggle={() => engine?.updateSettings({ n64Shading: settings.n64Shading ? 0 : 1 })}
                  />
                </Row>
                <Row label="Sombras dinámicas">
                  <ToggleBtn
                    active={settings.shadows === 1}
                    onLabel="Activadas"
                    offLabel="Apagadas"
                    onToggle={() => engine?.updateSettings({ shadows: settings.shadows ? 0 : 1 })}
                  />
                </Row>
                <Row label="Contornos estilizados">
                  <ToggleBtn
                    active={settings.line === 1}
                    onLabel="Activados"
                    offLabel="Apagados"
                    onToggle={() => engine?.updateSettings({ line: settings.line ? 0 : 1 })}
                  />
                </Row>
                <Row label="Distancia de niebla OoT">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={44}
                      max={110}
                      step={2}
                      value={settings.view}
                      onChange={(e) => engine?.updateSettings({ view: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-9 text-right">{settings.view}m</span>
                  </div>
                </Row>
                <Row label="Contador de FPS / Velocidad">
                  <SelectBtn<PpssppSpeedCounter>
                    value={settings.speedCounter}
                    options={[
                      { value: 'off', label: 'Oculto' },
                      { value: 'fps', label: 'Solo FPS' },
                      { value: 'speed', label: 'Solo % Vel.' },
                      { value: 'both', label: 'FPS + Vel.' },
                    ]}
                    onChange={(v) => engine?.updateSettings({ speedCounter: v, showFps: v === 'off' ? 0 : 1 })}
                  />
                </Row>

                <div className="pt-2.5 border-t border-[#4B74A6]/30">
                  <p className="text-[#9CC0E8] mb-2">Probar animaciones (WC3 / DotA 1 / MLBB / WoW):</p>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ['attack', 'Ataque'],
                      ['whirl', 'Torbellino'],
                      ['slam', 'Sísmico'],
                      ['leap', 'Salto'],
                      ['cast_nova', 'Nova'],
                      ['heal_aura', 'Curación'],
                      ['victory', 'Victoria'],
                      ['hit', 'Daño'],
                    ].map(([anim, label]) => (
                      <button
                        key={anim}
                        type="button"
                        onClick={() => engine?.testAction(anim)}
                        className="px-2.5 py-1 rounded bg-[#142B4A] hover:bg-[#1E3F6B] border border-[#4B74A6]/50 text-[#EAF2FF] cursor-pointer"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === 'ui' && (
              <>
                <SectionTitle>Editor de ubicación</SectionTitle>
                <div className="rounded-lg border border-[#E8B84E]/45 bg-[#211B10] p-3 space-y-2">
                  <p className="text-[11px] text-[#F4E4C0]">
                    Arrastra cada control directamente sobre el juego. Las posiciones se guardan en este dispositivo y puedes restaurarlas cuando quieras.
                  </p>
                  <button
                    type="button"
                    onClick={onEnableHudEditor}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8B84E] px-3 py-1.5 text-[11px] font-bold text-[#14100A] cursor-pointer"
                  >
                    <Move className="h-3.5 w-3.5" />
                    Editar interfaz en pantalla
                  </button>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {[
                      ['Panel del jugador', 'Muestra nombre, nivel, vida, maná y experiencia.'],
                      ['Minimapa y accesos rápidos', 'Incluye mapa, silencio y acceso al lobby.'],
                      ['Joystick', 'Control táctil para mover al personaje.'],
                      ['Pociones e insumos', 'Acceso rápido a consumibles de vida, maná y fuerza.'],
                      ['Habilidades 1–6', 'Cada icono puede moverse por separado; muestra coste, alcance y descripción al jugar.'],
                      ['Habilidad racial', 'Activa la habilidad especial de la raza elegida.'],
                      ['Ataque', 'Ejecuta el ataque básico y muestra el estado de combate.'],
                      ['Barra principal', 'Accesos a héroe, talentos, misiones, mapa, mundo y ajustes.'],
                      ['Accesos móviles', 'Atajos a héroe, talentos, equipo, mapa, mundo y ajustes.'],
                    ].map(([label, description]) => (
                      <div key={label} className="rounded border border-[#4B74A6]/30 bg-[#091322]/70 px-2 py-1.5">
                        <div className="font-semibold text-[#D4E6FA]">{label}</div>
                        <div className="text-[10px] leading-relaxed text-[#9CC0E8]">{description}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <SectionTitle>Distribución personalizable del HUD</SectionTitle>
                <Row label="Lado de las pociones / insumos">
                  <div className="flex gap-1.5">
                    <ChipBtn
                      active={settings.potionsSide === 'right'}
                      label="Derecha (Default)"
                      onClick={() => engine?.updateSettings({ potionsSide: 'right' })}
                    />
                    <ChipBtn
                      active={settings.potionsSide === 'left'}
                      label="Izquierda"
                      onClick={() => engine?.updateSettings({ potionsSide: 'left' })}
                    />
                  </div>
                </Row>
                <Row label="Lado del joystick de movimiento">
                  <div className="flex gap-1.5">
                    <ChipBtn
                      active={settings.joystickSide === 'left'}
                      label="Izquierda"
                      onClick={() => engine?.updateSettings({ joystickSide: 'left' })}
                    />
                    <ChipBtn
                      active={settings.joystickSide === 'right'}
                      label="Derecha"
                      onClick={() => engine?.updateSettings({ joystickSide: 'right' })}
                    />
                  </div>
                </Row>
                <Row label="Lado del minimapa">
                  <div className="flex gap-1.5">
                    <ChipBtn
                      active={settings.minimapSide === 'right'}
                      label="Derecha"
                      onClick={() => engine?.updateSettings({ minimapSide: 'right' })}
                    />
                    <ChipBtn
                      active={settings.minimapSide === 'left'}
                      label="Izquierda"
                      onClick={() => engine?.updateSettings({ minimapSide: 'left' })}
                    />
                  </div>
                </Row>
                <Row label="Barra inferior compacta">
                  <ToggleBtn
                    active={settings.compactDock === 1}
                    onLabel="Compacta"
                    offLabel="Completa"
                    onToggle={() => engine?.updateSettings({ compactDock: settings.compactDock ? 0 : 1 })}
                  />
                </Row>
                <Row label="Habilidades visibles">
                  <div className="flex gap-1.5">
                    {([4, 6] as const).map((cnt) => (
                      <ChipBtn
                        key={cnt}
                        active={settings.skillsCount === cnt}
                        label={`${cnt} habilidades`}
                        onClick={() => engine?.updateSettings({ skillsCount: cnt })}
                      />
                    ))}
                  </div>
                </Row>

                <SectionTitle>Aspecto visual del HUD</SectionTitle>
                <Row label="Escala del HUD">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.8}
                      max={1.2}
                      step={0.05}
                      value={settings.hudScale}
                      onChange={(e) => engine?.updateSettings({ hudScale: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-10 text-right">{Math.round(settings.hudScale * 100)}%</span>
                  </div>
                </Row>
                <Row label="Opacidad de paneles">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.65}
                      max={1}
                      step={0.05}
                      value={settings.hudOpacity}
                      onChange={(e) => engine?.updateSettings({ hudOpacity: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-10 text-right">{Math.round(settings.hudOpacity * 100)}%</span>
                  </div>
                </Row>
                <Row label="Números de daño flotantes">
                  <ToggleBtn
                    active={settings.showDamageNums === 1}
                    onLabel="Mostrar"
                    offLabel="Ocultar"
                    onToggle={() => engine?.updateSettings({ showDamageNums: settings.showDamageNums ? 0 : 1 })}
                  />
                </Row>
                <Row label="Letreros sobre NPCs / bares">
                  <ToggleBtn
                    active={settings.showNameplates === 1}
                    onLabel="Mostrar"
                    offLabel="Ocultar"
                    onToggle={() => engine?.updateSettings({ showNameplates: settings.showNameplates ? 0 : 1 })}
                  />
                </Row>
                <Row label="Barra de experiencia">
                  <ToggleBtn
                    active={settings.showXpBar === 1}
                    onLabel="Visible"
                    offLabel="Oculta"
                    onToggle={() => engine?.updateSettings({ showXpBar: settings.showXpBar ? 0 : 1 })}
                  />
                </Row>
              </>
            )}

            {tab === 'controls' && (
              <>
                <SectionTitle>Controles y Combate</SectionTitle>
                <Row label="Zoom isométrico (fijo)">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={2.0}
                      max={6.2}
                      step={0.2}
                      value={settings.zoom}
                      onChange={(e) => engine?.updateSettings({ zoom: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-9 text-right">{settings.zoom.toFixed(1)}</span>
                  </div>
                </Row>
                <Row label="Tamaño del joystick">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.8}
                      max={1.25}
                      step={0.05}
                      value={settings.joystickSize}
                      onChange={(e) => engine?.updateSettings({ joystickSize: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-10 text-right">{Math.round(settings.joystickSize * 100)}%</span>
                  </div>
                </Row>
                <Row label="Sensibilidad de movimiento">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0.7}
                      max={1.4}
                      step={0.05}
                      value={settings.moveSensitivity}
                      onChange={(e) => engine?.updateSettings({ moveSensitivity: Number(e.target.value) })}
                      className="w-28 accent-[#5CAEFF]"
                    />
                    <span className="font-mono text-[#7DC4FF] w-10 text-right">{Math.round(settings.moveSensitivity * 100)}%</span>
                  </div>
                </Row>
                <Row label="Auto-ataque a mobs cercanos">
                  <ToggleBtn
                    active={settings.autoAttack === 1}
                    onLabel="Activado"
                    offLabel="Manual"
                    onToggle={() => engine?.updateSettings({ autoAttack: settings.autoAttack ? 0 : 1 })}
                  />
                </Row>
                <Row label="Recoger bolsitas de dinero auto.">
                  <ToggleBtn
                    active={settings.autoLootBags === 1}
                    onLabel="Automático"
                    offLabel="Tecla [E]"
                    onToggle={() => engine?.updateSettings({ autoLootBags: settings.autoLootBags ? 0 : 1 })}
                  />
                </Row>
                <Row label="Invertir eje vertical (joystick)">
                  <ToggleBtn
                    active={settings.invertMoveY === 1}
                    onLabel="Invertido"
                    offLabel="Normal"
                    onToggle={() => engine?.updateSettings({ invertMoveY: settings.invertMoveY ? 0 : 1 })}
                  />
                </Row>
              </>
            )}
          </div>
        </div>

        {/* Footer with explicit Save + Reset buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-5 sm:py-3 bg-[#091322] border-t border-[#4B74A6]/45 text-xs shrink-0">
          <button
            type="button"
            onClick={() => engine?.resetSettings()}
            className="px-3 py-1.5 rounded-lg bg-[#12243F] hover:bg-[#1A355C] border border-[#4B74A6]/45 text-[#BFD9F5] flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Restaurar
          </button>

          <div className="flex items-center gap-3">
            {savedToast && <span className="text-[#4ADE80] font-semibold">¡Configuración guardada!</span>}
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-1.5 rounded-lg bg-[#E8B84E] hover:bg-[#F5CC6C] text-[#14100A] font-bold flex items-center gap-1.5 cursor-pointer shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
            >
              <Save className="w-4 h-4" /> Guardar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] uppercase tracking-wider text-[#7DC4FF] font-semibold pt-1.5 first:pt-0">
      {children}
    </h3>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-[#FFFFFF]/6">
      <span className="text-[#D4E6FA]">{label}</span>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function ChipBtn({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer whitespace-nowrap ${
        active
          ? 'bg-[#265A99] border-[#7DC4FF] text-white font-semibold'
          : 'bg-[#091322] border-[#4B74A6]/40 text-[#A8C2E0] hover:bg-[#132642]'
      }`}
    >
      {label}
    </button>
  );
}

function SelectBtn<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="bg-[#091322] border border-[#4B74A6]/55 text-[#EAF2FF] rounded px-2.5 py-1 text-[11px] cursor-pointer max-w-[195px]"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

function ToggleBtn({
  active,
  onLabel,
  offLabel,
  onToggle,
}: {
  active: boolean;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className={`px-3 py-1 rounded border text-[11px] font-semibold cursor-pointer min-w-[92px] ${
        active
          ? 'bg-[#265A99] border-[#7DC4FF] text-white'
          : 'bg-[#091322] border-[#4B74A6]/40 text-[#9FB8D6]'
      }`}
    >
      {active ? onLabel : offLabel}
    </button>
  );
}

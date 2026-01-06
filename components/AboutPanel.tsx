import React, { useState } from 'react';

const AboutPanel: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'app' | 'about' | 'controls'>('app');

  if (!isOpen) {
    return (
      <button 
        onClick={() => setIsOpen(true)}
        className="absolute bottom-4 right-4 z-20 bg-teal-600 hover:bg-teal-500 text-black font-bold py-2 px-4 rounded shadow-lg transition-colors border border-teal-400 font-mono text-sm"
      >
        ABOUT / INFO
      </button>
    );
  }

  return (
    <div className="absolute bottom-4 right-4 z-20 w-[420px] max-h-[85vh] bg-black/95 backdrop-blur-md border border-teal-500/30 rounded flex flex-col font-mono text-sm shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex justify-between items-center p-3 border-b border-teal-500/20 bg-teal-900/20">
        <span className="text-teal-400 font-bold tracking-wider">LIFESWARM</span>
        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white text-lg">✕</button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-teal-500/20">
        <button 
          onClick={() => setActiveTab('app')}
          className={`flex-1 py-2 px-3 text-xs font-bold transition-colors ${activeTab === 'app' ? 'bg-teal-900/40 text-teal-300 border-b-2 border-teal-400' : 'text-gray-500 hover:text-gray-300'}`}
        >
          ¿QUÉ ES ESTO?
        </button>
        <button 
          onClick={() => setActiveTab('controls')}
          className={`flex-1 py-2 px-3 text-xs font-bold transition-colors ${activeTab === 'controls' ? 'bg-teal-900/40 text-teal-300 border-b-2 border-teal-400' : 'text-gray-500 hover:text-gray-300'}`}
        >
          CONTROLES
        </button>
        <button 
          onClick={() => setActiveTab('about')}
          className={`flex-1 py-2 px-3 text-xs font-bold transition-colors ${activeTab === 'about' ? 'bg-teal-900/40 text-teal-300 border-b-2 border-teal-400' : 'text-gray-500 hover:text-gray-300'}`}
        >
          ARTEFACTO
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-gray-300 leading-relaxed">
        
        {activeTab === 'app' && (
          <>
            <div>
              <h2 className="text-teal-400 font-bold text-base mb-2">LIFESWARM</h2>
              <p className="text-gray-400 text-xs mb-3">Simulación de Comportamiento Colectivo</p>
              <p>
                LifeSwarm es una herramienta experimental de visualización basada en el algoritmo de <span className="text-teal-300">Boids</span>, desarrollado por Craig Reynolds en 1986 para simular el comportamiento colectivo de bandadas de aves.
              </p>
            </div>

            <div>
              <h3 className="text-teal-300 font-bold mb-2">El Principio</h3>
              <p>
                Miles de partículas ("boids") siguen tres reglas simples que generan comportamientos emergentes complejos:
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                <li><span className="text-cyan-400">→ Separación:</span> Evitar colisionar con vecinos cercanos</li>
                <li><span className="text-cyan-400">→ Alineación:</span> Moverse en la misma dirección que el grupo</li>
                <li><span className="text-cyan-400">→ Cohesión:</span> Permanecer cerca del centro del grupo</li>
              </ul>
            </div>

            <div>
              <h3 className="text-teal-300 font-bold mb-2">Islas de Color</h3>
              <p>
                En LifeSwarm, cada color representa un <span className="text-teal-300">grupo diferente</span>. Los boids del mismo color se atraen entre sí (cohesión), mientras que los de colores diferentes se repelen. Esto crea "islas" orgánicas que fluyen y se transforman constantemente.
              </p>
            </div>

            <div>
              <h3 className="text-teal-300 font-bold mb-2">Audio Generativo</h3>
              <p>
                La música responde en tiempo real al comportamiento colectivo: la densidad de los grupos afecta el ritmo, la alineación dispara melodías, y la interacción con el cursor modula filtros y efectos.
              </p>
            </div>

            <div>
              <h3 className="text-teal-300 font-bold mb-2">Interacción con Cámara</h3>
              <p>
                Activa la cámara para controlar la simulación con tus manos:
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                <li><span className="text-pink-400">✋ Mano abierta:</span> Repele las partículas</li>
                <li><span className="text-green-400">🤏 Gesto de pinza:</span> Atrae las partículas + sonido theremin</li>
              </ul>
            </div>

            <div className="bg-teal-900/20 p-3 rounded border border-teal-500/20">
              <p className="text-xs text-gray-400">
                Presiona <span className="text-teal-300 font-bold">R</span> en cualquier momento para redistribuir las partículas y observar nuevos patrones emergentes.
              </p>
            </div>
          </>
        )}

        {activeTab === 'controls' && (
          <>
            <div>
              <h2 className="text-teal-400 font-bold text-base mb-3">GUÍA DE CONTROLES</h2>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">🎨 ESTÉTICA</h3>
              <ul className="space-y-2 text-sm">
                <li><span className="text-teal-300">Theme:</span> Paleta de colores (Ocean, Sunset, Forest, Cyber...)</li>
                <li><span className="text-teal-300">Shape:</span> Forma de las partículas (Ring, Circle, Bird, Fish...)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">🔊 AUDIO</h3>
              <ul className="space-y-2 text-sm">
                <li><span className="text-teal-300">Instrument:</span> Timbre del sintetizador (Lead, Acid, FM, Granular...)</li>
                <li><span className="text-teal-300">Rhythm:</span> Estilo rítmico (Chicha, Generative, Techno, Ambient...)</li>
              </ul>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">👆 INTERACCIÓN</h3>
              <ul className="space-y-2 text-sm">
                <li><span className="text-teal-300">Cursor Color:</span> Tema visual del cursor</li>
                <li><span className="text-teal-300">Cursor Shape:</span> Forma del cursor</li>
                <li><span className="text-teal-300">Cursor Size:</span> Tamaño visual del cursor</li>
                <li><span className="text-teal-300">Effect Radius:</span> Radio de influencia sobre las partículas</li>
                <li><span className="text-teal-300">Reaction Opacity:</span> Brillo de partículas al ser afectadas</li>
              </ul>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">🐦 REGLAS DE FLOCKING</h3>
              <ul className="space-y-2 text-sm">
                <li><span className="text-teal-300">Wall Mode:</span> Wrap (atravesar bordes) o Bounce (rebotar)</li>
                <li><span className="text-teal-300">Show Trails:</span> Mostrar estelas de movimiento</li>
              </ul>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">⚙️ PARÁMETROS AVANZADOS</h3>
              <p className="text-xs text-gray-400 mb-2">(Panel de configuración desplegable)</p>
              <ul className="space-y-2 text-sm">
                <li><span className="text-teal-300">Population:</span> Número de partículas (más = más denso)</li>
                <li><span className="text-teal-300">Size:</span> Tamaño de cada partícula</li>
                <li><span className="text-teal-300">Opacity:</span> Transparencia de las partículas</li>
                <li><span className="text-teal-300">Friction:</span> Resistencia al movimiento (alto = más suave)</li>
                <li><span className="text-teal-300">Force:</span> Intensidad de las fuerzas de flocking</li>
                <li><span className="text-teal-300">Separation:</span> Fuerza de repulsión entre grupos</li>
                <li><span className="text-teal-300">Alignment:</span> Tendencia a alinearse con el grupo</li>
                <li><span className="text-teal-300">Cohesion:</span> Fuerza de atracción dentro del grupo (alto = islas compactas)</li>
                <li><span className="text-teal-300">Visual Range:</span> Distancia de percepción entre partículas</li>
                <li><span className="text-teal-300">Turbulence:</span> Movimiento orgánico aleatorio</li>
              </ul>
            </div>

            <div className="bg-teal-900/20 p-3 rounded border border-teal-500/20">
              <p className="text-xs text-gray-400">
                <span className="text-teal-300 font-bold">Tip:</span> Para islas más definidas como organismos, aumenta Cohesion y reduce Turbulence.
              </p>
            </div>
          </>
        )}

        {activeTab === 'about' && (
          <>
            <div>
              <h2 className="text-teal-400 font-bold text-base mb-2">ARTEFACTO FILMS</h2>
              <p className="text-gray-400 text-xs mb-3">Laboratorio de Investigación y Producción Audiovisual</p>
            </div>

            <div>
              <p>
                <span className="text-teal-300">Artefacto Films</span> es un laboratorio de investigación y producción audiovisual con sede en Barcelona que opera en la intersección entre cine, tecnología, inteligencia artificial y pensamiento crítico.
              </p>
            </div>

            <div>
              <p>
                No funciona como una productora convencional ni como un centro puramente académico: su especificidad está en <span className="text-teal-300">producir conocimiento a través de imágenes, datos y procesos tecnológicos</span>, y convertir ese conocimiento en obras cinematográficas, dispositivos interactivos y metodologías aplicables a la industria cultural.
              </p>
            </div>

            <div>
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">TRES EJES OPERATIVOS</h3>
              <ul className="space-y-3 text-sm">
                <li>
                  <span className="text-teal-300 font-bold">1. Producción y creación</span>
                  <p className="text-gray-400 mt-1">Desarrollo de películas, instalaciones e interfaces narrativas que investigan la relación entre imagen, poder, memoria, datos y automatización.</p>
                </li>
                <li>
                  <span className="text-teal-300 font-bold">2. Investigación y desarrollo (I+D)</span>
                  <p className="text-gray-400 mt-1">Diseño de herramientas propias para análisis audiovisual, IA aplicada al cine, y sistemas de visualización crítica. La tecnología como instrumento epistemológico.</p>
                </li>
                <li>
                  <span className="text-teal-300 font-bold">3. Formación y consultoría</span>
                  <p className="text-gray-400 mt-1">Talleres, laboratorios y asesorías para instituciones culturales, televisiones públicas y festivales, centrados en uso responsable y estratégico de la IA en contextos audiovisuales.</p>
                </li>
              </ul>
            </div>

            <div className="border-t border-teal-500/20 pt-4">
              <h3 className="text-cyan-400 font-bold mb-2 text-sm">JORGE CABALLERO</h3>
              <p>
                Cineasta, investigador y productor, de origen colombiano y afincado en Barcelona. Su trayectoria se sitúa entre el cine documental, la experimentación formal y la investigación teórica.
              </p>
              <p className="mt-2 text-gray-400 text-xs">
                Cofundador y codirector de Artefacto. No trabaja la IA como fetiche tecnológico ni como herramienta de eficiencia, sino como objeto de crítica y campo de experimentación narrativa.
              </p>
            </div>

            <div className="bg-teal-900/30 p-4 rounded border border-teal-500/30 space-y-3">
              <p className="text-center text-xs text-gray-400">
                La tecnología debe ser pensada, no simplemente adoptada.
              </p>
              <div className="flex flex-col items-center space-y-2">
                <a 
                  href="https://artefactofilms.com/" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-teal-400 hover:text-teal-300 font-bold transition-colors"
                >
                  artefactofilms.com →
                </a>
                <a 
                  href="mailto:hola@artefactofilms.com"
                  className="text-cyan-400 hover:text-cyan-300 text-sm transition-colors"
                >
                  hola@artefactofilms.com
                </a>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-teal-500/20 bg-black/50 text-center">
        <p className="text-xs text-gray-500">
          LifeSwarm v1.0 — <a href="https://artefactofilms.com/" target="_blank" rel="noopener noreferrer" className="text-teal-500 hover:text-teal-400">Artefacto Films</a> — Barcelona
        </p>
      </div>
    </div>
  );
};

export default AboutPanel;
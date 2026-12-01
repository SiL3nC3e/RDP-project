import { useRef, useState } from 'react';
import { GraphicEditor } from './components/GraphicEditor';
import { MatrixEditor } from './components/MatrixEditor';
import { ReachabilityView } from './components/ReachabilityView';
import { ReductionPanel } from './components/ReductionPanel';
import { exampleNet } from './net/example';
import { emptyNet, type Net } from './net/types';
import { validateNet } from './net/validate';
import './App.css';

type Mode = 'graphic' | 'matrix' | 'reach';

export default function App() {
  const [net, setNet] = useState<Net>(exampleNet);
  const [mode, setMode] = useState<Mode>('graphic');
  const [propsCollapsed, setPropsCollapsed] = useState(false);
  const [matrixCollapsed, setMatrixCollapsed] = useState(false);
  const [reduceLog, setReduceLog] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const errs = validateNet(net);

  const save = () => {
    const blob = new Blob([JSON.stringify(net, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'petri-net.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const load = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result)) as Net;
        if (!data.places || !data.transitions || !data.pre || !data.post) throw new Error('bad');
        setNet(data);
      } catch {
        alert('JSON invalide');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>Reseau de Petri</h1>
        <div className="bar">
          <button
            type="button"
            onClick={() => {
              setNet(emptyNet());
              setReduceLog([]);
            }}
          >
            Nouveau
          </button>
          <button
            type="button"
            onClick={() => {
              setNet(exampleNet());
              setReduceLog([]);
            }}
          >
            Exemple
          </button>
          <button type="button" onClick={save}>
            Sauver JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()}>
            Charger JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) load(f);
              e.target.value = '';
            }}
          />
          <span className="sep" />
          <button
            type="button"
            className={mode === 'graphic' ? 'active' : ''}
            onClick={() => setMode('graphic')}
          >
            Graphique
          </button>
          <button
            type="button"
            className={mode === 'matrix' ? 'active' : ''}
            onClick={() => setMode('matrix')}
          >
            Matrices
          </button>
          <button
            type="button"
            className={mode === 'reach' ? 'active' : ''}
            onClick={() => setMode('reach')}
          >
            Atteignabilite
          </button>
          {mode === 'matrix' && (
            <button type="button" onClick={() => setMatrixCollapsed((c) => !c)}>
              {matrixCollapsed ? 'Afficher matrices' : 'Masquer matrices'}
            </button>
          )}
        </div>
      </header>

      {errs.length > 0 && (
        <ul className="errors">
          {errs.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <ReductionPanel
        net={net}
        onChange={setNet}
        log={reduceLog}
        onLog={(line) => setReduceLog((L) => [...L, line])}
      />

      <main className="app-main">
        {mode === 'graphic' ? (
          <GraphicEditor
            net={net}
            onChange={setNet}
            propsCollapsed={propsCollapsed}
            onToggleProps={() => setPropsCollapsed((c) => !c)}
          />
        ) : mode === 'reach' ? (
          <ReachabilityView net={net} />
        ) : matrixCollapsed ? (
          <div className="matrix-collapsed">
            <button type="button" onClick={() => setMatrixCollapsed(false)}>
              Afficher matrices
            </button>
          </div>
        ) : (
          <MatrixEditor net={net} onChange={setNet} />
        )}
      </main>
    </div>
  );
}

import { useCallback, useRef, useState } from 'react';
import { GraphicEditor } from './components/GraphicEditor';
import { MatrixEditor } from './components/MatrixEditor';
import { ReachabilityView } from './components/ReachabilityView';
import { ReductionPanel, type PreviewActions } from './components/ReductionPanel';
import { EXAMPLES } from './net/examples';
import { emptyNet, type Net } from './net/types';
import { validateNet } from './net/validate';
import './App.css';

type Mode = 'graphic' | 'matrix' | 'reach';

export default function App() {
  const [net, setNet] = useState<Net>(() => EXAMPLES[0]!.build());
  const [exampleId, setExampleId] = useState(EXAMPLES[0]!.id);
  const [previewNet, setPreviewNet] = useState<Net | null>(null);
  const [mode, setMode] = useState<Mode>('graphic');
  const [propsCollapsed, setPropsCollapsed] = useState(false);
  const [matrixCollapsed, setMatrixCollapsed] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewActions = useRef<PreviewActions | null>(null);

  const viewNet = previewNet ?? net;
  const previewing = previewNet !== null;
  const errs = validateNet(viewNet);

  const onPreviewChange = useCallback((draft: Net | null) => {
    setPreviewNet(draft);
  }, []);

  const bindActions = useCallback((a: PreviewActions) => {
    previewActions.current = a;
  }, []);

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
          <button type="button" onClick={() => setNet(emptyNet())} disabled={previewing}>
            Nouveau
          </button>
          <label className="examples-label">
            Exemples
            <select
              value={exampleId}
              disabled={previewing}
              onChange={(e) => {
                const id = e.target.value;
                const item = EXAMPLES.find((x) => x.id === id);
                if (!item) return;
                setExampleId(id);
                setNet(item.build());
              }}
            >
              {EXAMPLES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={save} disabled={previewing}>
            Sauver JSON
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={previewing}>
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
        onApply={setNet}
        onPreviewChange={onPreviewChange}
        bindActions={bindActions}
      />

      {previewing && (
        <div className="preview-banner">
          <span className="preview-banner-label">Apercu reduit</span>
          <span className="preview-banner-hint">Lecture seule — Appliquer pour editer</span>
          <button type="button" onClick={() => previewActions.current?.cancel()}>
            Annuler
          </button>
          <button type="button" className="preview-apply" onClick={() => previewActions.current?.apply()}>
            Appliquer
          </button>
        </div>
      )}

      <main className="app-main">
        {mode === 'graphic' ? (
          <GraphicEditor
            net={viewNet}
            onChange={setNet}
            readOnly={previewing}
            propsCollapsed={propsCollapsed}
            onToggleProps={() => setPropsCollapsed((c) => !c)}
          />
        ) : mode === 'reach' ? (
          <ReachabilityView net={viewNet} />
        ) : matrixCollapsed ? (
          <div className="matrix-collapsed">
            <button type="button" onClick={() => setMatrixCollapsed(false)}>
              Afficher matrices
            </button>
          </div>
        ) : (
          <MatrixEditor net={viewNet} onChange={setNet} readOnly={previewing} />
        )}
      </main>
    </div>
  );
}

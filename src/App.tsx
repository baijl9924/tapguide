import { useEffect, useState } from 'react';
import { CreatorStudioView } from './components/CreatorStudioView';
import { ElderPracticeView } from './components/ElderPracticeView';
import { HomeView } from './components/HomeView';
import { PrintableA4View } from './components/PrintableA4View';
import { ShareExportModal } from './components/ShareExportModal';
import type { Tutorial } from './core/types';
import { findBuiltinTemplate } from './data/templates';
import {
  deleteSavedTutorial,
  getSavedTutorial,
  listSavedTutorials,
  saveTutorial,
} from './services/storage';

type AppRoute =
  | { view: 'home' }
  | { view: 'practice'; tutorial: Tutorial; startInDemo?: boolean; returnTo: 'home' | 'create' }
  | { view: 'create'; editing: Tutorial | null }
  | { view: 'print'; tutorial: Tutorial; returnTo: 'home' | 'create' | 'practice' };

export function App() {
  const [route, setRoute] = useState<AppRoute>({ view: 'home' });
  const [savedTutorials, setSavedTutorials] = useState<Tutorial[]>([]);
  const [shareTutorial, setShareTutorial] = useState<Tutorial | null>(null);

  // Scroll cleanly to top on every view transition
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route.view]);

  // Load saved local tutorials + handle ?play=<id> direct share deep-link
  useEffect(() => {
    void listSavedTutorials().then(setSavedTutorials);

    const params = new URLSearchParams(window.location.search);
    const playId = params.get('play');
    if (playId) {
      const tpl = findBuiltinTemplate(playId);
      if (tpl) {
        setRoute({ view: 'practice', tutorial: tpl, returnTo: 'home' });
      } else {
        void getSavedTutorial(playId).then((saved) => {
          if (saved) {
            setRoute({ view: 'practice', tutorial: saved, returnTo: 'home' });
          }
        });
      }
    }
  }, []);

  const refreshSaved = async () => {
    const list = await listSavedTutorials();
    setSavedTutorials(list);
  };

  const handleSaveTutorial = async (tutorial: Tutorial): Promise<Tutorial> => {
    const saved = await saveTutorial(tutorial);
    await refreshSaved();
    return saved;
  };

  const handleDeleteSaved = async (id: string) => {
    await deleteSavedTutorial(id);
    await refreshSaved();
  };

  const handleImportTutorial = async (tutorial: Tutorial) => {
    await saveTutorial({
      ...tutorial,
      id: `tut-${Date.now().toString(36)}`,
      isTemplate: false,
    });
    await refreshSaved();
  };

  const goHome = () => {
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setRoute({ view: 'home' });
  };

  return (
    <>
      {route.view === 'home' && (
        <HomeView
          savedTutorials={savedTutorials}
          onStartPractice={(tutorial, demo) =>
            setRoute({
              view: 'practice',
              tutorial,
              startInDemo: demo,
              returnTo: 'home',
            })
          }
          onStartCreate={(fromTutorial) =>
            setRoute({ view: 'create', editing: fromTutorial ?? null })
          }
          onOpenPrint={(tutorial) =>
            setRoute({ view: 'print', tutorial, returnTo: 'home' })
          }
          onOpenShare={(tutorial) => setShareTutorial(tutorial)}
          onDeleteSaved={(id) => void handleDeleteSaved(id)}
          onImportTutorial={handleImportTutorial}
        />
      )}

      {route.view === 'practice' && (
        <ElderPracticeView
          key={`${route.tutorial.id}-${route.startInDemo ? 'demo' : 'play'}`}
          tutorial={route.tutorial}
          startInDemo={route.startInDemo}
          onExit={() => {
            if (route.returnTo === 'create') {
              setRoute({ view: 'create', editing: route.tutorial });
            } else {
              goHome();
            }
          }}
          onOpenPrint={() =>
            setRoute({
              view: 'print',
              tutorial: route.tutorial,
              returnTo: 'practice',
            })
          }
        />
      )}

      {route.view === 'create' && (
        <CreatorStudioView
          key={route.editing?.id ?? 'new-draft'}
          initialTutorial={route.editing}
          onBack={goHome}
          onSave={handleSaveTutorial}
          onPreviewElder={(tut) =>
            setRoute({ view: 'practice', tutorial: tut, returnTo: 'create' })
          }
          onOpenPrint={(tut) =>
            setRoute({ view: 'print', tutorial: tut, returnTo: 'create' })
          }
          onOpenShare={(tut) => setShareTutorial(tut)}
        />
      )}

      {route.view === 'print' && (
        <PrintableA4View
          tutorial={route.tutorial}
          onBack={() => {
            if (route.returnTo === 'create') {
              setRoute({ view: 'create', editing: route.tutorial });
            } else if (route.returnTo === 'practice') {
              setRoute({
                view: 'practice',
                tutorial: route.tutorial,
                returnTo: 'home',
              });
            } else {
              goHome();
            }
          }}
        />
      )}

      {shareTutorial && (
        <ShareExportModal
          tutorial={shareTutorial}
          onClose={() => setShareTutorial(null)}
          onStartPractice={() =>
            setRoute({
              view: 'practice',
              tutorial: shareTutorial,
              returnTo: route.view === 'create' ? 'create' : 'home',
            })
          }
          onOpenPrint={() =>
            setRoute({
              view: 'print',
              tutorial: shareTutorial,
              returnTo: route.view === 'create' ? 'create' : 'home',
            })
          }
        />
      )}
    </>
  );
}

export default App;

import { useCallback, useEffect, useState } from 'react';
import { Home, Lock, RefreshCw, ShieldAlert } from 'lucide-react';
import { CreatorStudioView } from './components/CreatorStudioView';
import { ElderPracticeView } from './components/ElderPracticeView';
import { HomeView } from './components/HomeView';
import { PrintableA4View } from './components/PrintableA4View';
import { ShareExportModal } from './components/ShareExportModal';
import { parseKeyFromHash } from './core/crypto';
import type { Tutorial } from './core/types';
import { findBuiltinTemplate } from './data/templates';
import {
  fetchAndDecryptCloudTutorial,
  listLocalCloudRecords,
  type CloudShareRecord,
} from './services/cloudShare';
import {
  deleteSavedTutorial,
  getSavedTutorial,
  listSavedTutorials,
  saveTutorial,
} from './services/storage';

type AppRoute =
  | { view: 'home' }
  | { view: 'cloud_loading'; shortId: string }
  | { view: 'cloud_error'; shortId: string; title: string; message: string; canRetry: boolean }
  | { view: 'practice'; tutorial: Tutorial; startInDemo?: boolean; returnTo: 'home' | 'create' }
  | { view: 'create'; editing: Tutorial | null }
  | { view: 'print'; tutorial: Tutorial; returnTo: 'home' | 'create' | 'practice' };

export function App() {
  const [route, setRoute] = useState<AppRoute>({ view: 'home' });
  const [savedTutorials, setSavedTutorials] = useState<Tutorial[]>([]);
  const [cloudRecords, setCloudRecords] = useState<Record<string, CloudShareRecord>>(() =>
    listLocalCloudRecords(),
  );
  const [shareTutorial, setShareTutorial] = useState<Tutorial | null>(null);

  // Scroll cleanly to top on every view transition
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [route.view]);

  const openCloudShare = useCallback(async (shortId: string, hashStr: string) => {
    setRoute({ view: 'cloud_loading', shortId });
    const key = parseKeyFromHash(hashStr);
    const res = await fetchAndDecryptCloudTutorial(shortId, key);
    if (res.ok) {
      setRoute({ view: 'practice', tutorial: res.tutorial, returnTo: 'home' });
    } else {
      const titleMap = {
        expired: '这份练习卡片已过期销毁',
        not_found: '这份练习卡片已失效',
        missing_key: '链接好像不太完整',
        bad_key: '无法解密这份练习卡片',
        network: '暂时连不上网络',
        invalid_data: '这份教程无法打开',
      } as const;
      setRoute({
        view: 'cloud_error',
        shortId,
        title: titleMap[res.reason],
        message: res.message,
        canRetry: res.reason === 'network',
      });
    }
  }, []);

  // Load saved local tutorials + handle ?play=<id> or ?s=<shortId>#k=<key> deep-links
  useEffect(() => {
    void listSavedTutorials().then(setSavedTutorials);
    setCloudRecords(listLocalCloudRecords());

    const params = new URLSearchParams(window.location.search);
    const shortId = params.get('s');
    if (shortId) {
      void openCloudShare(shortId, window.location.hash);
    } else {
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
    }

    const onHashChange = () => {
      const curParams = new URLSearchParams(window.location.search);
      const curShortId = curParams.get('s');
      if (curShortId) {
        void openCloudShare(curShortId, window.location.hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [openCloudShare]);

  const refreshSaved = async () => {
    const list = await listSavedTutorials();
    setSavedTutorials(list);
    setCloudRecords(listLocalCloudRecords());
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
    if (window.location.search || window.location.hash) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setRoute({ view: 'home' });
  };

  return (
    <>
      {route.view === 'cloud_loading' && (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-white px-6 text-center text-[#111827]">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#ECFDF5] text-[#07C160]">
            <Lock className="h-10 w-10 animate-pulse" />
          </div>
          <h1 className="mt-6 text-2xl font-black sm:text-3xl">
            正在打开孩子发来的练习卡片…
          </h1>
          <p className="mt-3 max-w-md text-base font-medium text-[#4B5563]">
            已启用 AES-256 端到端加密，正在本机安全解密画面和语音，马上就好。
          </p>
        </div>
      )}

      {route.view === 'cloud_error' && (
        <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F5F6F8] px-5 text-center text-[#111827]">
          <div className="w-full max-w-md rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-lg sm:p-9">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <ShieldAlert className="h-11 w-11" />
            </div>
            <h1 className="mt-5 text-2xl font-black text-[#111827] sm:text-3xl">
              {route.title}
            </h1>
            <p className="mt-3 text-lg font-medium leading-relaxed text-[#4B5563]">
              {route.message}
            </p>
            <div className="mt-7 space-y-3">
              {route.canRetry && (
                <button
                  type="button"
                  onClick={() => void openCloudShare(route.shortId, window.location.hash)}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] px-5 text-xl font-black text-white transition hover:bg-[#059669]"
                >
                  <RefreshCw className="h-5 w-5" />
                  重试一次
                </button>
              )}
              <button
                type="button"
                onClick={goHome}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111827] px-5 text-xl font-black text-white transition hover:bg-[#374151]"
              >
                <Home className="h-5 w-5" />
                去首页看 10 个常用教程
              </button>
            </div>
          </div>
        </div>
      )}

      {route.view === 'home' && (
        <HomeView
          savedTutorials={savedTutorials}
          cloudRecords={cloudRecords}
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
          onCloudRecordChange={() => setCloudRecords(listLocalCloudRecords())}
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

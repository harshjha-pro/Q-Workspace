import { useEffect, useState } from 'react';
import { InfoBox, Screen } from './components/Chrome';
import { TabBar } from './components/Chrome';
import { ToastHost } from './components/Toast';
import { ensureSeeded } from './data/seedLoader';
import { UpdateBar } from './pwa/UpdateBar';
import { useRoute } from './router';
import { ComingSoon, SettingsScreen, TodayScreen } from './screens/Placeholders';
import { TopicDetailScreen } from './screens/TopicDetail';
import { TopicsScreen } from './screens/Topics';

function Routes({ route }: { route: string[] }) {
  const [root, id, sub] = route;
  switch (root) {
    case 'topics':
      if (id && sub === 'flowchart')
        return <ComingSoon title="Flowchart Manager" milestone="M4" back={`topics/${id}`} items={['Take or pick a photo', 'Shrunk to 1600 px JPEG', 'Share to WhatsApp']} />;
      if (id && sub === 'voice')
        return <ComingSoon title="Voice Notes" milestone="M4" back={`topics/${id}`} items={['Record up to 10 minutes', 'Play at 1x, 1.25x, 1.5x', 'Share to WhatsApp']} />;
      if (id) return <TopicDetailScreen id={id} />;
      return <TopicsScreen />;
    case 'plan':
      return <ComingSoon title="Plan" milestone="M2" items={['Phase timeline', 'Weekly plan', 'Checkpoints and buffer days']} />;
    case 'tests':
      return <ComingSoon title="Tests" milestone="M3" items={['Log test with net marks', 'Score trend', 'Error log and retests']} />;
    case 'progress':
      return <ComingSoon title="Progress" milestone="M3" items={['Overall progress ring', 'Plan vs actual', 'Weak topics']} />;
    case 'settings':
      return <SettingsScreen />;
    default:
      return <TodayScreen />;
  }
}

const TAB_FOR: Record<string, string> = { settings: 'today' };

export function App() {
  const route = useRoute();
  const [ready, setReady] = useState<'loading' | 'ok' | string>('loading');

  useEffect(() => {
    ensureSeeded()
      .then(() => setReady('ok'))
      .catch((e: unknown) => setReady(e instanceof Error ? e.message : String(e)));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.join('/')]);

  const root = route[0] ?? 'today';
  return (
    <div className="mx-auto min-h-dvh max-w-[640px] bg-page">
      {ready === 'ok' ? (
        <Routes route={route} />
      ) : ready === 'loading' ? null : (
        <Screen>
          <InfoBox icon="alert">Could not load the study plan: {ready}</InfoBox>
        </Screen>
      )}
      <TabBar active={TAB_FOR[root] ?? root} />
      <ToastHost />
      <UpdateBar />
    </div>
  );
}

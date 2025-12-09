import { useStore } from './store/useStore';
import ModeSelector from './components/ModeSelector';
import TerminalView from './components/TerminalView';

export default function App() {
  const mode = useStore((state) => state.mode);

  if (!mode) {
    return <ModeSelector />;
  }

  return <TerminalView />;
}

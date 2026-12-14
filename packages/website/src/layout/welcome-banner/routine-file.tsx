import { Text } from 'design-system/primitives';
import { CodePanel } from './code-panel';

export function RoutineFile() {
  return (
    <CodePanel title="routines/night-agent-tasks.md">
      <Text className="text-fg-faint">---</Text>
      {'\n'}
      <Text className="text-fg-muted">cwd:</Text> ~/code/app{'\n'}
      <Text className="text-fg-muted">schedule:</Text> '0 2 * * *'{'\n'}
      <Text className="text-fg-muted">agent:</Text> claude{'\n'}
      <Text className="text-fg-muted">model:</Text> claude-opus-5-5{'\n'}
      <Text className="text-fg-faint">---</Text>
      {'\n\n'}
      Pick up the open issues labelled `agent`,{'\n'}
      implement each one and open a draft PR.
    </CodePanel>
  );
}

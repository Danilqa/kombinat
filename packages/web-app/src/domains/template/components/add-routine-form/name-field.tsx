import { Input } from 'design-system';
import { Field } from './field';

interface NameFieldProps {
  id: string;
  name: string;
  error: string | null;
  isErrorShown: boolean;
  onChange: (name: string) => void;
}

export function NameField({ id, name, error, isErrorShown, onChange }: NameFieldProps) {
  return (
    <Field id={id} label="Name" hint={`routines/${name}.md`} error={isErrorShown ? error : null}>
      <Input
        id={id}
        value={name}
        onChange={event => onChange(event.target.value)}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={isErrorShown && error !== null}
        aria-describedby={`${id}-hint`}
        isMono
      />
    </Field>
  );
}

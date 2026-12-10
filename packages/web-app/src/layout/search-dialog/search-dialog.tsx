import { Command } from 'design-system';
import { SearchPanel } from './search-panel';

interface SearchDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  return (
    <Command.Dialog open={open} onOpenChange={onOpenChange} title="Search">
      <SearchPanel onClose={() => onOpenChange(false)} />
    </Command.Dialog>
  );
}

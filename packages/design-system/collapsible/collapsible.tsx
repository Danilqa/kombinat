import * as React from 'react';
import { checkPrefersReducedMotion } from '../environment';
import { cn } from '../utils';
import { Collapsible as CollapsiblePrimitive } from 'radix-ui';

const HasOpenedContext = React.createContext(false);

interface CollapsibleProps extends React.ComponentProps<typeof CollapsiblePrimitive.Root> {}

function Collapsible({ defaultOpen = false, ...props }: CollapsibleProps) {
  const [hasOpened, setHasOpened] = React.useState(defaultOpen);
  if (props.open && !hasOpened) setHasOpened(true);
  return (
    <HasOpenedContext value={hasOpened}>
      <CollapsiblePrimitive.Root
        data-slot="collapsible"
        defaultOpen={defaultOpen}
        {...props}
        onOpenChange={isOpen => {
          if (isOpen) setHasOpened(true);
          props.onOpenChange?.(isOpen);
        }}
      />
    </HasOpenedContext>
  );
}

interface CollapsibleTriggerProps extends React.ComponentProps<
  typeof CollapsiblePrimitive.Trigger
> {}

function CollapsibleTrigger({ ...props }: CollapsibleTriggerProps) {
  return <CollapsiblePrimitive.Trigger data-slot="collapsible-trigger" {...props} />;
}

interface CollapsibleContentProps extends React.ComponentProps<
  typeof CollapsiblePrimitive.Content
> {}

// Radix zeroes the transition of the content while measuring it, so the fold animates a grid inside.
// Its clip reaches a step past the content, which keeps the focus ring of a control at its edge.
// The clip cannot scroll, so focusing or tapping a control in an opening fold does not shift the
// content, and no scroll event closes a tooltip opened inside it.
// It turns visible at once, so an opening fold can take focus, and hidden only once it is shut.
function CollapsibleContent({ className, children, ...props }: CollapsibleContentProps) {
  const hasOpened = React.use(HasOpenedContext);
  return (
    <CollapsiblePrimitive.Content
      data-slot="collapsible-content"
      forceMount
      className={cn('group/collapsible-content', className)}
      {...props}
    >
      <div className="grid grid-rows-[1fr] transition-[grid-template-rows,visibility] duration-md ease-out-quint group-data-[state=closed]/collapsible-content:invisible group-data-[state=closed]/collapsible-content:grid-rows-[0fr] group-data-[state=open]/collapsible-content:transition-[grid-template-rows]">
        <div className="-m-1 min-h-0 overflow-clip p-1">{hasOpened && children}</div>
      </div>
    </CollapsiblePrimitive.Content>
  );
}

interface CollapsibleFoldProps {
  isOpen: boolean;
  children: React.ReactNode;
}

// Content that the page shows or drops, such as a card that leaves when its state ends. It folds
// open and shut, and keeps its last children until it has folded shut, though the caller no longer
// renders them, so the page below glides instead of jumping.
function CollapsibleFold({ isOpen, children }: CollapsibleFoldProps) {
  const [shown, setShown] = React.useState<React.ReactNode>(isOpen ? children : null);
  if (isOpen && shown !== children) setShown(children);
  // Reduced motion shuts the fold at once, and no transitionend comes.
  if (!isOpen && shown !== null && checkPrefersReducedMotion()) setShown(null);

  function dropShut(event: React.TransitionEvent<HTMLDivElement>) {
    const isFold = event.target === event.currentTarget.firstElementChild;
    if (!isOpen && isFold && event.propertyName === 'grid-template-rows') setShown(null);
  }

  return (
    <Collapsible open={isOpen}>
      <CollapsibleContent inert={!isOpen} onTransitionEnd={dropShut}>
        {isOpen ? children : shown}
      </CollapsibleContent>
    </Collapsible>
  );
}

export {
  Collapsible as Root,
  CollapsibleTrigger as Trigger,
  CollapsibleContent as Content,
  CollapsibleFold as Fold,
};
